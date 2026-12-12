"""Material requirements planning, available-to-promise and ABC analysis (Infor SyteLine style, simplified).

Simplifications, stated plainly: quantities are netted in each item's own unit (no unit conversion),
work in progress is not counted as supply, and lead times are per item rather than per vendor.
"""
from collections import defaultdict
from datetime import timedelta

from django.db.models import Sum
from django.utils import timezone

from inventory.models import BOM, Item, Stock
from procurement.models import PurchaseOrderItem
from production.models import ProductionOrder

from .models import Site

OPEN_PO = ("approved", "ordered", "partially_received")
MAX_DEPTH = 10


def _on_hand(company, site=None):
    stock = Stock.objects.filter(item__company=company)
    if site:
        stock = stock.filter(warehouse__in=site.warehouses.all())
    rows = stock.values("item_id").annotate(q=Sum("quantity"))
    return {r["item_id"]: float(r["q"] or 0) for r in rows}


def _on_order(company):
    out = defaultdict(float)
    for po in PurchaseOrderItem.objects.filter(purchase_order__vendor__company=company, purchase_order__status__in=OPEN_PO):
        out[po.item_id] += max(0.0, float(po.quantity) - float(po.received_quantity or 0))
    return out


def _open_demand(company):
    from sales.models import SalesOrderItem

    demand = defaultdict(float)
    lines = SalesOrderItem.objects.filter(sales_order__customer__company=company).exclude(
        sales_order__status__in=["delivered", "cancelled", "shipped"])
    for line in lines:
        demand[line.item_id] += max(0.0, float(line.quantity) - float(line.shipped_quantity or 0))
    return demand


def mrp(company):
    """What to buy and what to make so every open order is covered and materials stay above reorder point."""
    items = {i.id: i for i in Item.objects.filter(company=company)}
    boms = {b.finished_good_id: list(b.lines.all()) for b in BOM.objects.filter(finished_good__company=company, is_active=True)
            .prefetch_related("lines")}
    stock, on_order = _on_hand(company), _on_order(company)
    demand = _open_demand(company)
    safety = {i: float(it.reorder_point or 0) if it.category in ("raw_material", "packaging") else 0.0
              for i, it in items.items()}
    gross, net_needed = defaultdict(float, demand), {}
    for _ in range(MAX_DEPTH):  # one pass per BOM level; stops as soon as nothing changes
        net_needed = {i: max(0.0, gross.get(i, 0.0) + safety[i] - stock.get(i, 0.0) - on_order.get(i, 0.0))
                      for i in items}
        new_gross = defaultdict(float, demand)
        for parent_id, net in net_needed.items():
            if net > 0:
                for line in boms.get(parent_id, []):
                    new_gross[line.raw_material_id] += net * float(line.quantity)
        if all(abs(new_gross[k] - gross.get(k, 0.0)) < 1e-9 for k in set(new_gross) | set(gross)):
            break
        gross = new_gross
    today = timezone.localdate()
    rows = []
    for item_id, net in net_needed.items():
        if net <= 0:
            continue
        item = items[item_id]
        make = item_id in boms
        rows.append({
            "item_id": item_id, "sku": item.sku, "item": item.name, "action": "Make" if make else "Buy",
            "gross": round(gross.get(item_id, 0.0) + safety[item_id], 2),
            "on_hand": round(stock.get(item_id, 0.0), 2), "on_order": round(on_order.get(item_id, 0.0), 2),
            "net": round(net, 2), "lead_time_days": item.lead_time_days or 0,
            "arrives_by": (today + timedelta(days=item.lead_time_days or 0)).isoformat()})
    return sorted(rows, key=lambda r: (r["action"], -r["net"]))


def atp(user, item, quantity):
    """Can we promise this quantity? On hand per accessible factory, plus open production, and a verdict."""
    from . import services

    sites = list(services.accessible_sites(user))
    per_site = []
    total = 0.0
    for site in sites:
        q = float(services.site_stock(site).get(item.id, 0) or 0)
        per_site.append({"site": site.code, "name": site.name, "available": q})
        total += q
    coming = ProductionOrder.objects.filter(recipe__product=item, status__in=ProductionOrder.ACTIVE_STATUSES)
    in_production = float(sum(o.quantity for o in coming))
    ok = total >= quantity
    verdict = ("Available now" if ok else
               "Can be promised after production completes" if total + in_production >= quantity else
               f"Short by {quantity - total - in_production:g}: make or buy more")
    return {"item": item.name, "sku": item.sku, "requested": quantity, "on_hand": total, "in_production": in_production,
            "can_promise_now": ok, "verdict": verdict, "by_site": sorted(per_site, key=lambda r: -r["available"])}


def abc_analysis(company, site=None):
    """Pareto classes by stock value: A = first 80 % of value, B = next 15 %, C = the rest."""
    stock = _on_hand(company, site)
    rows = []
    for item in Item.objects.filter(company=company):
        qty = stock.get(item.id, 0.0)
        value = qty * float(item.purchase_cost or 0)
        if value > 0:
            rows.append({"item": item.name, "sku": item.sku, "quantity": round(qty, 2), "value": round(value, 2)})
    rows.sort(key=lambda r: -r["value"])
    total = sum(r["value"] for r in rows) or 1
    running = 0.0
    for r in rows:
        before = running / total
        running += r["value"]
        r["class"] = "A" if before < 0.8 else "B" if before < 0.95 else "C"
        r["share_pct"] = round(100 * r["value"] / total, 1)
    return rows

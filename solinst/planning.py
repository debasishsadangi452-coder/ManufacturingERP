"""Production capacity and the multi-entity view (margins, intercompany)."""
from collections import defaultdict
from datetime import timedelta
from decimal import Decimal

from django.utils import timezone

from production.models import ProductionLine, ProductionOrder

from .models import Site, StockTransfer

HOURS_PER_DAY = 8  # one shift; a line's capacity is units per hour
BACKLOG_DAYS = 5  # a queue longer than this is flagged
INTERCOMPANY_MARKUP = Decimal("0.15")  # transfer price between entities = cost + 15%


def capacity_check(company, site=None):
    """Queued work against each line's capacity, and which orders will miss their planned end."""
    site_of = {line.id: site.code for site in Site.objects.filter(company=company) for line in site.lines.all()}
    now = timezone.now()
    out = []
    lines = ProductionLine.objects.filter(company=company)
    if site:
        lines = lines.filter(pk__in=site.lines.values_list("pk", flat=True))
    for line in lines:
        orders = list(ProductionOrder.objects.filter(line=line).exclude(status__in=["completed", "cancelled"])
                      .order_by("planned_start", "id"))
        if not orders:
            continue
        per_day = max(float(line.capacity or 0), 0.01) * HOURS_PER_DAY
        queued, days, late = sum(o.quantity for o in orders), 0.0, []
        for o in orders:
            days += o.quantity / per_day
            if o.planned_end and now + timedelta(days=days) > o.planned_end:
                late.append(f"PRD-{o.id} (needs {days:.1f} days, due {o.planned_end:%d %b})")
        out.append({"line": line.name, "site": site_of.get(line.id, "-"), "queued_units": queued,
                    "units_per_day": round(per_day), "backlog_days": round(days, 1), "late_orders": ", ".join(late),
                    "advice": ("Add a shift or move work to another line" if days > BACKLOG_DAYS or late
                               else "Within capacity")})
    return sorted(out, key=lambda r: -r["backlog_days"])


def intercompany(company):
    """Stock moved between different legal entities is an intercompany sale at transfer price."""
    flows = defaultdict(lambda: {"units": 0.0, "value": 0.0})
    qs = StockTransfer.objects.filter(company=company, status__in=["in_transit", "received"],
                                      transfer_price__isnull=False).select_related("from_site", "to_site")
    for t in qs:
        if t.from_site.entity != t.to_site.entity:
            row = flows[(t.from_site.entity, t.to_site.entity)]
            row["units"] += t.quantity
            row["value"] += t.quantity * float(t.transfer_price)
    return [{"seller": s, "buyer": b, "units": v["units"], "value": round(v["value"], 2)}
            for (s, b), v in sorted(flows.items())]


def entity_margins(company):
    """Customer sales and material margin per legal entity, by the site that shipped the goods."""
    from sales.models import SalesOrder, Shipment

    entity_of = {w.id: s.entity for s in Site.objects.filter(company=company) for w in s.warehouses.all()}
    rows = {e: {"entity": e, "revenue": 0.0, "material_cost": 0.0, "intercompany_sales": 0.0,
                "intercompany_purchases": 0.0} for e in set(entity_of.values())}
    done = set()
    shipments = Shipment.objects.filter(sales_order__customer__company=company,
                                        sales_order__status="delivered").select_related("sales_order")
    for shipment in shipments:
        entity = entity_of.get(shipment.warehouse_id)
        if not entity or shipment.sales_order_id in done:
            continue
        done.add(shipment.sales_order_id)
        for line in shipment.sales_order.salesorderitem_set.select_related("item"):
            price = float(line.unit_price or line.item.selling_price or 0)
            rows[entity]["revenue"] += line.quantity * price
            rows[entity]["material_cost"] += line.quantity * float(line.item.purchase_cost or 0)
    for flow in intercompany(company):
        rows[flow["seller"]]["intercompany_sales"] += flow["value"]
        rows[flow["buyer"]]["intercompany_purchases"] += flow["value"]
    out = []
    for row in rows.values():
        row["margin_pct"] = round(100 * (1 - row["material_cost"] / row["revenue"]), 1) if row["revenue"] else None
        out.append({k: (round(v, 2) if isinstance(v, float) else v) for k, v in row.items()})
    return sorted(out, key=lambda r: -r["revenue"])

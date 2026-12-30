"""Recommend warehouse-level dispatches from actual free finished-goods stock."""
import math
from collections import defaultdict
from datetime import timedelta

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from fulfillment import services as fulfilment
from fulfillment.models import DispatchLine
from inventory.models import Stock, Warehouse
from sales.models import SalesOrder

from .control_tower import protected_spares
from .services import accessible_sites

HUBS = {
    "GTN-LL": (43.6502, -79.9049, "Canada"), "GTN-MT": (43.6502, -79.9049, "Canada"),
    "HAL-EL": (43.6300, -79.9500, "Canada"), "KIT-SV": (43.4516, -80.4925, "Canada"),
    "AUS-EU": (30.2672, -97.7431, "United States"), "SFE-FL": (35.6870, -105.9378, "United States"),
    "SCAR": (43.8270, -79.2480, "Canada"),
    "UK-DI": (51.5072, -0.1276, "United Kingdom"),
}
DESTINATIONS = {
    "toronto": ("Toronto, ON", 43.6532, -79.3832, "Canada"),
    "california": ("Sacramento, CA", 38.5816, -121.4944, "United States"),
    "london": ("London, UK", 51.5072, -0.1276, "United Kingdom"),
}


def _distance(lat, lon, to_lat, to_lon):
    a, b = math.radians(lat), math.radians(to_lat)
    half_chord = math.sin((b - a) / 2) ** 2 + math.cos(a) * math.cos(b) * math.sin(math.radians(to_lon - lon) / 2) ** 2
    return round(12742 * math.asin(math.sqrt(min(1, max(0, half_chord)))))


def plan(user, order, destination, consolidate=False, excluded_site=None):
    if destination not in DESTINATIONS:
        raise ValidationError({"destination": "Choose a delivery destination."})
    label, lat, lon, country = DESTINATIONS[destination]
    sites = list(accessible_sites(user, scoped=False).prefetch_related("warehouses"))
    if excluded_site and excluded_site not in {s.code for s in sites}:
        raise ValidationError({"excluded_site": "Choose an available factory to simulate."})
    sources = []
    for site in sites:
        if site.code == excluded_site or site.code not in HUBS:
            continue
        site_lat, site_lon, origin = HUBS[site.code]
        distance = _distance(site_lat, site_lon, lat, lon)
        overseas = ("United Kingdom" in (origin, country)) and origin != country
        days = max(1, math.ceil(distance / (1400 if overseas else 700))) + (2 if origin != country else 0)
        for warehouse in site.warehouses.all():
            if warehouse.company_id == user.company_id:
                sources.append((days, distance, site.code, warehouse))
    sources.sort(key=lambda row: (row[0], row[1], row[2], row[3].pk))
    lines = list(order.salesorderitem_set.select_related("item"))
    needs = {}
    for line in lines:
        planned = DispatchLine.objects.filter(
            sales_order_item=line, dispatch__status__in=fulfilment.OPEN_DISPATCH,
        ).aggregate(total=Sum("requested_quantity"))["total"] or 0
        needs[line.pk] = max(0, line.quantity - line.shipped_quantity - planned)
    warehouse_ids = [warehouse.pk for _, _, _, warehouse in sources]
    item_ids = [line.item_id for line in lines]
    on_hand = dict(((warehouse_id, item_id), qty) for warehouse_id, item_id, qty in Stock.objects.filter(
        warehouse_id__in=warehouse_ids, item_id__in=item_ids,
    ).values_list("warehouse_id", "item_id", "quantity"))
    held = DispatchLine.objects.filter(
        dispatch__warehouse_id__in=warehouse_ids, dispatch__status__in=fulfilment.OPEN_DISPATCH, item_id__in=item_ids,
    ).values("dispatch__warehouse_id", "item_id").annotate(qty=Sum("requested_quantity"))
    for row in held:
        key = (row["dispatch__warehouse_id"], row["item_id"])
        on_hand[key] = on_hand.get(key, 0) - row["qty"]
    demand, buffers = defaultdict(float), {}
    for line in lines:
        demand[line.item_id] += needs[line.pk]
        buffers[line.item_id] = max(0, line.item.safety_stock or 0)
    # Protect the explicit company-wide spare reserve once, starting at the
    # product's default warehouse, then the largest remaining balances.
    for line in {line.item_id: line for line in lines}.values():
        reserve = protected_spares(user.company, line.item.sku)
        for warehouse_id in sorted(warehouse_ids, key=lambda pk: (
            pk != line.item.default_warehouse_id, -on_hand.get((pk, line.item_id), 0), pk,
        )):
            key = (warehouse_id, line.item_id)
            hold = min(reserve, max(0, on_hand.get(key, 0)))
            on_hand[key] = on_hand.get(key, 0) - hold
            reserve -= hold

    free = {key: max(0, quantity - buffers[key[1]]) for key, quantity in on_hand.items()}
    if consolidate and any(demand.values()):
        single = next((source for source in sources if all(
            free.get((source[3].pk, item_id), 0) + fulfilment.EPS >= quantity
            for item_id, quantity in demand.items()
        )), None)
        sources = [single] if single else []
    allocations, shortages = [], []
    today = timezone.localdate()
    for line in lines:
        remaining = needs[line.pk]
        for days, distance, code, warehouse in sources:
            if remaining <= fulfilment.EPS:
                break
            key = (warehouse.pk, line.item_id)
            qty = min(remaining, free.get(key, 0))
            if qty <= fulfilment.EPS:
                continue
            free[key] -= qty
            remaining -= qty
            allocations.append({
                "order_item_id": line.pk, "item": line.item.name, "quantity": round(qty, 6), "site": code,
                "warehouse_id": warehouse.pk, "warehouse": warehouse.name, "distance_km": distance, "days": days,
                "eta": today + timedelta(days=days), "safety_stock": buffers[line.item_id],
            })
        if remaining > fulfilment.EPS:
            shortages.append({"item": line.item.name, "quantity": round(remaining, 6)})
    return {"order": order.pk, "destination": label, "address": order.customer.address, "allocations": allocations,
            "unallocated": shortages, "excluded_site": excluded_site, "consolidated": consolidate}


@transaction.atomic
def apply_plan(user, order, destination, consolidate=False, excluded_site=None):
    order = SalesOrder.objects.select_for_update().get(pk=order.pk, customer__company=user.company)
    if order.status not in ("confirmed", "shipped"):
        raise ValidationError("Confirm the sales order before creating pick lists.")
    item_ids = order.salesorderitem_set.values_list("item_id", flat=True)
    list(Stock.objects.select_for_update().filter(warehouse__company=user.company, item__in=item_ids).order_by("pk"))
    result = plan(user, order, destination, consolidate, excluded_site)
    if not result["allocations"]:
        raise ValidationError("There is no new stock to put on a pick list.")
    groups, line_totals = defaultdict(list), defaultdict(float)
    for row in result["allocations"]:
        line_totals[row["order_item_id"]] += row["quantity"]
        groups[row["warehouse_id"]].append({"order_item_id": row["order_item_id"], "quantity": row["quantity"]})
    needed = []
    for line in order.salesorderitem_set.all():
        extra = line_totals[line.pk] - fulfilment.pickable(line)
        if extra > fulfilment.EPS:
            needed.append({"order_item_id": line.pk, "quantity": extra})
    if needed:
        fulfilment.allocate(order, user, needed)
    result["dispatches"] = [fulfilment.create_dispatch(
        order, user, lines, warehouse=Warehouse.objects.get(pk=pk, company=user.company),
    ).pk for pk, lines in groups.items()]
    return result

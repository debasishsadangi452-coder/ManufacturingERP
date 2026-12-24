"""Executive reporting across the legal entities in one Solinst tenant."""
from collections import defaultdict
from decimal import Decimal

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from hardware.models import ExchangeRate
from inventory.models import Item, Stock
from production.models import ProductionOrder
from sales.models import Invoice
from suite.models import Record

from .models import CloudSubscription, Instrument, Site
from .services import calibration_status, seasonal_forecast

CURRENCIES = ("USD", "CAD", "GBP")


def protected_spares(company, sku):
    return sum(max(0, float(r.data.get("reserved_spares") or 0)) for r in Record.objects.filter(
        company=company, kind="transition", data__old_sku=sku,
    ).exclude(status="complete"))


def _invoice_revenue(company, warehouse_ids):
    invoices = Invoice.objects.filter(Q(company=company) | Q(company__isnull=True, customer__company=company))
    invoices = invoices.exclude(status="cancelled")
    if warehouse_ids is not None:
        # An invoice linked to a dispatch has an explicit source. Use legacy
        # shipments only when the entire order has one identifiable origin.
        from fulfillment.models import Dispatch
        mixed = Dispatch.objects.exclude(warehouse_id__in=warehouse_ids).values("invoice_id")
        explicit = invoices.filter(dispatches__warehouse_id__in=warehouse_ids).exclude(pk__in=mixed.exclude(
            invoice_id__isnull=True,
        )).values("pk")
        legacy = invoices.filter(dispatches__isnull=True, sales_order__shipment__warehouse_id__in=warehouse_ids)
        from sales.models import Shipment
        elsewhere = Shipment.objects.exclude(warehouse_id__in=warehouse_ids).values("sales_order_id")
        legacy = legacy.exclude(sales_order_id__in=elsewhere).values("pk")
        invoices = invoices.filter(Q(pk__in=explicit) | Q(pk__in=legacy))
    sums = invoices.aggregate(gross=Sum("total_amount"), tax=Sum("tax_amount"))
    return (sums["gross"] or Decimal(0)) - (sums["tax"] or Decimal(0))


def overview(company, entity, currency):
    if currency not in CURRENCIES:
        raise ValidationError({"currency": "Choose USD, CAD or GBP."})
    rates = {"USD": Decimal(1), **dict(ExchangeRate.objects.filter(
        company=company, currency__in=CURRENCIES, usd_per_unit__gt=0,
    ).values_list("currency", "usd_per_unit"))}
    if currency not in rates:
        raise ValidationError({"currency": "Set a reporting exchange rate for this currency."})
    sites = list(Site.objects.filter(company=company, is_active=True).prefetch_related("warehouses", "lines"))
    entities = sorted({site.entity for site in sites})
    if entity and entity not in entities:
        raise ValidationError({"entity": "Select an active legal entity."})
    selected = [site for site in sites if not entity or site.entity == entity]
    warehouse_entities = {w.id: site.entity for site in selected for w in site.warehouses.all()}
    lines = {line.id for site in selected for line in site.lines.all()}
    products = list(Item.objects.filter(company=company, category="finished_good").exclude(
        erp_classification="out_of_scope",
    ).order_by("name"))
    stock = defaultdict(lambda: defaultdict(float))
    amounts = Stock.objects.filter(warehouse_id__in=warehouse_entities, item__in=products).values_list(
        "item_id", "warehouse_id", "quantity",
    )
    for item_id, warehouse_id, quantity in amounts:
        stock[item_id][warehouse_entities[warehouse_id]] += quantity
    columns = [entity] if entity else entities
    inventory = [{
        "sku": item.sku, "name": item.name, "levels": [{
            "entity": group, "units": stock[item.id][group],
            "health": ("reorder" if stock[item.id][group] <= (item.safety_stock or 0)
                       else "low" if stock[item.id][group] < (item.reorder_point or 0) else "healthy"),
        } for group in columns],
    } for item in products]
    inventory.sort(key=lambda row: -sum(level["units"] for level in row["levels"]))
    demand = []
    for item in products:
        months = seasonal_forecast(company, item)["months"]
        if months:
            free = max(0, sum(stock[item.id].values()) - protected_spares(company, item.sku))
            shortfall = max(0, round(sum(row["units"] for row in months) - free))
            demand.append({"item": item.name, "months": months, "available": free, "shortfall": shortfall})
    demand.sort(key=lambda row: -row["shortfall"])
    transitions = []
    for record in Record.objects.filter(company=company, kind="transition").exclude(status="complete"):
        old = next((item for item in products if item.sku == record.data.get("old_sku")), None)
        if old:
            on_hand = max(0, sum(stock[old.id].values()))
            reserve = protected_spares(company, old.sku)
            baseline = max(on_hand, float(record.data.get("starting_stock") or on_hand))
            sellable = max(0, on_hand - reserve)
            at_start = max(0, baseline - reserve)
            progress = round(100 * (at_start - sellable) / at_start) if at_start else 100
            transitions.append({"old": old.name, "new": record.title, "launch": record.due,
                                "on_hand": on_hand, "reserved": reserve, "sellable": sellable, "progress": progress})
    instruments = Instrument.objects.filter(company=company, site__in=selected).exclude(status="retired")
    pending = sum(calibration_status(inst)[0] != "valid" for inst in instruments.prefetch_related("certs"))
    revenue = _invoice_revenue(company, warehouse_entities if entity else None)
    return {
        "entities": entities, "columns": columns, "currencies": list(rates), "currency": currency,
        "exchange_rate": rates[currency], "revenue": (revenue / rates[currency]).quantize(Decimal("0.01")),
        "open_orders": ProductionOrder.objects.filter(line_id__in=lines).exclude(status__in=["completed", "cancelled"]).count(),
        "subscriptions": CloudSubscription.objects.filter(
            company=company, active=True, starts_on__lte=timezone.localdate(), instrument__site__in=selected,
        ).count(),
        "pending_calibration": pending, "inventory": inventory, "demand": demand[:4], "transitions": transitions,
    }

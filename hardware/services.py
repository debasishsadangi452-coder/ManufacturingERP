import calendar
from datetime import date
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from inventory.models import Batch
from inventory.services import decrease_stock

from .models import ExchangeRate, ProductPrice, ReturnAuthorization, SerialNumber, SerialRule


def _add_months(day, months):
    month = day.month - 1 + months
    year, month = day.year + month // 12, month % 12 + 1
    return date(year, month, min(day.day, calendar.monthrange(year, month)[1]))


@transaction.atomic
def generate_serials(lot):
    """One serial per unit in the lot, for items that have a SerialRule."""
    # The row lock serialises concurrent completions of the same product.
    rule = SerialRule.objects.select_for_update().filter(item_id=lot.item_id).first()
    if not rule or lot.serials.exists():
        return []
    count = int(round(lot.quantity or 0))
    if count <= 0:
        return []
    prefix = rule.prefix.replace("{year}", str(timezone.localdate().year))
    used = SerialNumber.objects.filter(
        company_id=rule.company_id, serial__startswith=prefix).values_list("serial", flat=True)
    last = max((int(s[len(prefix):]) for s in used if s[len(prefix):].isdigit()), default=0)
    return SerialNumber.objects.bulk_create([
        SerialNumber(
            company_id=rule.company_id, item_id=lot.item_id, lot=lot,
            production_order_id=lot.production_order_id,
            serial=f"{prefix}{n:0{rule.digits}d}",
        )
        for n in range(last + 1, last + count + 1)
    ])


@transaction.atomic
def split_serials(child):
    """QA moved part of a lot into `child`: the same number of units follow it.

    QA records quantities, not serial numbers, so the highest numbers still on
    the parent lot are taken (shipping draws the lowest first)."""
    serials = SerialNumber.objects.filter(
        lot_id=child.parent_id, status__in=["in_stock", "scrapped"])
    ids = list(serials.order_by("-serial").values_list("id", flat=True)[: int(round(child.quantity or 0))])
    status = "scrapped" if child.qa_status in ("rejected", "scrapped") else "in_stock"
    SerialNumber.objects.filter(id__in=ids).update(lot=child, status=status)


@transaction.atomic
def move_reworked_serials(lot, source_lot_id):
    """Reworked units are the same physical units, so they keep their numbers."""
    serials = SerialNumber.objects.filter(lot_id=source_lot_id, status="in_stock")
    ids = list(serials.order_by("serial").values_list("id", flat=True)[: int(round(lot.quantity or 0))])
    SerialNumber.objects.filter(id__in=ids).update(lot=lot)


def replacements(**filters):
    """Returns that sent out a replacement unit. A replacement leaves stock
    without a shipment record, so traceability has to ask for it here."""
    return (
        ReturnAuthorization.objects.filter(replacement_serial__isnull=False, **filters)
        .select_related("replacement_serial", "customer").order_by("id")
    )


def _ship(serials, order, day):
    for serial in serials:
        rule = getattr(serial.item, "serial_rule", None)
        serial.status = "shipped"
        serial.sales_order = order
        serial.customer = order.customer if order else None
        serial.shipped_on = day
        serial.warranty_expires = _add_months(day, rule.warranty_months) if rule else None
        serial.save(update_fields=["status", "sales_order", "customer", "shipped_on", "warranty_expires"])


def assign_to_shipment(shipment_lot):
    """Record which units left: the lowest-numbered in-stock serials of the lot."""
    serials = list(
        SerialNumber.objects.filter(lot=shipment_lot.lot, status="in_stock")
        .select_related("item__serial_rule").order_by("serial")[: int(round(shipment_lot.quantity))]
    )
    _ship(serials, shipment_lot.shipment.sales_order, timezone.localdate())


# --- Pricing ------------------------------------------------------------------

def usd_rate(company, currency):
    if currency == "USD":
        return Decimal("1")
    rate = ExchangeRate.objects.filter(company=company, currency=currency).first()
    if not rate:
        raise ValidationError(f"No exchange rate is set for {currency}.")
    return rate.usd_per_unit


def list_price(item, currency, segment):
    rows = ProductPrice.objects.filter(item=item, currency=currency)
    row = rows.filter(segment=segment).first() or rows.first()
    return row.unit_price if row else None


# --- Returns (RMA) ------------------------------------------------------------

@transaction.atomic
def open_return(company, serial, fault, description="", average_daily_steps=None):
    if serial.company_id != company.id:
        raise ValidationError("Unknown serial number.")
    serial = SerialNumber.objects.select_for_update().get(pk=serial.pk)
    if serial.status != "shipped" or not serial.customer_id:
        raise ValidationError(f"{serial.serial} is not currently with a customer.")
    if serial.returns.exclude(status__in=["replaced", "rejected"]).exists():
        raise ValidationError(f"{serial.serial} already has an open return.")
    covered = bool(serial.warranty_expires and serial.warranty_expires >= timezone.localdate())
    return ReturnAuthorization.objects.create(
        company=company, serial=serial, customer_id=serial.customer_id, fault=fault, description=description,
        average_daily_steps=average_daily_steps, under_warranty=covered,
    )


# action -> (allowed current statuses, new status)
TRANSITIONS = {
    "approve": (("requested",), "approved"),
    "receive": (("approved",), "received"),
    "inspect": (("received",), "inspected"),
    "replace": (("inspected",), "replaced"),
    "reject": (("requested", "approved", "inspected"), "rejected"),
}


@transaction.atomic
def advance_return(rma, action, user=None, notes=""):
    if action not in TRANSITIONS:
        raise ValidationError("Unknown action.")
    rma = ReturnAuthorization.objects.select_for_update().get(pk=rma.pk)
    allowed, new_status = TRANSITIONS[action]
    if rma.status not in allowed:
        raise ValidationError(f"{rma.rma_number} is {rma.get_status_display()}; it cannot move to {new_status}.")
    if action == "receive":
        # The worn unit comes back for inspection; it is not put back into stock.
        rma.serial.status = "returned"
        rma.serial.save(update_fields=["status"])
    if action == "replace":
        if not rma.under_warranty:
            raise ValidationError(f"{rma.serial.serial} is out of warranty.")
        rma.replacement_serial = _issue_replacement(rma, user)
    if notes:
        rma.inspection_notes = f"{rma.inspection_notes}\n{notes}".strip()
    rma.status = new_status
    rma.save()
    return rma


def _issue_replacement(rma, user):
    item = rma.serial.item
    unit = (
        SerialNumber.objects.filter(
            item=item, status="in_stock", lot__remaining_quantity__gte=1,
            lot__qa_status__in=Batch.USABLE_QA_STATUSES)
        .order_by("serial").first()
    )
    if not unit:
        raise ValidationError(f"No replacement {item.name} is in stock.")
    lot = Batch.objects.select_for_update().get(pk=unit.lot_id)
    try:
        decrease_stock(item, lot.warehouse, 1, user=user, reference=f"Warranty replacement {rma.rma_number}")
    except ValueError as exc:
        raise ValidationError(str(exc))
    lot.remaining_quantity -= 1
    lot.save(update_fields=["remaining_quantity"])
    _ship([unit], rma.serial.sales_order, timezone.localdate())
    # The replacement carries the remainder of the original warranty.
    unit.customer = rma.customer
    unit.warranty_expires = rma.serial.warranty_expires
    unit.save(update_fields=["customer", "warranty_expires"])
    return unit

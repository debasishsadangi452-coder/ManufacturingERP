"""Connect existing work orders, finished lots and serials to device service."""
from collections import defaultdict
from datetime import timedelta
from decimal import Decimal
from urllib.parse import urlsplit

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from hardware.models import SerialRule
from hardware.services import generate_serials
from inventory.models import Item
from production.models import ProductionOrder
from sales.models import Customer
from sales.quotations import save_quotation
from suite.models import Record
from suite.services import answer_question, create_record

from .models import CalibrationCert, Instrument
from .orders import _order
from .services import accessible_sites

REPAIR_TAGS = ("Pressure sensor drift", "Cable / connector", "Battery", "Recalibration")


def scoped_orders(user):
    lines = accessible_sites(user).values("lines")
    return ProductionOrder.objects.filter(recipe__product__company=user.company, line_id__in=lines).select_related(
        "recipe__product", "sales_order__customer", "line",
    )


def build_row(order):
    return {"id": order.pk, "number": order.order_number or f"WO-{order.pk}", "product": order.recipe.product.name,
            "status": order.status, "customer": order.sales_order.customer.name if order.sales_order_id else "",
            "due": order.planned_end, "line": order.line.name if order.line_id else ""}


def build_detail(order):
    consumed = defaultdict(list)
    for entry in order.lot_consumptions.select_related("lot__item"):
        consumed[entry.lot.item_id].append({"number": entry.lot.batch_number, "quantity": entry.quantity})
    item = order.recipe.product
    bom = getattr(item, "bom", None)
    components = [{
        "id": line.raw_material_id, "item": line.raw_material.name, "required": round(line.quantity * order.quantity, 4),
        "unit": line.unit, "lots": consumed.pop(line.raw_material_id, []),
    } for line in bom.lines.select_related("raw_material")] if bom else []
    bom_items = {row["id"] for row in components}
    components.extend({"id": req.item_id, "item": req.item.name, "required": req.required_quantity, "unit": req.item.unit,
                       "lots": consumed.pop(req.item_id, [])} for req in order.material_requirements.select_related("item")
                      if req.item_id not in bom_items)
    lots = [{"id": lot.pk, "lot": lot.batch_number, "quantity": lot.quantity, "qa": lot.qa_status}
            for lot in order.lots.filter(parent__isnull=True, item=item).order_by("pk")]
    devices = Instrument.objects.filter(hardware_serial__production_order=order).prefetch_related("certs")
    return {**build_row(order), "components": components, "lots": lots,
            "devices": [{"id": inst.pk, "serial": inst.serial, "firmware": inst.firmware,
                         "certificate": next((record.pk for record in inst.certs.all()), None)} for inst in devices]}


@transaction.atomic
def register_build_lot(user, order, lot_id, firmware):
    lot = get_object_or_404(order.lots.select_for_update(), pk=lot_id, item=order.recipe.product, parent__isnull=True)
    if lot.quantity <= 0 or not float(lot.quantity).is_integer():
        raise ValidationError("Only a finished lot with a whole number of units can be serialized.")
    site = accessible_sites(user).filter(lines=order.line).first()
    if site is None:
        raise ValidationError("Assign the work order's line to an accessible factory.")
    SerialRule.objects.get_or_create(item=lot.item, defaults={
        "company": user.company, "prefix": f"{(lot.item.sku or 'INST')[:19]}-{{year}}-", "digits": 5,
    })
    # Serial generation already locks the product rule and skips lots that
    # have been serialized during normal production.
    if not order.serials.filter(Q(lot=lot) | Q(lot__parent=lot)).exists():
        generate_serials(lot)
    serials = order.serials.filter(Q(lot=lot) | Q(lot__parent=lot)).select_related("customer")
    for serial in serials:
        inst, _ = Instrument.objects.get_or_create(company=user.company, serial=serial.serial, defaults={
            "item": lot.item, "site": site, "hardware_serial": serial, "firmware": firmware,
            "built_on": timezone.localtime(lot.created_at).date() if lot.created_at else timezone.localdate(),
            "batch": lot.batch_number[:40], "customer": serial.customer.name if serial.customer_id else "",
        })
        if inst.hardware_serial_id not in (None, serial.pk) or inst.item_id != lot.item_id or inst.site_id != site.pk:
            raise ValidationError("The generated serial conflicts with an existing instrument record.")
        if not inst.hardware_serial_id:
            inst.hardware_serial = serial
            inst.save(update_fields=["hardware_serial"])
    return build_detail(order)


@transaction.atomic
def sign_calibration(user, instrument, result, due_on, measurements):
    today = timezone.localdate()
    if due_on <= today:
        raise ValidationError({"due_on": "Choose a future next calibration date."})
    instrument = Instrument.objects.select_for_update().get(pk=instrument.pk, company=user.company)
    recorded = [{"reference": str(row["reference"]), "measured": str(row["measured"])} for row in measurements]
    technician = (user.get_full_name() or user.username)[:80]
    previous = instrument.certs.filter(calibrated_on=today, due_on=due_on, result=result, technician=technician).first()
    if previous and previous.measurements == recorded:
        return previous
    cert = CalibrationCert.objects.create(instrument=instrument, calibrated_on=today, due_on=due_on,
                                          result=result, technician=technician, measurements=recorded)
    cert.cert_number = f"CAL-{today.year}-{cert.pk:06d}"
    cert.save(update_fields=["cert_number"])
    return cert


def instruments_for(user):
    return Instrument.objects.filter(company=user.company, site__in=accessible_sites(user)).select_related(
        "item", "site", "hardware_serial__customer",
    )


def _repairs(instrument):
    return Record.objects.filter(company=instrument.company, kind="service_order", data__serial=instrument.serial)


def lookup(user, term):
    from hardware.models import ReturnAuthorization

    repair_serials = Record.objects.filter(company=user.company, kind="service_order", number__icontains=term).values("data__serial")
    external = ReturnAuthorization.objects.filter(company=user.company, rma_number__icontains=term).values("serial_id")
    # A JSON scalar subquery cannot be compared to varchar portably across
    # SQLite and Postgres without converting each scalar to text.
    serials = [row["data__serial"] for row in repair_serials if row["data__serial"]]
    return list(instruments_for(user).filter(
        Q(serial__icontains=term) | Q(customer__icontains=term) | Q(hardware_serial__customer__name__icontains=term)
        | Q(serial__in=serials) | Q(hardware_serial_id__in=external)
    ).values("id", "serial", "item__name", "customer", "hardware_serial__customer__name", "site__code")[:30])


def lifecycle(instrument):
    serial = instrument.hardware_serial
    customer = serial.customer.name if serial and serial.customer_id else instrument.customer
    events = [{"date": instrument.built_on, "event": "Built", "detail": instrument.site.code + (f" · lot {instrument.batch}" if instrument.batch else "")}]
    events.extend({"date": cert.calibrated_on, "event": "Calibration", "detail": f"{cert.cert_number} · {cert.result}",
                   "certificate": cert.pk} for cert in instrument.certs.all())
    repairs = list(_repairs(instrument))
    if serial and serial.shipped_on:
        events.append({"date": serial.shipped_on, "event": "Shipped", "detail": customer})
        events.extend({"date": r.created_at.date(), "event": "Hardware RMA", "detail": f"{r.rma_number} · {r.get_status_display()}"}
                      for r in serial.returns.all())
    events.extend({"date": plan.starts_on, "event": "Cloud and SIM activated", "detail": plan.plan}
                  for plan in instrument.cloud_plans.all())
    events.extend({"date": r.created_at.date(), "event": "Repair logged", "detail": f"{r.number} · {r.data.get('failure_mode', '')}"}
                  for r in repairs)
    events.sort(key=lambda event: event["date"])
    return {
        "serial": instrument.serial, "item": instrument.item.name, "customer": customer,
        "warranty": bool(serial and serial.warranty_expires and serial.warranty_expires >= timezone.localdate()),
        "events": events, "repairs": [{"id": r.pk, "number": r.number, "status": r.status, "issue": r.title,
                                       "quote": r.data.get("quote_id"), "replacement": r.data.get("replacement_id")}
                                      for r in repairs],
    }


@transaction.atomic
def log_repair(user, instrument, tag, notes):
    instrument = Instrument.objects.select_for_update().get(pk=instrument.pk, company=user.company)
    current = _repairs(instrument).exclude(status__in=["done", "cancelled"]).first()
    if current:
        return current
    return create_record("service_order", user, {
        "title": f"{instrument.serial} · {tag}", "serial": instrument.serial, "site": instrument.site_id,
        "failure_mode": tag, "notes": notes,
    })


@transaction.atomic
def repair_document(user, instrument, record_id, replacement=False, charge=None):
    repair = get_object_or_404(_repairs(instrument).select_for_update(), pk=record_id)
    if repair.status == "cancelled":
        raise ValidationError("Reopen the repair before creating a commercial document.")
    key = "replacement_id" if replacement else "quote_id"
    if repair.data.get(key):
        return repair.data[key]
    serial = instrument.hardware_serial
    customer = serial.customer if serial and serial.customer_id else Customer.objects.filter(
        company=user.company, name__iexact=instrument.customer,
    ).first()
    if not customer:
        raise ValidationError("Link the serial to a customer before issuing a quote or replacement.")
    if replacement:
        if not serial or not serial.warranty_expires or serial.warranty_expires < timezone.localdate():
            raise ValidationError("A valid recorded warranty is required for a replacement order.")
        identifier = _order(customer, [(instrument.item, 1, Decimal(0))])["order_id"]
    else:
        item, _ = Item.objects.get_or_create(company=user.company, name="Instrument repair service",
                                             defaults={"sku": "SVC-REPAIR", "category": "finished_good",
                                                       "erp_classification": "out_of_scope", "unit": "service"})
        quote = save_quotation(user.company, user, {
            "customer": customer.pk,
            "notes": f"Repair {repair.number} for {instrument.serial}",
            "items": [{"item": item.pk, "quantity": 1, "unit_price": charge}],
        })
        identifier = quote.pk
    repair.data = {**repair.data, key: identifier}
    repair.save(update_fields=["data"])
    return identifier


def manual_answers(company, question):
    hits = answer_question(company, question)
    articles = {f"{row.number} {row.title}": row for row in Record.objects.filter(
        company=company, kind="article", status="published",
    )}
    for hit in hits:
        article = articles[hit["source"]]
        url = article.data.get("source_url", "")
        try:
            parsed = urlsplit(url)
            if parsed.scheme == "https" and parsed.netloc:
                hit["url"] = url
        except ValueError:
            pass
        hit["section"] = article.data.get("source_section", "")
    return hits

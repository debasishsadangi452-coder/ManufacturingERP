"""Turning drafts into real records that a person still has to approve:
configured quotes and RFQs become sales orders awaiting approval, and material
risks become draft purchase requisitions."""
import re
from decimal import Decimal
from hashlib import sha256

from django.db import transaction
from django.db.models import Sum
from rest_framework.exceptions import ValidationError

from inventory.models import Item, Stock, Warehouse
from procurement.models import PurchaseRequisition, PurchaseRequisitionItem, VendorPriceList
from sales.models import Customer, InboundOrderEmail, Quotation, SalesOrder, SalesOrderItem
from sales.quotations import convert_to_order, save_quotation

from . import services


def _customer(user, pk):
    try:
        return Customer.objects.get(pk=pk, company=user.company)
    except (Customer.DoesNotExist, TypeError, ValueError):
        raise ValidationError({"customer": "Choose a customer."})


def _order(customer, lines):
    """lines: [(item, quantity, unit_price)]. Awaits approval; nothing ships or posts until confirmed."""
    order = SalesOrder.objects.create(customer=customer, status="pending_approval")
    total = Decimal("0")
    for item, quantity, price in lines:
        SalesOrderItem.objects.create(sales_order=order, item=item, quantity=quantity, unit_price=price)
        total += Decimal(str(quantity)) * price
    SalesOrder.objects.filter(pk=order.pk).update(total_amount=total)
    return {"order_id": order.id, "reference": f"SO-{order.id}", "status": "pending_approval",
            "total": float(total), "customer": customer.name,
            "next": "Approve it on the Sales page to confirm the order."}


@transaction.atomic
def _configured_lines(user, sonde, sensors, cable_m, quantity, telemetry=False, cloud=False):
    quote = services.configure_quote(sonde, sensors, cable_m, quantity, telemetry, cloud)
    if not quote["valid"]:
        raise ValidationError({"configuration": quote["problems"]})
    suffix = "; with LevelSender 5" if telemetry else ""
    name = f"Eureka {sonde} Sonde: {', '.join(sorted(sensors)) or 'no sensors'}; {cable_m:g} m cable{suffix}"
    sku = "CFG-" + re.sub(r"[^A-Z0-9]+", "", sonde.upper()) + "-" + sha256(name.encode()).hexdigest()[:12]
    price = Decimal(str(quote["hardware_unit_price"]))
    item, _ = Item.objects.get_or_create(company=user.company, name=name[:200], defaults={
        "sku": sku, "category": "finished_good", "unit": "each", "erp_classification": "finished_good",
        "selling_price": price, "lead_time_days": quote["lead_time_days"],
    })
    lines = [(item, quantity, price)]
    if cloud:
        from .cloud_billing import catalog_item
        price = Decimal(str(quote["subscription_unit_price"]))
        lines.append((catalog_item(user.company), quantity, price))
    return lines


@transaction.atomic
def order_from_quote(user, customer_id, sonde, sensors, cable_m, quantity, telemetry=False, cloud=False):
    customer = _customer(user, customer_id)
    lines = _configured_lines(user, sonde, sensors, cable_m, quantity, telemetry, cloud)
    result = _order(customer, [line for line in lines if line[0].sku != "SVC-CLOUD"])
    if cloud:
        SalesOrder.objects.filter(pk=result["order_id"]).update(custom_specifications=(
            f"Includes a quoted Cloud and SIM offer for {quantity} devices. Activate each subscription after serial assignment."
        ))
    return result


@transaction.atomic
def save_configured_quote(user, customer, options):
    return save_quotation(user.company, user, {
        "customer": customer,
        "items": [{"item": item.pk, "quantity": qty, "unit_price": price}
                  for item, qty, price in _configured_lines(user, **options)],
        "notes": "Configured Eureka instrument",
    })


@transaction.atomic
def order_from_saved_quote(user, quote_id):
    quote = Quotation.objects.select_for_update().filter(pk=quote_id, company=user.company).first()
    if not quote or quote.is_expired or quote.status == "rejected":
        raise ValidationError("Select a current quotation from this company.")
    order = quote.converted_order
    if order is None:
        service = quote.lines.filter(item__sku="SVC-CLOUD").first()
        if service:
            result = _order(quote.customer, [(line.item, line.quantity, line.unit_price)
                                             for line in quote.lines.exclude(pk=service.pk).select_related("item")])
            order = SalesOrder.objects.get(pk=result["order_id"])
            order.customer_order_reference = quote.quote_number
            order.custom_specifications = f"Activate Cloud and SIM service for {service.quantity:g} units after serial assignment."
            order.save(update_fields=["customer_order_reference", "custom_specifications"])
            quote.converted_order, quote.status = order, "converted"
            quote.save(update_fields=["converted_order", "status", "updated_at"])
        else:
            order = convert_to_order(quote, user=user)
            order.status = "pending_approval"
            order.save(update_fields=["status"])
    return {"order_id": order.pk, "reference": str(order), "status": order.status,
            "customer": order.customer.name, "next": "Open it from Sales Orders."}


@transaction.atomic
def order_from_rfq(user, customer_id, text):
    draft = services.parse_rfq(user.company, text)
    if not draft["lines"]:
        raise ValidationError("No product in this RFQ could be matched.")
    customer = _customer(user, customer_id)
    lines = [(Item.objects.get(company=user.company, sku=l["sku"]), l["quantity"], Decimal(str(l["unit_price"])))
             for l in draft["lines"]]
    return {**_order(customer, lines), "unmatched": draft["unmatched"]}


def inbound_emails(company):
    return [{"id": e.id, "sender": e.sender, "subject": e.subject, "body": e.raw_body[:4000]}
            for e in InboundOrderEmail.objects.filter(company=company).order_by("-received_at")[:20]]


@transaction.atomic
def requisition_from_risk(user, item_ids=None):
    """A draft requisition for materials at or below reorder point; people submit and approve it."""
    at_risk = {r["item_id"]: r for r in _risk_rows(user.company)}
    wanted = [at_risk[i] for i in (item_ids or at_risk) if i in at_risk]
    if not wanted:
        raise ValidationError("None of those materials is at risk.")
    warehouse = (Warehouse.objects.filter(company=user.company, warehouse_type="raw_material").order_by("id").first()
                 or Warehouse.objects.filter(company=user.company).order_by("id").first())
    requisition = PurchaseRequisition.objects.create(
        company=user.company, warehouse=warehouse, status="draft", created_by=user,
        notes="Raised from the supplier-risk list: order up to twice the reorder point.")
    for row in wanted:
        item = Item.objects.get(pk=row["item_id"])
        short = max(float(item.minimum_order_quantity or 0), 2 * row["reorder_point"] - row["on_hand"])
        price = (VendorPriceList.objects.filter(item=item).order_by("-id").values_list("unit_price", flat=True).first()
                 or item.purchase_cost or 0)
        PurchaseRequisitionItem.objects.create(
            requisition=requisition, item=item, required_quantity=short + row["on_hand"], available_quantity=row["on_hand"],
            shortage_quantity=short, uom=item.unit, estimated_unit_price=price,
            notes=f"Lead time {row['lead_time_days']} days")
    return {"requisition": requisition.requisition_number, "lines": len(wanted), "status": "draft"}


def _risk_rows(company):
    from suite.services import supplier_risk

    return supplier_risk(company)


@transaction.atomic
def requisition_from_mrp(user):
    """A draft requisition for everything the MRP run says to buy. Items to make are left to production."""
    from .mrp import mrp

    buys = [r for r in mrp(user.company) if r["action"] == "Buy"]
    if not buys:
        raise ValidationError("The MRP run has nothing to buy.")
    warehouse = (Warehouse.objects.filter(company=user.company, warehouse_type="raw_material").order_by("id").first()
                 or Warehouse.objects.filter(company=user.company).order_by("id").first())
    requisition = PurchaseRequisition.objects.create(
        company=user.company, warehouse=warehouse, status="draft", created_by=user,
        notes="Raised from the MRP run: open orders and reorder points, less stock and open purchase orders.")
    for row in buys:
        item = Item.objects.get(pk=row["item_id"])
        qty = max(float(item.minimum_order_quantity or 0), row["net"])
        price = (VendorPriceList.objects.filter(item=item).order_by("-id").values_list("unit_price", flat=True).first()
                 or item.purchase_cost or 0)
        PurchaseRequisitionItem.objects.create(
            requisition=requisition, item=item, required_quantity=qty + row["on_hand"], available_quantity=row["on_hand"],
            shortage_quantity=qty, uom=item.unit, estimated_unit_price=price,
            notes=f"Lead time {row['lead_time_days']} days, arrives by {row['arrives_by']}")
    return {"requisition": requisition.requisition_number, "lines": len(buys), "status": "draft"}

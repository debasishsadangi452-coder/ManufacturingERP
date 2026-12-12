"""Turning drafts into real records that a person still has to approve:
configured quotes and RFQs become sales orders awaiting approval, and material
risks become draft purchase requisitions."""
import re
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from rest_framework.exceptions import ValidationError

from inventory.models import Item, Stock, Warehouse
from procurement.models import PurchaseRequisition, PurchaseRequisitionItem, VendorPriceList
from sales.models import Customer, InboundOrderEmail, SalesOrder, SalesOrderItem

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
def order_from_quote(user, customer_id, sonde, sensors, cable_m, quantity):
    quote = services.configure_quote(sonde, sensors, cable_m, quantity)
    if not quote["valid"]:
        raise ValidationError({"configuration": quote["problems"]})
    customer = _customer(user, customer_id)
    name = f"Eureka {sonde} Sonde: {', '.join(sensors) or 'no sensors'}; {cable_m:g} m cable"[:200]
    sku = "CFG-" + re.sub(r"[^A-Z0-9]+", "", sonde.upper()) + "-" + str(abs(hash(name)) % 10 ** 6)
    item, _ = Item.objects.get_or_create(
        company=user.company, sku=sku,
        defaults={"name": name, "category": "finished_good", "unit": "each", "erp_classification": "finished_good",
                  "selling_price": Decimal(str(quote["unit_price"]))})
    return _order(customer, [(item, quantity, Decimal(str(quote["unit_price"])))])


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

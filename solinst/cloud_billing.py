"""Recurring invoices and deferred revenue built on the existing AR and GL."""
from calendar import monthrange
from datetime import timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError as AccountingError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from accounting.auto_posting import _create_and_post
from accounting.models import Account, AccountType, JournalEntry, TaxCode
from accounting.receivables import get_ar_account, get_sales_revenue_account, sync_customer_balance
from accounting.tax import calculate_tax, quantize_currency, record_tax_line
from core.models import Notification
from hardware.services import _add_months
from inventory.models import Item
from sales.models import Invoice, InvoiceLine, SalesOrder

from .models import CloudBill, CloudSubscription, StockTransfer

ZERO = Decimal("0.00")


def catalog_item(company, name="Cloud and SIM service", sku="SVC-CLOUD"):
    item, _ = Item.objects.get_or_create(company=company, name=name, defaults={
        "category": "finished_good", "erp_classification": "out_of_scope", "sku": sku, "unit": "service",
    })
    return item


def tax_codes(company, day):
    return TaxCode.objects.filter(company=company, is_active=True, tax_type__in=["sales", "both"],
                                  tax_account__is_active=True).filter(
        Q(effective_from__isnull=True) | Q(effective_from__lte=day),
        Q(effective_to__isnull=True) | Q(effective_to__gte=day),
    )


def _account(company, code, name, category):
    account_type = AccountType.objects.filter(category=category).first()
    if not account_type:
        raise ValidationError({"accounting": "Set up the chart of accounts before posting."})
    account, _ = Account.objects.get_or_create(company=company, code=code, defaults={
        "name": name, "account_type": account_type, "currency": "USD",
    })
    if account.name != name or account.is_header or not account.is_active or account.account_type.category != category:
        raise ValidationError({"accounting": f"Account {code} must be an active leaf account for {name}."})
    return account


def _deferred(company):
    return _account(company, "SL-DEF", "Deferred Cloud Subscription Revenue", "liability")


def _cloud_revenue(company):
    return _account(company, "SL-SUB", "Cloud Subscription Revenue", "revenue")


def _hardware_lines(company, customer, order_id, freight):
    if not order_id:
        if freight:
            raise ValidationError({"freight": "Add a delivered hardware order to charge shipping."})
        return None, []
    order = SalesOrder.objects.select_for_update().filter(
        pk=order_id, customer=customer, customer__company=company, status="delivered",
    ).first()
    if not order or order.invoices.exclude(status="cancelled").exists():
        raise ValidationError({"hardware_order": "Use a delivered order that has not already been invoiced."})
    lines = [(row.item, row, row.quantity, row.unit_price)
             for row in order.salesorderitem_set.select_related("item").exclude(item__sku="SVC-CLOUD")]
    if not lines:
        raise ValidationError({"hardware_order": "The order has no hardware lines."})
    if freight:
        lines.append((catalog_item(company, "Shipping charge", "SVC-FREIGHT"), None, 1, freight))
    return order, lines


@transaction.atomic
def issue(subscription, user, period_start, hardware_order=None, freight=ZERO, today=None):
    today = today or timezone.localdate()
    plan = CloudSubscription.objects.select_for_update().select_related(
        "company", "customer", "tax_code__tax_account",
    ).get(pk=subscription.pk)
    existing = plan.bills.filter(period_start=period_start).first()
    if existing:
        return existing
    if not plan.active or period_start != plan.renews_on or period_start > today:
        raise ValidationError("This billing period is inactive, already advanced, or has not started.")
    if plan.tax_code_id and not tax_codes(plan.company, today).filter(pk=plan.tax_code_id).exists():
        raise ValidationError({"tax_code": "Select a sales tax code effective on the invoice date."})
    company = plan.company
    order, hardware = _hardware_lines(company, plan.customer, hardware_order, freight)
    discount = order.discount_amount if order else ZERO
    hardware_amount = sum((quantize_currency(Decimal(str(qty)) * price) for _, _, qty, price in hardware), ZERO)
    if discount > hardware_amount:
        raise ValidationError("The hardware discount exceeds the hardware subtotal.")
    hardware_tax = calculate_tax(hardware_amount - discount, tax_code=plan.tax_code)
    service_tax = calculate_tax(plan.charge, tax_code=plan.tax_code)
    tax = hardware_tax["tax_amount"] + service_tax["tax_amount"]
    total = hardware_tax["total_amount"] + service_tax["total_amount"]
    deferred = service_tax["taxable_amount"]
    month = _add_months(period_start.replace(day=1), 1 if plan.interval == "monthly" else 12)
    end = month.replace(day=min(plan.starts_on.day, monthrange(month.year, month.month)[1]))
    # Match the core invoice invariant: subtotal - discounts + tax = total.
    invoice = Invoice.objects.create(
        company=company, customer=plan.customer, sales_order=order, invoice_date=today,
        due_date=today + timedelta(days=30), subtotal=hardware_tax["taxable_amount"] + discount + deferred,
        discount_amount=discount, tax_amount=tax, total_amount=total,
    )
    InvoiceLine.objects.bulk_create([
        InvoiceLine(invoice=invoice, item=item, sales_order_item=row, quantity=qty, unit_price=price,
                    amount=quantize_currency(Decimal(str(qty)) * price), description=item.name)
        for item, row, qty, price in hardware
    ] + [InvoiceLine(invoice=invoice, item=catalog_item(company), quantity=1, unit_price=plan.charge,
                     amount=plan.charge, description=f"{plan.plan} · {period_start:%d %b %Y} to {end:%d %b %Y}")])
    bill = CloudBill.objects.create(subscription=plan, invoice=invoice, period_start=period_start,
                                    period_end=end, deferred_amount=deferred)
    lines = [(get_ar_account(company), total, ZERO, "Accounts receivable")]
    if hardware_tax["taxable_amount"]:
        lines.append((get_sales_revenue_account(company), ZERO, hardware_tax["taxable_amount"], "Hardware and shipping"))
    lines.append((_deferred(company), ZERO, deferred, "Deferred cloud and SIM service"))
    if tax:
        lines.append((plan.tax_code.tax_account, ZERO, tax, plan.tax_code.name))
    try:
        entry = _create_and_post(company, user, date=today, reference=str(invoice), source_module="sales.invoice",
                                 source_id=invoice.pk, description=f"{invoice} · {plan.plan}", lines=lines)
        if tax:
            record_tax_line(
                company=company, source_module="sales", source_id=str(invoice.pk), source_reference=str(invoice),
                taxable_amount=hardware_tax["taxable_amount"] + deferred, tax_rate=plan.tax_code.rate,
                tax_amount=tax, transaction_date=today, tax_code=plan.tax_code, tax_account=plan.tax_code.tax_account,
                journal_entry=entry, actor=user, calculation_mode=plan.tax_code.calculation_mode,
            )
    except AccountingError as exc:
        raise ValidationError(exc.messages) from exc
    sync_customer_balance(invoice.customer)
    plan.renews_on = end
    plan.save(update_fields=["renews_on"])
    return bill


@transaction.atomic
def recognize(bill, user, today=None):
    today = today or timezone.localdate()
    bill = CloudBill.objects.select_for_update().select_related("subscription__company", "invoice").get(pk=bill.pk)
    if bill.recognized_entry_id:
        return bill.recognized_entry
    if bill.period_end > today or bill.invoice.status == "cancelled":
        raise ValidationError("The invoiced service period must be complete and the invoice active.")
    company = bill.subscription.company
    entry = _create_and_post(
        company, user, date=today, reference=str(bill.invoice), description="Cloud subscription service delivered",
        source_module="solinst.cloud", source_id=bill.pk, lines=[
            (_deferred(company), bill.deferred_amount, ZERO, "Release deferred subscription revenue"),
            (_cloud_revenue(company), ZERO, bill.deferred_amount, "Recognize cloud subscription revenue"),
        ],
    )
    bill.recognized_entry = entry
    bill.save(update_fields=["recognized_entry"])
    return entry


def transfer_journal(transfer):
    value = quantize_currency(Decimal(str(transfer.quantity)) * transfer.transfer_price)
    seller, buyer = transfer.from_site.entity, transfer.to_site.entity
    lines = [
        ("SL-IC-AR", "Intercompany Receivable", "asset", value, ZERO, f"{seller} due from {buyer}"),
        ("SL-IC-CLR", "Intercompany Clearing", "liability", ZERO, value, f"{seller} internal transfer"),
        ("SL-IC-CLR", "Intercompany Clearing", "liability", value, ZERO, f"{buyer} internal transfer"),
        ("SL-IC-AP", "Intercompany Payable", "liability", ZERO, value, f"{buyer} due to {seller}"),
    ]
    return value, lines


@transaction.atomic
def post_transfer(transfer, user):
    transfer = StockTransfer.objects.select_for_update().select_related("from_site", "to_site").get(pk=transfer.pk)
    existing = JournalEntry.objects.filter(company=transfer.company, source_module="solinst.intercompany",
                                           source_id=transfer.pk, status="posted").first()
    if existing:
        return existing
    if transfer.status != "received" or not transfer.transfer_price or transfer.from_site.entity == transfer.to_site.entity:
        raise ValidationError("The transfer must be received, priced and between two entities.")
    _, lines = transfer_journal(transfer)
    return _create_and_post(
        transfer.company, user, date=timezone.localdate(), reference=transfer.number, description="Intercompany transfer clearing",
        source_module="solinst.intercompany", source_id=transfer.pk,
        lines=[(_account(transfer.company, code, name, category), debit, credit, note)
               for code, name, category, debit, credit, note in lines],
    )


@transaction.atomic
def _process_plan(pk, user, today, reminders_only):
    plan = CloudSubscription.objects.select_for_update().get(pk=pk, company=user.company)
    if not plan.active or plan.renews_on - timedelta(days=plan.reminder_days) > today:
        return False, False
    _, reminded = Notification.objects.get_or_create(
        company=plan.company, recipient_role="finance", module="finance", related_id=pk,
        related_type=f"solinst.cloud.{plan.renews_on}",
        defaults={"message": f"{plan.plan} for SIM {plan.sim_id} renews on {plan.renews_on}."},
    )
    if not reminders_only and plan.renews_on <= today:
        issue(plan, user, plan.renews_on, today=today)
        return reminded, True
    return reminded, False


def process_due(user, reminders_only=False):
    """Process at most one period per plan and report individual posting failures."""
    today = timezone.localdate()
    result = {"reminders": 0, "invoices": 0, "recognized": 0, "errors": []}
    for pk in CloudSubscription.objects.filter(company=user.company, active=True).values_list("pk", flat=True):
        try:
            reminded, billed = _process_plan(pk, user, today, reminders_only)
            result["reminders"] += reminded
            result["invoices"] += billed
        except (ValidationError, AccountingError) as exc:
            result["errors"].append(f"Subscription {pk}: {exc}")
    if not reminders_only:
        bills = CloudBill.objects.filter(subscription__company=user.company, period_end__lte=today,
                                         recognized_entry__isnull=True).exclude(invoice__status="cancelled")
        for bill in bills:
            try:
                recognize(bill, user, today)
                result["recognized"] += 1
            except (ValidationError, AccountingError) as exc:
                result["errors"].append(f"Invoice {bill.invoice_id}: {exc}")
    return result

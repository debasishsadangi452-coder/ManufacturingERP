"""More read-only chat answers (no LLM): orders, invoices, bills, prices,
rankings, record look-ups and "how do I..." directions. Company scoped."""
import re
from datetime import timedelta

from django.db.models import F, FloatField, Sum
from django.db.models.functions import Cast
from django.utils import timezone

from .rules_common import allowed, clean_name, denied, find_one


def _money(value):
    return f"{(value or 0):,.2f}"


def _listing(title, lines, empty):
    if not lines:
        return empty
    shown = lines[:15]
    more = f"\n…and {len(lines) - 15} more (see the module page)." if len(lines) > 15 else ""
    return f"**{title}** ({len(lines)})\n" + "\n".join(f"• {l}" for l in shown) + more


def _period(text):
    today = timezone.localdate()
    t = text.lower()
    if "yesterday" in t:
        day = today - timedelta(days=1)
        return day, day, "yesterday"
    if "today" in t:
        return today, today, "today"
    if "week" in t:
        return today - timedelta(days=6), today, "the last 7 days"
    if "last month" in t:
        end = today.replace(day=1) - timedelta(days=1)
        return end.replace(day=1), end, "last month"
    if "year" in t:
        return today.replace(month=1, day=1), today, "this year"
    return today.replace(day=1), today, "this month"


def sales_summary(user, text, m):
    if not allowed(user, "sales", "finance"):
        return denied("see sales figures")
    from sales.models import SalesOrder
    start, end, label = _period(text)
    orders = SalesOrder.objects.filter(
        customer__company=user.company, created_at__date__gte=start, created_at__date__lte=end
    ).exclude(status__in=["cancelled", "draft"])
    total = orders.aggregate(t=Sum("total_amount"))["t"]
    return f"**Sales {label}**\n• Orders: {orders.count()}\n• Value: {_money(total)}"


def top_products(user, text, m):
    if not allowed(user, "sales", "finance", "production"):
        return denied("see sales figures")
    from sales.models import SalesOrderItem
    rows = (SalesOrderItem.objects.filter(sales_order__customer__company=user.company)
            .exclude(sales_order__status__in=["cancelled", "draft"])
            .values("item__name").annotate(q=Sum("quantity")).order_by("-q")[:5])
    return _listing("Top selling products", [f"{r['item__name']}: {r['q']:g}" for r in rows], "No sales yet.")


def top_customers(user, text, m):
    if not allowed(user, "sales", "finance"):
        return denied("see customer figures")
    from sales.models import SalesOrder
    rows = (SalesOrder.objects.filter(customer__company=user.company).exclude(status__in=["cancelled", "draft"])
            .values("customer__name").annotate(v=Sum("total_amount")).order_by("-v")[:5])
    return _listing("Top customers", [f"{r['customer__name']}: {_money(r['v'])}" for r in rows], "No sales yet.")


def invoices(user, text, m):
    if not allowed(user, "sales", "finance"):
        return denied("see invoices")
    from sales.models import Invoice
    qs = Invoice.objects.filter(company=user.company).select_related("customer")
    title = "Invoices"
    if re.search(r"overdue", text, re.I):
        qs = qs.filter(status__in=["open", "partial"], due_date__lt=timezone.localdate())
        title = "Overdue invoices"
    elif re.search(r"unpaid|open|outstanding|pending|receivable|owe", text, re.I):
        qs = qs.filter(status__in=["open", "partial"])
        title = "Unpaid invoices"
    rows = list(qs)
    lines = [f"INV-{i.id} · {i.customer.name} · total {_money(i.total_amount)} · due {_money(i.balance_due)}"
             f" · {i.due_date or '-'} · {i.get_status_display()}" for i in rows]
    out = _listing(title, lines, f"No {title.lower()}.")
    if rows:
        out += f"\n\nOutstanding on these: **{_money(sum(i.balance_due for i in rows if i.status != 'cancelled'))}**"
    return out


def bills(user, text, m):
    if not allowed(user, "finance", "store"):
        return denied("see vendor bills")
    from procurement.models import Bill
    qs = Bill.objects.filter(company=user.company, status__in=["open", "partial"]).select_related("vendor")
    if re.search(r"overdue", text, re.I):
        qs = qs.filter(due_date__lt=timezone.localdate())
    rows = list(qs)
    out = _listing("Vendor bills to pay",
                   [f"{b.bill_number or b.id} · {b.vendor.name} · {_money(b.balance_due)} · due {b.due_date or '-'}"
                    for b in rows], "No unpaid vendor bills.")
    if rows:
        out += f"\n\nTotal payable: **{_money(sum(b.balance_due for b in rows))}**"
    return out


def purchase_orders(user, text, m):
    if not allowed(user, "store", "finance"):
        return denied("see purchase orders")
    from procurement.models import PurchaseOrder
    qs = PurchaseOrder.objects.filter(vendor__company=user.company).select_related("vendor").order_by("-id")
    if re.search(r"open|pending|due|awaiting|incoming|expected|not (?:yet )?received", text, re.I):
        qs = qs.exclude(status__in=["received", "cancelled"])
    return _listing("Purchase orders",
                    [f"PO-{p.id} · {p.vendor.name} · {_money(p.total_amount)} · {p.get_status_display()}"
                     for p in qs[:100]], "No matching purchase orders.")


def po_detail(user, text, m):
    if not allowed(user, "store", "finance"):
        return denied("see purchase orders")
    from procurement.models import PurchaseOrder
    po = PurchaseOrder.objects.filter(vendor__company=user.company, pk=int(m.group("id"))).first()
    if not po:
        return f"PO {m.group('id')} was not found."
    lines = "\n".join(f"• {l.quantity:g} {l.item.unit} {l.item.name} @ {l.unit_price}"
                      for l in po.items.select_related("item"))
    return (f"**PO-{po.id}** · {po.vendor.name} · {po.get_status_display()}\n{lines}\n"
            f"Total: {_money(po.total_amount)} · Expected: {po.expected_delivery or '-'}")


def so_detail(user, text, m):
    if not allowed(user, "sales", "store", "production", "finance"):
        return denied("see sales orders")
    from sales.models import SalesOrder
    order = SalesOrder.objects.filter(customer__company=user.company, pk=int(m.group("id"))).first()
    if not order:
        return f"Sales order {m.group('id')} was not found."
    lines = "\n".join(f"• {l.item.name}: {l.quantity:g} ordered, {l.shipped_quantity:g} shipped"
                      for l in order.salesorderitem_set.select_related("item"))
    return (f"**SO-{order.id}** · {order.customer.name} · {order.get_status_display()}\n{lines}\n"
            f"Total: {_money(order.total_amount)} · Needed by: {order.required_delivery_date or '-'}")


def work_order_detail(user, text, m):
    if not allowed(user, "production", "quality", "store"):
        return denied("see production orders")
    from .rules_actions import Problem, _find_production
    try:
        o = _find_production(user, m.group("ref"))
    except Problem as exc:
        return str(exc)
    return (f"**{o.order_number}** · {o.recipe.product.name}\n• Status: {o.get_status_display()}\n"
            f"• Planned: {o.quantity:g}, produced: {o.produced_quantity:g}\n"
            f"• QA: {o.get_qa_status_display()}\n• Line: {o.line.name if o.line else '-'}")


def record_lookup(user, text, m):
    """'details of customer X', 'orders of X'."""
    if not allowed(user, "sales", "finance"):
        return denied("see customer records")
    from sales.models import Customer, Invoice, SalesOrder
    customer, why = find_one(Customer.objects.filter(company=user.company), m.group("name"))
    if not customer:
        return why
    orders = SalesOrder.objects.filter(customer=customer).order_by("-id")
    due = sum(i.balance_due for i in Invoice.objects.filter(customer=customer, status__in=["open", "partial"]))
    recent = "\n".join(f"• SO-{o.id}: {_money(o.total_amount)} · {o.get_status_display()}" for o in orders[:5])
    return (f"**{customer.name}**\n• Email: {customer.email or '-'}\n• Phone: {customer.phone or '-'}\n"
            f"• Terms: {customer.payment_terms or '-'}\n• Orders: {orders.count()}\n• Outstanding: {_money(due)}"
            + (f"\n\nRecent orders\n{recent}" if recent else ""))


def price(user, text, m):
    from inventory.models import Item
    item, why = find_one(Item.objects.filter(company=user.company),
                         re.sub(r"^(?:of|for)\s+", "", m.group("name"), flags=re.I))
    if not item:
        return why
    lines = [f"**{item.name}**"]
    if item.category == "finished_good":
        lines.append(f"• Selling price: {_money(item.selling_price)} per {item.unit}")
    if allowed(user, "store", "finance", "production"):
        lines.append(f"• Purchase cost: {_money(item.purchase_cost)} per {item.unit}")
        from procurement.models import VendorPriceList
        for p in VendorPriceList.objects.filter(item=item, is_active=True, vendor__company=user.company
                                                ).select_related("vendor").order_by("unit_price")[:5]:
            lines.append(f"• {p.vendor.name}: {p.currency} {p.unit_price} · {p.lead_time_days} days")
    return "\n".join(lines) if len(lines) > 1 else f"No price you can view is recorded for {item.name}."


def stock_value(user, text, m):
    if not allowed(user, "store", "finance"):
        return denied("see stock value")
    from inventory.models import Stock
    rows = (Stock.objects.filter(item__company=user.company)
            .values("item__category")
            .annotate(v=Sum(F("quantity") * Cast("item__purchase_cost", FloatField()), output_field=FloatField())))
    lines = [f"{r['item__category'].replace('_', ' ').title()}: {_money(r['v'])}" for r in rows]
    total = sum((r["v"] or 0) for r in rows)
    return _listing("Stock value at purchase cost", lines, "No stock.") + f"\n\nTotal: **{_money(total)}**"


def expenses(user, text, m):
    if not allowed(user, "finance"):
        return denied("see expense requests")
    from finance.models import ExpenseRequest
    qs = ExpenseRequest.objects.filter(company=user.company).order_by("-id")
    if re.search(r"pending|approval|waiting", text, re.I):
        qs = qs.filter(status="pending")
    return _listing("Expense requests", [f"#{e.id} · {e.title} · {_money(e.amount)} · {e.get_status_display()}"
                                         for e in qs[:100]], "No matching expense requests.")


def maintenance_tasks(user, text, m):
    if not allowed(user, "production", "quality"):
        return denied("see maintenance tasks")
    from maintenance.models import MaintenanceTask
    qs = (MaintenanceTask.objects.filter(equipment__line__company=user.company)
          .exclude(status__in=["completed", "rejected"]).select_related("equipment").order_by("-id"))
    return _listing("Open maintenance tasks",
                    [f"{t.equipment.name} · {t.get_task_type_display()} · {t.get_priority_display()} · "
                     f"{t.get_status_display()}" for t in qs[:100]], "No open maintenance tasks.")


def leave_requests(user, text, m):
    if not allowed(user, "hr"):
        return denied("see leave requests")
    from workforce.models import LeaveRequest
    qs = LeaveRequest.objects.filter(employee__company=user.company, status="pending").select_related("employee")
    return _listing("Pending leave requests",
                    [f"{l.employee.name}: {l.start_date} to {l.end_date}" for l in qs], "No pending leave requests.")


def serial_lookup(user, text, m):
    from hardware.models import SerialNumber
    unit = SerialNumber.objects.filter(company=user.company, serial__iexact=m.group("serial")).select_related(
        "item", "customer", "production_order", "lot").first()
    if not unit:
        return f"No unit has serial number {m.group('serial').upper()}."
    return (f"**{unit.serial}** · {unit.item.name}\n• Status: {unit.get_status_display()}\n"
            f"• Work order: {unit.production_order.order_number if unit.production_order else '-'}\n"
            f"• Lot: {unit.lot.batch_number if unit.lot else '-'}\n"
            f"• Customer: {unit.customer.name if unit.customer else '-'}\n"
            f"• Warranty until: {unit.warranty_expires or '-'}")


def returns(user, text, m):
    from hardware.models import ReturnAuthorization
    qs = ReturnAuthorization.objects.filter(company=user.company).select_related("serial", "customer")
    return _listing("Returns", [f"{r.rma_number} · {r.serial.serial} · {r.customer.name} · {r.get_status_display()}"
                                for r in qs[:100]], "No returns recorded.")


def counts(user, text, m):
    from inventory.models import Item, Warehouse
    from procurement.models import Vendor
    from sales.models import Customer
    word = m.group("what").lower()
    for key, model, roles in (("customer", Customer, ("sales", "finance")), ("vendor", Vendor, ("store", "finance")),
                              ("supplier", Vendor, ("store", "finance")), ("warehouse", Warehouse, ("store", "production")),
                              ("item", Item, ("store", "production", "sales")), ("product", Item, ("store", "production", "sales"))):
        if word.startswith(key):
            if not allowed(user, *roles):
                return denied(f"see {key}s")
            qs = model.objects.filter(company=user.company)
            if key == "product":
                qs = qs.filter(category="finished_good")
            return f"You have **{qs.count()}** {key}(s)."
    return None


HOW_TO = [
    (r"sales order", "Sales → New Order. Pick the customer, add items and quantities, then save. "
                     "Or type: “create sales order for Acme: 10 Cola”."),
    (r"purchase order|\bpo\b|order (?:material|stock)", "Procurement → Orders → create a purchase order. "
                                                        "Or type: “order 500 kg sugar”."),
    (r"receive|goods", "Procurement → open the order → Receive. Or type: “receive PO 12”."),
    (r"production|work order|manufactur", "Production → new work order: choose product, quantity and line. "
                                          "Or type: “create production order for 100 Cola”."),
    (r"customer", "Sales → Customers → Add. Or type: “create customer Acme Traders”."),
    (r"vendor|supplier", "Procurement → Vendors → Add. Or type: “create vendor Acme Supplies”."),
    (r"\bbom\b|bill of material|recipe", "Inventory → open the finished item's Bill of Materials and add components."),
    (r"item|product|material", "Inventory → Add Item. Or type: “create item Cocoa as raw material unit kg”."),
    (r"stock", "Stock changes come from receipts, production and dispatch. For a correction type: "
               "“set stock of sugar in Main to 100”."),
    (r"invoice", "Fulfilment: dispatching an order creates the invoice. View invoices under Sales."),
    (r"dispatch|ship|deliver", "Fulfilment → allocate, pick, pack, stage, verify, then confirm dispatch."),
    (r"quality|inspect|\bqa\b|\bqc\b", "Quality Control → open the pending check and record the result."),
    (r"expense", "Finance → Expense requests. Or type: “create expense 500 for courier”."),
    (r"maintenance", "Maintenance → new task. Or type: “schedule maintenance for <machine>”."),
    (r"quickbooks", "Accounting → QuickBooks → Connect, then finish the setup wizard."),
    (r"trace|lot|batch", "Traceability: open a lot to trace it back to materials or forward to shipments."),
    (r"warehouse", "Inventory → Warehouses → Add. Or type: “create warehouse North in Pune”."),
    (r"user|employee|staff", "Workforce manages employees; the admin adds logins in Settings."),
]


def how_to(user, text, m):
    for pattern, answer in HOW_TO:
        if re.search(pattern, text, re.I):
            return f"**How to do it**\n{answer}"
    return None


def delete_request(user, text, m):
    return ("For safety I don't delete records from chat. Open the record on its module page "
            "(Inventory, Sales, Procurement) and delete it there.")


def thanks(user, text, m):
    return "You're welcome. Type “help” to see what I can do."


def who(user, text, m):
    return ("I'm your ERP assistant. I answer questions from your live data and carry out common tasks "
            "after you confirm them. Type “help” for examples.")


# Checked before the general rules (they are more specific).
EARLY = [
    (r"^\s*(?:thanks|thank you|thx|great|nice|cool|bye|goodbye)\b[\w\s!.]{0,20}$", thanks),
    (r"\bwho are you\b|\bwhat are you\b|\bare you (?:a )?(?:bot|ai|robot)\b", who),
    (r"\b(?:how (?:do|can|to|should) (?:i |we )?|where (?:do|can) (?:i|we) )(?:create|add|make|raise|receive|record|see|view|find|connect|ship|dispatch|trace|schedule|submit|order|delete|approve)\b", how_to),
    (r"^\s*(?:please\s+)?(?:delete|remove)\s+(?:the\s+)?(?:customer|vendor|supplier|item|product|warehouse)\b", delete_request),
    (r"\b(?P<serial>BS-\d{4}-[A-Z]+-\d{3,})\b", serial_lookup),
    (r"\breturns?\b(?!\s+on)|\brma\b|\bwarranty claims?\b", returns),
    (r"\b(?:sales order|so)\s*#?-?(?P<id>\d+)\b", so_detail),
    (r"^(?!.*\b(?:receive|received|book)\b).*?\b(?:po|purchase order)\s*#?-?(?P<id>\d+)\b", po_detail),
    (r"(?:(?:production|work)\s+order\s*#?|\b(?=PRD-))(?P<ref>(?:PRD-)?\d+)\b", work_order_detail),
    (r"\b(?:top|best)[\s-]*(?:selling|sold)?\s*(?:\d+\s+)?(?:products?|items?)\b|\bbest\s*sellers?\b", top_products),
    (r"\b(?:top|best|biggest|largest)\s*(?:\d+\s+)?(?:customers?|clients?|buyers?)\b", top_customers),
    (r"\bsales\b.*\b(?:today|yesterday|week|month|year|summary|total|report)\b|\b(?:today'?s|monthly|weekly|total)\s+sales\b|\bhow much (?:did we|have we) (?:sell|sold)\b", sales_summary),
    (r"\binvoices?\b|\breceivables?\b|\bwho owes\b", invoices),
    (r"\bbills?\b(?!\s+of)|\bpayables?\b|\bwhat do we owe\b", bills),
    (r"\bpurchase orders?\b(?!\s+for\s+\d)|\bopen pos?\b|\bpending pos?\b|\bincoming (?:orders|materials?)\b", purchase_orders),
    (r"\b(?:stock|inventory)\s+(?:value|valuation|worth)\b|\bvalue of (?:our )?(?:stock|inventory)\b", stock_value),
    (r"\b(?:price|cost|rate)\s+(?:of|for)\s+(?P<name>.+)", price),
    (r"\bexpenses?\s+(?:requests?|approvals?)\b|\bpending expenses?\b", expenses),
    (r"\bmaintenance\s+(?:tasks?|requests?|jobs?|schedule|pending)\b|\b(?:pending|open|upcoming)\s+maintenance\b", maintenance_tasks),
    (r"\bleave\s+(?:requests?|applications?)\b|\bpending leaves?\b|\bwho(?:'s| is) on leave\b", leave_requests),
    (r"\bhow many\s+(?P<what>customers?|vendors?|suppliers?|warehouses?|items?|products?)\b(?!.*\b(?:of|in stock)\b)", counts),
    (r"(?:\b(?:details?|info|information|profile|account)\s+(?:of|for|on|about)\s+(?:customer\s+)?|\b(?:orders?|history)\s+(?:of|for|from)\s+(?:customer\s+)?|\bshow customer\s+)(?P<name>(?!\d).+)", record_lookup),
]
from . import rules_solinst  # noqa: E402  (factory, calibration and planning answers)

EARLY = rules_solinst.RULES + EARLY
EARLY = [(re.compile(p, re.I), h) for p, h in EARLY]

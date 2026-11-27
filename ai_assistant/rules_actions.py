"""Create / change records from chat with NO LLM.

Each action parses the command, validates it, and describes what it is about to
do. Nothing is written until the user replies "yes". The pending action is not
stored on the server: on "yes" the original command is read back from the chat
history and parsed again, so role checks and validation run a second time.
"""
import json
import re
from decimal import Decimal, InvalidOperation

from django.db import transaction

from .rules_common import allowed, clean_name, denied, find_one

CONFIRM_MARK = "Reply **yes** to confirm, or **no** to cancel."
YES = re.compile(r"^\s*(?:yes|y|yep|yeah|ok|okay|confirm(?:ed)?|proceed|go ahead|do it|haan|ha)\b"
                 r"(?:[\s,.!]*(?:please)?[\s,]*(?:proceed|confirm|do it|go ahead)?(?: with that action)?)?[\s.!]*$", re.I)
NO = re.compile(r"^\s*(?:no|n|nope|cancel|stop|don'?t|nahi)\b.{0,40}$", re.I)
ACTIONS_BUTTONS = [
    {"label": "✅ Yes, proceed", "action": "confirm_suggested_action"},
    {"label": "✖ Cancel", "action": "cancel_action"},
]
NUM = r"\d[\d,]*(?:\.\d+)?"
POLITE = r"^\s*(?:please\s+|kindly\s+)?(?:can you\s+|could you\s+|i want to\s+|i need to\s+)?"


class Problem(Exception):
    """A readable reason the action cannot run as asked."""


def _num(text):
    return float(str(text).replace(",", ""))


def _tool_result(raw):
    data = json.loads(raw)
    if data.get("error"):
        raise Problem(data["error"])
    if data.get("template"):
        return data["template"]
    return data


def _need(user, what, *roles):
    if not allowed(user, *roles):
        raise Problem(denied(what))


def _one(queryset, name, field="name"):
    found, why = find_one(queryset, name, field)
    if not found:
        raise Problem(why)
    return found


# Every action returns (summary_text, execute_callable).

def _create_party(kind):
    def build(user, m):
        from procurement.models import Vendor
        from sales.models import Customer
        model, roles = (Customer, ("sales",)) if kind == "customer" else (Vendor, ("store",))
        _need(user, f"create {kind}s", *roles)
        rest = m.group("rest")
        email = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]*\w", rest)
        phone = re.search(r"(?:phone|mobile|contact)\s*(?:number|no\.?)?\s*[:=]?\s*(\+?[\d\s-]{7,18}\d)", rest, re.I)
        name = re.split(r"\s*(?:,|\bwith\b|\bemail\b|\bphone\b|\bmobile\b|\bcontact\b)", rest, flags=re.I)[0]
        name = clean_name(re.sub(r"^(?:named|called|name)\s+", "", name.strip(), flags=re.I))
        if not name:
            raise Problem(f"Give the {kind}'s name, e.g. “create {kind} Acme Traders, email a@acme.com”.")
        if model.objects.filter(company=user.company, name__iexact=name).exists():
            raise Problem(f"A {kind} named “{name}” already exists.")
        fields = {"name": name}
        if email:
            fields["email"] = email.group(0)
        if phone:
            fields["phone"] = phone.group(1).strip()[:20]
        summary = f"Create {kind}:\n" + "\n".join(f"• {k.title()}: {v}" for k, v in fields.items())

        def run():
            record = model.objects.create(company=user.company, **fields)
            return f"✅ {kind.title()} “{record.name}” created."
        return summary, run
    return build


def _create_warehouse(user, m):
    from inventory.models import Warehouse
    _need(user, "create warehouses")
    parts = re.split(r"\s+(?:in|at|located (?:in|at)|location)\s+", m.group("rest"), maxsplit=1, flags=re.I)
    name = clean_name(re.sub(r"^(?:named|called)\s+", "", parts[0], flags=re.I))
    location = clean_name(parts[1]) if len(parts) > 1 else ""
    if not name or not location:
        raise Problem("Give a name and location, e.g. “create warehouse North Depot in Pune”.")
    if Warehouse.objects.filter(company=user.company, name__iexact=name).exists():
        raise Problem(f"A warehouse named “{name}” already exists.")

    def run():
        Warehouse.objects.create(company=user.company, name=name, location=location)
        return f"✅ Warehouse “{name}” created."
    return f"Create warehouse:\n• Name: {name}\n• Location: {location}", run


CATEGORIES = [
    (r"raw(?:\s*material)?", "raw_material", "Raw Material"),
    (r"semi[\s-]*finished(?:\s*goods?)?|intermediate", "intermediate", "Semi-Finished"),
    (r"finished(?:\s*goods?)?|product", "finished_good", "Finished Good"),
    (r"packaging(?:\s*material)?", "packaging", "Packaging"),
]


def _create_item(user, m):
    from inventory.models import Item
    _need(user, "create items")
    rest = m.group("rest")
    category = label = None
    for pattern, value, title in CATEGORIES:
        hit = re.search(rf"\b(?:as\s+(?:a\s+)?|category\s*[:=]?\s*|type\s*[:=]?\s*)?(?:{pattern})\b\s*$|"
                        rf"\b(?:as\s+(?:a\s+)?|category\s*[:=]?\s*|type\s*[:=]?\s*)(?:{pattern})\b", rest, re.I)
        if hit:
            category, label = value, title
            rest = rest[:hit.start()] + rest[hit.end():]
            break
    unit = "unit"
    hit = re.search(r",?\s*\b(?:unit|uom|in units? of)\s*[:=]?\s*([A-Za-z]+)", rest, re.I)
    if hit:
        unit, rest = hit.group(1).lower(), rest[:hit.start()] + rest[hit.end():]
    name = clean_name(re.sub(r"^(?:named|called)\s+", "", rest.strip(" ,"), flags=re.I))
    if not name or not category:
        raise Problem("Give a name and type, e.g. “create item Cocoa Powder as raw material unit kg”. "
                      "Types: raw material, semi-finished, finished good, packaging.")
    if Item.objects.filter(company=user.company, name__iexact=name).exists():
        raise Problem(f"An item named “{name}” already exists.")

    def run():
        Item.objects.create(company=user.company, name=name, category=category, unit=unit,
                            erp_classification=category)
        return f"✅ Item “{name}” created ({label}, unit {unit}). Add stock with “add 100 {unit} {name}”."
    return f"Create item:\n• Name: {name}\n• Type: {label}\n• Unit: {unit}", run


def _adjust_stock(mode):
    def build(user, m):
        from inventory.models import Item, Stock, Warehouse
        from inventory.services import decrease_stock, increase_stock
        _need(user, "adjust stock", "store")
        quantity = _num(m.group("qty"))
        item_text = re.sub(r"^(?:units?|pcs|pieces|kgs?|g|l|ltr|litres?|liters?|bags?|boxes)\s+(?:of\s+)?", "",
                           m.group("item"), flags=re.I)
        item = _one(Item.objects.filter(company=user.company), re.sub(r"^of\s+", "", item_text, flags=re.I))
        warehouses = Warehouse.objects.filter(company=user.company)
        if m.group("wh"):
            wh_text = re.sub(r"\s+(?:warehouse|stock)$", "", clean_name(m.group("wh")), flags=re.I)
            found, why = find_one(warehouses, m.group("wh"))
            warehouse = found or _one(warehouses, wh_text)
        else:
            held = list(Stock.objects.filter(item=item, warehouse__company=user.company, quantity__gt=0)
                        .select_related("warehouse"))
            if len(held) == 1:
                warehouse = held[0].warehouse
            elif warehouses.count() == 1:
                warehouse = warehouses.get()
            else:
                raise Problem("Which warehouse? Repeat with “in <warehouse>”:\n"
                              + "\n".join(f"• {w.name}" for w in warehouses))
        current = Stock.objects.filter(item=item, warehouse=warehouse).first()
        have = current.quantity if current else 0
        new = quantity if mode == "set" else have + quantity if mode == "add" else have - quantity
        if new < 0:
            raise Problem(f"Only {have:g} {item.unit} of {item.name} in {warehouse.name}.")
        summary = (f"Adjust stock:\n• Item: {item.name}\n• Warehouse: {warehouse.name}\n"
                   f"• Now: {have:g} {item.unit}\n• After: {new:g} {item.unit}")

        def run():
            delta = new - have
            change = increase_stock if delta >= 0 else decrease_stock
            change(item, warehouse, abs(delta), user=user, reference="Chat stock adjustment")
            return f"✅ {item.name} in {warehouse.name} is now {new:g} {item.unit}."
        return summary, run
    return build


def _sales_order(user, m):
    from inventory.models import Item
    from sales.models import Customer, SalesOrder, SalesOrderItem
    _need(user, "create sales orders", "sales")
    body = m.group("rest")
    lead = re.match(rf"^({NUM}\s.+?)\s+for\s+(.+)$", body, re.I)
    if lead and not re.match(rf"^\s*{NUM}", lead.group(2)):  # "... 10 Cola for ABC"
        lines_text, customer_text = lead.group(1), lead.group(2)
    else:
        split = re.split(rf"\s*(?:[,:]|\bfor\b|\bwith\b|\bof\b)\s+(?={NUM})|\s*:\s*", body, maxsplit=1, flags=re.I)
        if len(split) < 2:
            raise Problem("Say who and what, e.g. “create sales order for Acme: 10 Cola and 5 Soda”.")
        customer_text, lines_text = split
    customer = _one(Customer.objects.filter(company=user.company), re.sub(r"^for\s+", "", customer_text, flags=re.I))
    lines = []
    for part in re.split(rf"\s*(?:,|&|\band\b|\bplus\b)\s*(?={NUM})", lines_text, flags=re.I):
        hit = re.match(rf"^\s*({NUM})\s*(?:(?:units?|pcs|pieces|pairs?|boxes|bags)\s+)?(?:of\s+|x\s+)?(.+?)\s*[.!]*$",
                       part, re.I)
        if not hit:
            raise Problem(f"I could not read the line “{part}”. Use “quantity item”.")
        item = _one(Item.objects.filter(company=user.company, category="finished_good"), hit.group(2))
        quantity = _num(hit.group(1))
        if quantity <= 0:
            raise Problem("Quantities must be greater than zero.")
        lines.append((item, quantity))
    total = sum((item.selling_price or Decimal("0")) * Decimal(str(q)) for item, q in lines)
    summary = (f"Create sales order for **{customer.name}**:\n"
               + "\n".join(f"• {q:g} × {i.name} @ {i.selling_price}" for i, q in lines)
               + f"\n• Total: {total:.2f}")

    @transaction.atomic
    def run():
        order = SalesOrder.objects.create(customer=customer, status="pending")
        for item, quantity in lines:
            SalesOrderItem.objects.create(sales_order=order, item=item, quantity=quantity)
        order.total_amount = order.subtotal = total
        order.save(update_fields=["total_amount", "subtotal"])
        return f"✅ Sales order SO-{order.id} created for {customer.name} (total {total:.2f})."
    return summary, run


def _production_order(user, m):
    from inventory.models import Warehouse
    from production.models import ProductionLine, ProductionOrder, Recipe
    _need(user, "create production orders", "production")
    quantity, rest = _num(m.group("qty")), m.group("rest")
    pieces = {}
    for key, pattern in (("line", r"\s+(?:on|using)\s+(?:line\s+)?"), ("wh", r"\s+(?:in|at|into)\s+(?:warehouse\s+)?")):
        found = list(re.finditer(pattern, rest, re.I))
        if found:
            pieces[key], rest = rest[found[-1].end():], rest[:found[-1].start()]
    product = clean_name(re.sub(r"^(?:units?\s+)?(?:of\s+)?", "", rest, flags=re.I))
    recipes = list(Recipe.objects.filter(product__company=user.company).select_related("product"))
    from inventory.models import Item
    item = _one(Item.objects.filter(company=user.company, id__in=[r.product_id for r in recipes]), product)
    recipe = next(r for r in recipes if r.product_id == item.id)
    lines = ProductionLine.objects.filter(company=user.company, is_active=True).exclude(status="maintenance")
    if pieces.get("line"):
        line = _one(lines, pieces["line"])
    elif recipe.default_line_id and lines.filter(pk=recipe.default_line_id).exists():
        line = recipe.default_line
    elif lines.count() == 1:
        line = lines.get()
    else:
        raise Problem("Which production line? Repeat with “on <line>”:\n" + "\n".join(f"• {l.name}" for l in lines))
    warehouses = Warehouse.objects.filter(company=user.company)
    if pieces.get("wh"):
        warehouse = _one(warehouses, pieces["wh"])
    else:
        warehouse = warehouses.filter(warehouse_type="finished_goods").first() or warehouses.order_by("id").first()
    if not warehouse or quantity <= 0:
        raise Problem("A warehouse and a quantity greater than zero are required.")
    summary = (f"Create production order:\n• Product: {item.name}\n• Quantity: {quantity:g}\n"
               f"• Line: {line.name}\n• Warehouse: {warehouse.name}")

    def run():
        order = ProductionOrder.objects.create(recipe=recipe, quantity=quantity, warehouse=warehouse,
                                               line=line, status="scheduled")
        return f"✅ {order.order_number} created. Start it with “start production order {order.id}”."
    return summary, run


def _find_production(user, ref):
    from production.models import ProductionOrder
    qs = ProductionOrder.objects.filter(recipe__product__company=user.company)
    ref = ref.upper()
    order = qs.filter(order_number=ref).first() or qs.filter(
        pk=int(re.sub(r"\D", "", ref) or 0)).first()
    if not order:
        raise Problem(f"Production order {ref} was not found.")
    return order


def _production_status(verb):
    def build(user, m):
        from rest_framework.exceptions import ValidationError
        from production import execution
        _need(user, f"{verb} production orders", "production")
        order = _find_production(user, m.group("ref"))
        summary = (f"{verb.title()} production order {order.order_number}:\n• Product: {order.recipe.product.name}\n"
                   f"• Quantity: {order.quantity:g}\n• Status now: {order.get_status_display()}")

        def run():
            try:
                if verb == "start":
                    execution.start_order(order, user)
                else:
                    execution.cancel_order(order, user, "Cancelled from chat")
            except ValidationError as exc:
                raise Problem(" ".join(str(d) for d in exc.detail))
            return f"✅ {order.order_number} {'started' if verb == 'start' else 'cancelled'}."
        return summary, run
    return build


def _expense(user, m):
    from finance.models import ExpenseRequest
    from .tools import create_expense_request
    try:
        amount = Decimal(m.group("amount").replace(",", ""))
    except InvalidOperation:
        raise Problem("Give a valid amount.")
    title = clean_name(m.group("title"))
    if amount <= 0 or not title:
        raise Problem("Give an amount and purpose, e.g. “create expense 500 for courier charges”.")
    words = {"travel": "transport", "freight": "transport", "courier": "transport", "electric": "utilities",
             "power": "utilities", "repair": "maintenance", "packag": "packaging", "train": "training",
             "labour": "labor", "labor": "labor", "software": "software", "safety": "safety",
             "machine": "equipment", "raw": "raw_material"}
    category = next((c for w, c in words.items() if w in title.lower()), "miscellaneous")
    label = dict(ExpenseRequest.CATEGORY_CHOICES)[category]

    def run():
        data = _tool_result(create_expense_request(user, title, str(amount), category))
        return f"✅ Expense request #{data['expense_id']} submitted for approval."
    return f"Submit expense request:\n• Purpose: {title}\n• Amount: {amount}\n• Category: {label}", run


def _approve_expense(user, m):
    from finance.models import ExpenseRequest
    from .tools import approve_expense_request
    _need(user, "approve expenses", "finance")
    expense = ExpenseRequest.objects.filter(company=user.company, pk=int(m.group("id"))).first()
    if not expense:
        raise Problem("That expense request was not found.")
    if expense.status != "pending":
        raise Problem(f"Expense #{expense.id} is already {expense.get_status_display()}.")

    def run():
        _tool_result(approve_expense_request(user, expense.id, "Approved from chat"))
        return f"✅ Expense #{expense.id} approved."
    return f"Approve expense #{expense.id}:\n• {expense.title}\n• Amount: {expense.amount}", run


def _maintenance(user, m):
    from maintenance.models import Equipment
    from .tools import schedule_maintenance
    _need(user, "schedule maintenance", "production")
    text = m.group("rest")
    priority = next((p for p in ("high", "low") if re.search(rf"\b{p}\b", text, re.I)), "medium")
    kind = "corrective" if re.search(r"repair|corrective|breakdown", text, re.I) else "preventive"
    name = re.sub(r"\b(?:high|low|medium)(?:\s+priority)?\b|\b(?:preventive|corrective|repair)\b|\bmachine\s+(?!\d)",
                  "", text, flags=re.I)
    equipment = _one(Equipment.objects.filter(line__company=user.company), name.strip(" ,"))

    def run():
        _tool_result(schedule_maintenance(user, equipment.id, kind, priority, "Requested from chat"))
        return f"✅ Maintenance requested for {equipment.name}."
    return (f"Request maintenance:\n• Equipment: {equipment.name}\n• Type: {kind}\n• Priority: {priority}"), run


def _scheduled_purchase(user, m):
    from inventory.models import Item
    from .agent_tools import schedule_procurement
    from .rules import parse_order_items, parse_schedule
    _need(user, "schedule purchases", "store")
    text = m.group(0)
    when, repeat, body = parse_schedule(text)
    if not when:
        raise Problem("Give a date, e.g. “order 500 kg sugar on 2026-12-01” or “… every month”.")
    items = parse_order_items(body)
    if len(items) != 1:
        raise Problem("Schedule one item at a time, e.g. “order 500 kg sugar next monday”.")
    item = _one(Item.objects.filter(company=user.company, category="raw_material"), items[0][0])
    quantity = items[0][1]

    def run():
        raw = schedule_procurement(user, item.name, quantity, when, repeat=repeat)
        return _tool_result(raw)
    return (f"Schedule a purchase order:\n• Item: {item.name}\n• Quantity: {quantity:g} {item.unit}\n"
            f"• First order date: {when}\n• Repeat: {repeat}"), run


_CREATE = r"(?:create|add|new|register|make)"
ACTIONS = [
    (rf"{_CREATE}\s+(?:a\s+)?(?:new\s+)?customer\b\s*(?P<rest>.*)$", _create_party("customer")),
    (rf"{_CREATE}\s+(?:a\s+)?(?:new\s+)?(?:vendor|supplier)\b(?!\s+price)\s*(?P<rest>.*)$", _create_party("vendor")),
    (rf"{_CREATE}\s+(?:a\s+)?(?:new\s+)?warehouse\b\s*(?P<rest>.*)$", _create_warehouse),
    (rf"{_CREATE}\s+(?:a\s+)?(?:new\s+)?(?:sales\s+order|order\s+for\s+customer)\b\s*(?P<rest>.*)$", _sales_order),
    (r"(?:book|take|place)\s+(?:an?\s+)?(?:new\s+)?(?:sales\s+)?order\s+(?P<rest>for\s+.*)$", _sales_order),
    (rf"(?:{_CREATE}|schedule|start)\s+(?:a\s+)?(?:new\s+)?(?:production|work)\s+order\s+(?:for\s+|of\s+)?(?P<qty>{NUM})\s+(?P<rest>.+)$", _production_order),
    (rf"(?:produce|manufacture)\s+(?P<qty>{NUM})\s+(?P<rest>.+)$", _production_order),
    (r"(?P<_v>start|begin)\s+(?:production|work)\s*(?:order)?\s*#?(?P<ref>(?:PRD-)?\d+)\s*$", _production_status("start")),
    (r"cancel\s+(?:production|work)\s*(?:order)?\s*#?(?P<ref>(?:PRD-)?\d+)\s*$", _production_status("cancel")),
    (rf"{_CREATE}\s+(?:a\s+)?(?:new\s+)?(?:item|product|material)\b\s*(?P<rest>.*)$", _create_item),
    (rf"(?:add|receive|increase)\s+(?P<qty>{NUM})\s+(?P<item>.+?)(?:\s+(?:to|in|into|at)\s+(?!stock$)(?P<wh>.+?))?(?:\s+(?:to|in)\s+stock)?\s*[.!]*$", _adjust_stock("add")),
    (rf"(?:remove|reduce|deduct|decrease|issue)\s+(?P<qty>{NUM})\s+(?P<item>.+?)(?:\s+(?:from|in|at)\s+(?!stock$)(?P<wh>.+?))?(?:\s+from\s+stock)?\s*[.!]*$", _adjust_stock("remove")),
    (rf"(?:set|update|change|correct)\s+(?:the\s+)?stock\s+(?:of|for)\s+(?P<item>.+?)(?:\s+in\s+(?P<wh>.+?))?\s+to\s+(?P<qty>{NUM})\s*[a-z]*[.!]*$", _adjust_stock("set")),
    (rf"(?:{_CREATE}|submit|raise)\s+(?:an?\s+)?expense(?:\s+request)?\s+(?:of\s+)?(?:[$₹€]|rs\.?\s*)?(?P<amount>{NUM})\s+(?:for\s+)?(?P<title>.+)$", _expense),
    (r"approve\s+expense(?:\s+request)?\s*#?(?P<id>\d+)\s*$", _approve_expense),
    (r"(?:schedule|request|raise|create|book)\s+(?:a\s+)?maintenance\s+(?:for|on|of)\s+(?P<rest>.+)$", _maintenance),
    (r"(?:order|buy|purchase|procure)\s+\d.*\b(?:every|monthly|weekly|next|tomorrow|on|from \d{4})\b.*$", _scheduled_purchase),
]
_COMPILED = [(re.compile(POLITE + pattern, re.I), build) for pattern, build in ACTIONS]


def _match(user, text):
    """(summary, run) for a command, None if it is not an action."""
    from .rules import is_scheduled
    for pattern, build in _COMPILED:
        if build is _scheduled_purchase and not is_scheduled(text):
            continue
        m = pattern.match(text)
        if m:
            return build(user, m)
    return None


def _payload(text, refresh=False, actions=None):
    return {"response": text, "refresh": refresh, "actions": actions or [], "mode": "rules"}


def handle(user, text, history=None):
    """Chat payload for an action or a yes/no reply to one, else None."""
    history = [h for h in (history or []) if isinstance(h, dict)]
    pending = (
        len(history) >= 2 and history[-1].get("role") == "assistant"
        and CONFIRM_MARK in str(history[-1].get("content", "")) and history[-2].get("role") == "user"
    )
    confirming = pending and bool(YES.match(text))
    if pending and NO.match(text):
        return _payload("Cancelled. Nothing was changed.")
    command = str(history[-2].get("content", "")).strip() if confirming else text
    if not getattr(user, "company", None):
        return None
    try:
        found = _match(user, command)
        if not found:
            return None
        summary, run = found
        if confirming:
            return _payload(run(), refresh=True)
        return _payload(f"{summary}\n\n{CONFIRM_MARK}", actions=list(ACTIONS_BUTTONS))
    except Problem as exc:
        return _payload(str(exc))
    except Exception as exc:  # an action must never take the chat down
        return _payload(f"⚠️ I could not complete that: {exc}")

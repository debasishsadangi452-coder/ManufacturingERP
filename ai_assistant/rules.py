"""Rule-based chat engine: answers common ERP questions with NO LLM.

The chat endpoint tries this first. A message is matched against an ordered
list of intent rules (regular expressions); the matching rule picks an
existing tool, pulls its arguments out of the text, runs it and formats the
JSON result as plain text. Because it only reuses the same tools the LLM
agents call, role checks and company scoping are unchanged.

Anything the rules do not understand returns ``None`` so the caller can hand
the message to the LLM (when one is configured) or show the help text.

Write operations that need a conversation (create customer, sales order,
quality check ...) stay with the LLM. Procurement (order / receive a PO) is
fully deterministic and handled here.
"""
import difflib
import json
import re
from datetime import timedelta

from django.utils import timezone

from . import rules_actions, rules_reads, rules_workflow
from .agents import FULL_TOOL_MAP, AGENTS, get_agent_tools

UNITS = (
    "kg|kgs|kilograms?|g|grams?|l|ltr|ltrs|litres?|liters?|ml|tons?|tonnes?|mt|"
    "units?|pcs|pieces?|nos|boxes|box|bags?|bottles?|cans?|cartons?|packs?|rolls?|reams?"
)
_WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]


# ---------------------------------------------------------------- formatting
def _humanize(key):
    return str(key).replace("_", " ").strip().capitalize()


def _scalar(value):
    if value is None or value == "":
        return "-"
    if isinstance(value, bool):
        return "yes" if value else "no"
    if isinstance(value, float):
        return f"{value:,.2f}".rstrip("0").rstrip(".")
    if isinstance(value, (dict, list)):
        return json.dumps(value, default=str)[:160]
    return str(value)


def _row(row):
    return " · ".join(f"{_humanize(k)}: {_scalar(v)}" for k, v in row.items())


def format_result(raw, title=""):
    """Turn a tool's JSON string into readable chat text."""
    try:
        data = json.loads(raw) if isinstance(raw, str) else raw
    except (TypeError, ValueError):
        return str(raw)

    if isinstance(data, dict):
        if data.get("template"):
            return data["template"]
        if data.get("error"):
            return f"⚠️ {data['error']}"
        if data.get("message") and len(data) == 1:
            return str(data["message"])

    head = f"**{title}**\n" if title else ""
    if isinstance(data, list):
        if not data:
            return f"{head}Nothing to show right now."
        shown = data[:15]
        lines = [f"• {_row(r) if isinstance(r, dict) else _scalar(r)}" for r in shown]
        if len(data) > len(shown):
            lines.append(f"…and {len(data) - len(shown)} more (see the module page for the full list).")
        return head + f"{len(data)} result(s):\n" + "\n".join(lines)

    if isinstance(data, dict):
        lines = []
        for key, value in data.items():
            if isinstance(value, list) and value and all(isinstance(v, dict) for v in value):
                lines.append(f"• {_humanize(key)}:")
                lines.extend(f"    – {_row(v)}" for v in value[:8])
                if len(value) > 8:
                    lines.append(f"    – …and {len(value) - 8} more")
            elif isinstance(value, dict):
                lines.append(f"• {_humanize(key)}: {_row(value)}")
            else:
                lines.append(f"• {_humanize(key)}: {_scalar(value)}")
        return head + "\n".join(lines)
    return head + _scalar(data)


# ------------------------------------------------------------------- parsing
def parse_date(text, today=None):
    """'friday', 'tomorrow', 'next monday', '2026-12-01' -> ISO date or None."""
    today = today or timezone.localdate()
    t = text.lower()
    m = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", t)
    if m:
        return m.group(1)
    if "tomorrow" in t:
        return (today + timedelta(days=1)).isoformat()
    if "today" in t:
        return today.isoformat()
    m = re.search(r"\b(?:next\s+|this\s+|on\s+|by\s+)?(" + "|".join(_WEEKDAYS) + r")\b", t)
    if m:
        ahead = (_WEEKDAYS.index(m.group(1)) - today.weekday()) % 7
        return (today + timedelta(days=ahead or 7)).isoformat()
    return None


def _num(text):
    return float(text.replace(",", ""))


def parse_order_items(text):
    """'order 5000 amber bottles and 200 kg sugar' -> [(name, qty), ...]."""
    body = re.sub(
        r"^\s*(?:please\s+)?(?:can you\s+|could you\s+)?(?:order|buy|purchase|procure|raise (?:a )?po for)\s+",
        "", text.strip(), flags=re.I,
    )
    body = re.sub(r"\b(?:from|via|with)\s+(?:vendor|supplier)\b.*$", "", body, flags=re.I)
    body = re.sub(r"\b(?:in|as)\s+(?:a\s+)?single\s+po\b.*$", "", body, flags=re.I)
    body = re.sub(r"\ball items\b.*$", "", body, flags=re.I)
    parts = re.split(r"\s*(?:,|&|\band\b|\bplus\b)\s*(?=\d)", body, flags=re.I)
    items = []
    for part in parts:
        m = re.match(
            rf"^\s*(\d[\d,]*(?:\.\d+)?)\s*(?:(?:{UNITS})\s+)?(?:of\s+)?(.+?)\s*[.!?]*$",
            part.strip(), flags=re.I,
        )
        if m:
            name = re.sub(r"\s+", " ", m.group(2)).strip(" .")
            if name:
                items.append((name, _num(m.group(1))))
    return items


# --------------------------------------------------------------------- rules
def _call(user, slug, tool, **kwargs):
    """Run one tool, honouring the selected agent's tool list. Returns
    (raw_json, handoff_text|None)."""
    _, allowed = get_agent_tools(slug, user)
    if tool not in allowed:
        owner = next(
            (a["name"] for a in AGENTS.values()
             if a["tools"] is None or tool in a["tools"]), "another AI teammate")
        owners = [a["name"] for a in AGENTS.values() if a["tools"] and tool in a["tools"]]
        return None, (
            f"That one is handled by {', '.join(owners) or owner}. "
            f"Switch to that teammate and ask again."
        )
    fn = FULL_TOOL_MAP[tool]
    return fn(user, **kwargs), None


def _simple(tool, title, **fixed):
    def run(user, slug, text, m):
        raw, hand = _call(user, slug, tool, **fixed)
        return hand or format_result(raw, title)
    return run


def _r_receive(user, slug, text, m):
    raw, hand = _call(user, slug, "receive_procurement", po_id=int(m.group(1)))
    return hand or format_result(raw), True


_SCHEDULED = re.compile(r"\b(?:every|monthly|weekly|daily|recurring|next (?:week|month|\w+day)|tomorrow|on the \d|on \d|on (?:" + "|".join(_WEEKDAYS) + r")|\d{4}-\d{2}-\d{2})\b", re.I)


def is_scheduled(text):
    return bool(_SCHEDULED.search(text))


def parse_schedule(text, today=None):
    """'order 5 kg x on 2026-12-01 every month' -> (iso_date, repeat, rest)."""
    today = today or timezone.localdate()
    t = text.lower()
    repeat = "monthly" if re.search(r"\bmonthly\b|\bevery month\b", t) else (
        "weekly" if re.search(r"\bweekly\b|\bevery week\b|\bevery (?:" + "|".join(_WEEKDAYS) + r")\b", t) else "none")
    when = parse_date(t.replace("every ", ""), today)
    m = re.search(r"\bon (?:the )?(\d{1,2})(?:st|nd|rd|th)?\b(?!-)(?:\s+of\s+(next|this|every)\s+month)?", t)
    if not when and m:
        day = int(m.group(1))
        first = today.replace(day=1)
        if m.group(2) == "next" or (m.group(2) != "this" and day < today.day):
            first = (first + timedelta(days=32)).replace(day=1)
        try:
            when = first.replace(day=day).isoformat()
        except ValueError:
            when = None
    if not when and "next week" in t:
        when = (today + timedelta(days=7)).isoformat()
    if not when and "next month" in t:
        when = (today.replace(day=1) + timedelta(days=32)).replace(day=1).isoformat()
    if not when and repeat != "none":
        when = today.isoformat()
    body = re.split(r"\s+(?=(?:on|every|monthly|weekly|next|tomorrow|today|from \d{4}|starting)\b)", text, maxsplit=1,
                    flags=re.I)[0]
    return when, repeat, body


def _r_order(user, slug, text, m):
    if is_scheduled(text):
        return None  # handled as a scheduled-purchase action
    items = parse_order_items(text)
    if not items:
        return ("Tell me the quantity and item, e.g. “Order 500 kg sugar” or "
                "“Order 200 bottles and 50 kg sugar”."), False
    if len(items) == 1:
        raw, hand = _call(user, slug, "procure_item", item_name=items[0][0], quantity=items[0][1])
    else:
        raw, hand = _call(
            user, slug, "procure_items",
            items=[{"item_name": n, "quantity": q} for n, q in items],
        )
    if hand:
        return hand, False
    try:
        data = json.loads(raw)
    except (TypeError, ValueError):
        data = {}
    return {"text": format_result(raw), "form": data.get("form") if isinstance(data, dict) else None}, True


def _r_stock(user, slug, text, m):
    name = (m.groupdict().get("item") or "").strip(" ?.!")
    name = re.sub(r"\s*\b(?:do (?:we|i) have|have we got|is there|are there|we have|left|available|remaining|"
                  r"in (?:stock|hand)|on hand|currently|now|today)\b.*$", "", name, flags=re.I).strip()
    name = re.sub(r"^(?:of|for|the|my|our)\s+", "", name, flags=re.I)
    if name.lower() in ("", "stock", "inventory", "all", "everything", "levels", "items"):
        name = None
    if not name and getattr(user, "company", None):
        from inventory.models import Item
        named = [n for n in Item.objects.filter(company=user.company).values_list("name", flat=True)[:2000]
                 if re.search(rf"\b{re.escape(n)}\b", text, re.I)]
        name = max(named, key=len) if named else None
    raw, hand = _call(user, slug, "get_inventory_summary", **({"item_name": name} if name else {}))
    if hand:
        return hand
    try:
        rows = json.loads(raw)
    except (TypeError, ValueError):
        rows = None
    if isinstance(rows, list) and not rows and name:
        return f"No stock records match “{name}”."
    return format_result(raw, f"Stock — {name}" if name else "Stock on hand")


def _r_feasibility(user, slug, text, m):
    qty = _num(m.group("qty"))
    product = re.sub(r"^(?:of|the)\s+", "", m.group("product").strip(" ?.!"), flags=re.I)
    due = parse_date(text)
    kwargs = {"product_name": product, "quantity": qty}
    if due:
        kwargs["due_date"] = due
    raw, hand = _call(user, slug, "check_order_feasibility", **kwargs)
    return hand or format_result(raw, "Order feasibility")


def _r_dormant(user, slug, text, m):
    days = re.search(r"(\d+)\s*days?", text, re.I)
    raw, hand = _call(user, slug, "find_dormant_customers", days=int(days.group(1)) if days else 90)
    return hand or format_result(raw, "Customers who stopped ordering")


def _r_horizon(tool, title, key):
    def run(user, slug, text, m):
        days = re.search(r"(\d+)\s*days?", text, re.I)
        kwargs = {key: int(days.group(1))} if days else {}
        raw, hand = _call(user, slug, tool, **kwargs)
        return hand or format_result(raw, title)
    return run


def _r_supplier(user, slug, text, m):
    raw, hand = _call(user, slug, "recommend_suppliers", item_name=m.group("item").strip(" ?.!"))
    return hand or format_result(raw, "Supplier recommendation")


# Ordered: first match wins. (regex, handler). Handlers return text, or
# (text_or_dict, refresh_flag).
RULES = [
    (r"\breceiv\w*\s+(?:po|purchase order)?\s*#?-?(\d+)", _r_receive),
    (r"\b(?:book|goods)\s+(?:in|received)\s+po\s*#?-?(\d+)", _r_receive),
    (r"^\s*(?:please\s+)?(?:can you\s+|could you\s+)?(?:order|buy|purchase|procure)\s+\d", _r_order),
    (r"\bcan (?:we|you)\s+(?:finish|complete|make|deliver|produce)\s+(?P<qty>[\d,\.]+)\s*(?:units?\s+|pcs\s+)?(?:of\s+)?(?P<product>.+?)(?:\s+(?:by|before|on|in)\b.*)?$", _r_feasibility),
    (r"\b(?:what|which)\b.*\b(?:reorder|re-order|restock|low stock|running low|shortage)", _simple("detect_reorder_needs", "Items to reorder")),
    (r"\b(?:reorder|re-order|restock|low[- ]stock|running low|below minimum|shortage)", _simple("detect_reorder_needs", "Items to reorder")),
    (r"\b(?:best|recommend\w*|cheapest)\s+(?:vendor|supplier)s?\s+(?:for|of)\s+(?P<item>.+)", _r_supplier),
    (r"\bscheduled\s+(?:procurement|purchase|order)s?", _simple("list_scheduled_procurements", "Scheduled purchases")),
    (r"\bdormant|haven'?t ordered|not ordered|stopped ordering|inactive customers?|lost customers?|churn", _r_dormant),
    (r"\b(?:line|lines)\b.*\b(?:losing money|profit\w*|loss|margin)|\bwhich\s+line\b.*\b(?:money|profit)", _r_horizon("analyze_line_profitability", "Line profitability", "days")),
    (r"\bcash\s*-?flow|\bforecast\b.*\b(?:cash|money)|\bnext month\b.*\b(?:cash|money)", _r_horizon("forecast_cash_flow", "Cash-flow forecast", "horizon_days")),
    (r"\b(?:revenue|profit|income|expenses?|finance overview|financial|p&l|budget health)\b", _simple("get_finance_overview", "Finance overview")),
    (r"\b(?:rejection|defects?|quality (?:performance|trend|report|overview)|how(?:'s| is) quality|is quality)\b", _r_horizon("analyze_quality_performance", "Quality performance", "days")),
    (r"\b(?:quality checks?|inspections?)\b", _simple("list_quality_checks", "Recent quality checks")),
    (r"\b(?:likely to fail|predict\w*\s+(?:failure|breakdown)|will fail|failure risk|breakdown risk|predictive maintenance)\b", _simple("predict_equipment_failure", "Failure forecast")),
    (r"\b(?:equipment|machines?)\b.*\b(?:health|status|condition)|\b(?:health|status)\b.*\b(?:equipment|machines?)\b", _simple("get_equipment_health", "Equipment health")),
    (r"\b(?:snapshot|digital twin|what needs my attention|attention today|factory overview|plant overview|dashboard summary|status of (?:the )?(?:factory|plant))\b", _simple("get_digital_twin", "Factory snapshot")),
    (r"\b(?:running|in progress|currently producing|active)\b.*\b(?:production|batch\w*|lines?|orders?)\b|\bproduction status\b|\bwhat'?s running\b", _simple("check_production_status", "Running production")),
    (r"\b(?:production|work)\s+orders?\b|\bbatches\b", _simple("list_production_orders", "Production orders")),
    (r"\b(?:production )?lines\b(?!.*\b(?:money|profit))", _simple("list_production_lines", "Production lines")),
    (r"\brecipes?\b|\bbill of materials?\b|\bbom\b", _simple("list_production_recipes", "Recipes")),
    (r"\b(?:pending|open)\s+(?:sales\s+)?orders?\b|\bsales orders?\b|\border ?book\b", _simple("list_pending_sales_orders", "Pending sales orders")),
    (r"\bcustomers?\b", _simple("list_customers", "Customers")),
    (r"\bvendors?\b|\bsuppliers?\b", _simple("list_vendors", "Vendors")),
    (r"\bwarehouses?\b", _simple("list_warehouses", "Warehouses")),
    (r"\battendance\b|\bwho(?:'s| is) (?:present|absent|in today)\b", _simple("list_attendance", "Attendance")),
    (r"\bemployees?\b|\bstaff\b|\bheadcount\b|\bworkers?\b", _simple("list_employees", "Employees")),
    (r"\bvehicles?\b|\bfleet\b|\btrucks?\b", _simple("list_vehicles", "Vehicles")),
    (r"\bdelivery routes?\b|\broutes\b", _simple("list_delivery_routes", "Delivery routes")),
    (r"\b(?:stock|inventory|how (?:much|many)|on hand|availability)\b\s*(?:levels?\s*)?(?:of|for|is|are)?\s*(?P<item>.*)", _r_stock),
    (r"\b(?:items|products|materials|catalog)\b", _simple("list_items", "Items")),
]
_COMPILED = [(re.compile(p, re.I), h) for p, h in RULES]

# Messages that create or change records are conversational (they need a
# confirmation turn), so they are left to the AI model.
WRITE_VERBS = re.compile(
    r"^\s*(?:please\s+)?(?:can you\s+|could you\s+)?(?:create|add|new|register|delete|remove|update|change|"
    r"schedule|approve|reject|record|submit|adjust|set|mark|cancel)\b", re.I)

GREETING = re.compile(r"^\s*(?:hi|hello|hey|help|menu|what can you do\??|good (?:morning|afternoon|evening))\b[\s!.?]*$", re.I)


def help_text(slug="plant-manager", llm_note=""):
    agent = AGENTS.get(slug) or AGENTS["plant-manager"]
    samples = "\n".join(f"• {q}" for q in agent["sample_questions"])
    return (
        f"{llm_note}Here is what I can do without the AI model:\n\n"
        f"**Ask about**\n"
        f"• Stock — “stock of sugar”, “what do we need to reorder?”\n"
        f"• Purchasing — “order 500 kg sugar”, “receive PO 12”, “best supplier for sugar”\n"
        f"• Production — “what’s running now?”, “production orders”, “can we finish 5000 units of Cola by Friday?”\n"
        f"• Sales — “pending sales orders”, “customers who haven’t ordered in 90 days”\n"
        f"• Finance — “revenue and profit”, “cash flow next month”\n"
        f"• Maintenance & quality — “equipment health”, “which machines may fail?”, “rejection rate”\n"
        f"• Overview — “factory snapshot”, “which line is losing money?”\n"
        f"• Lists — customers, vendors, warehouses, items, employees, attendance, vehicles\n\n"
        f"**Try for {agent['name']}**\n{samples}\n\n"
        f"**Do things** (I ask you to confirm first)\n"
        f"• “create customer Acme Traders, email a@acme.com” · “create vendor …” · “create warehouse North in Pune”\n"
        f"• “create item Cocoa as raw material unit kg” · “add 50 sugar to Main” · “set stock of sugar to 100”\n"
        f"• “create sales order for Acme: 10 Cola and 5 Soda”\n"
        f"• “create production order for 100 Cola” · “start production order 5”\n"
        f"• “create expense 500 for courier” · “schedule maintenance for Mixer”\n"
        f"• “order 500 kg sugar next monday” (scheduled purchase)\n\n"
        f"Free-form conversation and reading uploaded photos need the AI model."
    )


# Keywords used to repair spelling mistakes ("stok", "custmer", "invioce").
VOCABULARY = (
    "stock inventory reorder customer customers vendor vendors supplier suppliers warehouse warehouses "
    "invoice invoices purchase production orders order sales revenue profit expense expenses quality "
    "rejection equipment machine machines maintenance employee employees attendance vehicle vehicles "
    "dashboard snapshot forecast pending overdue unpaid receive create schedule status"
).split()
# Common Hindi / Hinglish words typed in Latin script.
SYNONYMS = [
    (r"\b(?:dikhao|dikhaiye|batao|bataiye)\b", "show"), (r"\bkitn[ai]\b", "how much"),
    (r"\b(?:grahak)\b", "customer"), (r"\b(?:maal|saman)\b", "stock"), (r"\bbikri\b", "sales"),
    (r"\b(?:kharcha)\b", "expense"), (r"\b(?:aaj)\b", "today"), (r"\bqty\b", "quantity"),
]


def normalise(text):
    for pattern, word in SYNONYMS:
        text = re.sub(pattern, word, text, flags=re.I)

    def fix(match):
        word = match.group(0)
        if word.lower() in VOCABULARY:
            return word
        close = difflib.get_close_matches(word.lower(), VOCABULARY, n=1, cutoff=0.8)
        return close[0] if close else word
    return re.sub(r"[A-Za-z]{4,}", fix, text)


def answer(user, message, agent_slug="plant-manager", history=None):
    """Return a chat payload dict, or None when no rule matches."""
    text = (message or "").strip()
    if not text or FREE_FORM.match(text):
        return None
    acted = rules_actions.handle(user, text, history)
    if acted is not None:
        return acted
    result = _answer_records(user, text, agent_slug)
    if result is None:
        fixed = normalise(text)
        if fixed != text:
            result = rules_actions.handle(user, fixed) or _answer_records(user, fixed, agent_slug)
            # A repaired command is confirmed against the words actually typed,
            # so only read answers and corrections are taken from the repair.
            if result and rules_actions.CONFIRM_MARK in result["response"]:
                result = {"response": f"Did you mean: “{fixed}”? Send that to continue.",
                          "refresh": False, "actions": [], "mode": "rules"}
    return result


def _answer_records(user, text, agent_slug):
    """A read answer with the next steps as buttons; records that no read rule
    covers get their own card."""
    result = _answer_read(user, text, agent_slug)
    if result is None:
        own = rules_workflow.record_card(user, text) or rules_workflow.listing(user, text)
        if own:
            result = {"response": own[0], "refresh": False, "actions": own[1], "mode": "rules"}
    elif not result.get("actions"):
        result["actions"] = rules_workflow.options_for(user, text)
    return result


# Writing, reasoning and opinion requests need a language model; matching them
# on a stray keyword ("email our supplier") would give a wrong answer.
FREE_FORM = re.compile(
    r"^\s*(?:please\s+|can you\s+|could you\s+)*(?:write|draft|compose|summari[sz]e|translate|explain|rewrite|"
    r"brainstorm|why\b|what should|should (?:we|i)\b|how can we improve)", re.I)


def _answer_read(user, text, agent_slug):
    if GREETING.match(text):
        return {"response": help_text(agent_slug), "refresh": False, "actions": [], "mode": "rules"}
    if getattr(user, "company", None):
        for pattern, handler in rules_reads.EARLY:
            m = pattern.search(text)
            if not m or (WRITE_VERBS.match(text) and handler not in (rules_reads.how_to, rules_reads.delete_request)):
                continue
            try:
                out = handler(user, text, m)
            except Exception as exc:
                out = f"⚠️ I could not complete that request: {exc}"
            if out is not None:
                return {"response": out, "refresh": False, "actions": [], "mode": "rules"}
    if WRITE_VERBS.match(text):
        return None
    for pattern, handler in _COMPILED:
        m = pattern.search(text)
        if not m:
            continue
        try:
            out = handler(user, agent_slug, text, m)
        except Exception as exc:  # a rule must never take the chat down
            return {
                "response": f"⚠️ I could not complete that request: {exc}",
                "refresh": False, "actions": [], "mode": "rules",
            }
        refresh, form = False, None
        if out is None or (isinstance(out, tuple) and out[0] is None):
            return None
        if isinstance(out, tuple):
            out, refresh = out
        if isinstance(out, dict):
            form, out = out.get("form"), out["text"]
        payload = {"response": out, "refresh": bool(refresh), "actions": [], "mode": "rules"}
        if form:
            payload["form"] = form
        return payload
    return None

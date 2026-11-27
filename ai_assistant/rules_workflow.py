"""Act on existing records from chat with NO LLM: "send SO-143 to production",
"pick DSP-00002", "pass QC 5".

Every change goes through the same API endpoint the screens use, so permissions,
validations, stock movements and ledger postings are identical. Each record also
offers its next steps as buttons. Writes are confirmed first (rules_actions).
"""
import re
from dataclasses import dataclass, field
from datetime import timedelta

from django.conf import settings
from django.db.models import Q
from django.urls import resolve
from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from .rules_common import allowed

MAX_BUTTONS = 6


def call_api(user, method, path, data=None):
    """Run a real API endpoint as `user`; returns (status_code, data)."""
    host = next((h for h in settings.ALLOWED_HOSTS if h != "*" and not h.startswith(".")), "localhost")
    request = getattr(APIRequestFactory(), method)(path, data or {}, format="json", HTTP_HOST=host)
    force_authenticate(request, user=user)
    match = resolve(path)
    response = match.func(request, *match.args, **match.kwargs)
    return response.status_code, getattr(response, "data", None)


def error_text(data):
    if isinstance(data, dict):
        for key in ("error", "detail"):
            if data.get(key):
                extra = f" {error_text(data['details'])}" if data.get("details") else ""
                return error_text(data[key]) + extra
        return " ".join(error_text(v) for v in data.values())
    if isinstance(data, (list, tuple)):
        return " ".join(error_text(v) for v in data)
    return str(data or "The system refused this action.")


class Missing(Exception):
    """The command needs more information."""


@dataclass
class Step:
    key: str
    words: str                   # regex over the message, with the reference removed
    label: str                   # button and summary text
    command: str                 # what the button sends; {ref} is filled in
    statuses: tuple              # statuses in which the button is offered
    request: object              # (obj, text) -> (method, path, body)
    roles: tuple = ()            # who sees the button (the API enforces access)


@dataclass
class Kind:
    key: str
    title: str
    ref: str                     # regex; one group holds the number or code
    plural: str                  # regex for "show dispatches"
    queryset: object             # company -> queryset
    name: object                 # obj -> reference shown to the user
    describe: object             # obj -> short detail lines
    steps: list = field(default_factory=list)
    open_statuses: tuple = ()
    code_field: str = ""         # field holding a code such as PRD-00005
    roles: tuple = ()            # who may look at the record
    related: object = None       # obj -> [(kind_key, obj)]


def _post(url, body=None):
    """A step that posts to `url`, formatted with the record's id."""
    return lambda obj, text: ("post", url.format(id=obj.pk), body(obj, text) if body else {})


def _numbers(text):
    text = re.sub(r"\d{4}-\d{2}-\d{2}", " ", text)
    return [float(n.replace(",", "")) for n in re.findall(r"(?<![\w-])\d[\d,]*(?:\.\d+)?", text)]


# --- request bodies -----------------------------------------------------------

def _plan_request(order, text):
    from production.models import ManufacturingSettings
    base = f"/api/sales/sales-orders/{order.pk}/"
    settings_ = ManufacturingSettings.for_company(order.customer.company)
    # Like the screens: make-to-stock companies release a pending order straight to
    # production; every other order gets a production plan.
    release = order.status == "pending" and settings_.business_model != "mto"
    quantity = _numbers(text)
    if not quantity:
        return "post", base + ("mark_ready_for_production/" if release else "create_production_plan/"), {}
    lines = list(order.salesorderitem_set.all())
    if len(lines) != 1:
        raise Missing("This order has several products, so I can only send all of it. "
                      "Use Sales to plan one line partly.")
    return "post", base + "create_production_plan/", {"item_id": lines[0].item_id, "planned_quantity": quantity[0]}


def _output_body(order, text):
    quantity = _numbers(text)
    if not quantity:
        raise Missing(f"How many units? e.g. “report output 20 on {order.order_number}”.")
    return {"quantity": quantity[0]}


def _convert_body(plan, text):
    from production.models import ProductionLine
    body = {}
    line = re.search(r"\bon\s+(?:line\s+)?(.+?)\s*$", text.replace("§", " "), re.I)
    if line:
        found = [l for l in ProductionLine.objects.filter(company=plan.company)
                 if line.group(1).strip().lower() in l.name.lower()]
        if len(found) != 1:
            names = ", ".join(l.name for l in ProductionLine.objects.filter(company=plan.company))
            raise Missing(f"Which production line? Available: {names}.")
        body["line"] = found[0].pk
    quantity = _numbers(text[:line.start()] if line else text)
    if quantity:
        body["quantity"] = quantity[0]
    return body


def _qc_body(check, text):
    body = {}
    for key, words in (("accepted_quantity", "accept(?:ed)?|pass(?:ed)?"), ("rejected_quantity", "reject(?:ed)?|fail(?:ed)?"),
                       ("rework_quantity", "rework"), ("quarantined_quantity", "quarantine[d]?|hold")):
        hit = re.search(rf"\b(?:{words})\s+(\d+(?:\.\d+)?)", text, re.I)
        if hit:
            body[key] = float(hit.group(1))
    return body


def _shipment_body(dispatch, text):
    from fulfillment.models import Dispatch
    body = {}
    for mode, label in Dispatch.MODE_CHOICES:
        if re.search(rf"\b(?:{mode}|{label}|{mode.split('_')[-1]})\b", text, re.I):
            body["shipment_mode"] = mode
    carrier = re.search(r"\b(?:carrier|via|with)\s+(.+?)\s*$", text.replace("§", " "), re.I)
    if carrier:
        body["carrier"] = carrier.group(1).strip()
        body.setdefault("shipment_mode", "courier")
    if body.get("shipment_mode") is None and not dispatch.shipment_mode:
        raise Missing(f"How will it ship? e.g. “shipment details {dispatch.dispatch_number} road carrier "
                      f"BlueDart” or “customer pickup {dispatch.dispatch_number}”.")
    return body


def _payment_body(invoice, text):
    amount = _numbers(text)
    return {"amount": str(amount[0] if amount else invoice.balance_due)}


def _task_body(task, text):
    from .rules import parse_date
    date = parse_date(text)
    if task.status == "requested" and not date:
        raise Missing(f"When should it happen? e.g. “approve task {task.pk} on "
                      f"{timezone.localdate() + timedelta(days=1)}”.")
    return {"scheduled_date": date} if date else {}


# --- related records ----------------------------------------------------------

def _order_related(order):
    found = [("plan", p) for p in order.production_plans.exclude(status__in=["cancelled", "converted"])]
    found += [("work", w) for w in order.production_orders.exclude(status__in=["cancelled", "closed", "completed"])]
    found += [("dispatch", d) for d in order.dispatches.exclude(status__in=["cancelled", "delivered"])]
    found += [("invoice", i) for i in order.invoices.exclude(status__in=["paid", "cancelled"])]
    return found


def _plan_related(plan):
    return [("work", w) for w in plan.production_orders.exclude(status__in=["cancelled", "closed"])]


def _work_related(order):
    return [("qc", q) for q in order.qualitycheck_set.filter(status="pending")]


# --- the records --------------------------------------------------------------

def _models():
    from fulfillment.models import Dispatch
    from hardware.models import ReturnAuthorization
    from maintenance.models import MaintenanceTask
    from procurement.models import PurchaseOrder
    from production.models import ProductionOrder, ProductionPlan
    from quality.models import QualityCheck
    from sales.models import Invoice, SalesOrder
    from workforce.models import LeaveRequest
    return (SalesOrder, ProductionPlan, ProductionOrder, QualityCheck, PurchaseOrder, Dispatch, Invoice,
            ReturnAuthorization, MaintenanceTask, LeaveRequest)


def _order_lines(order):
    return [f"{i.item.name}: {i.quantity:g} ordered, {i.shipped_quantity:g} shipped"
            for i in order.salesorderitem_set.select_related("item")]


SO = "/api/sales/sales-orders/{id}/"
WO = "/api/production/production-orders/{id}/"
PP = "/api/production/plans/{id}/"
QC = "/api/quality/quality-checks/{id}/"
PO = "/api/procurement/purchase-orders/{id}/"
DSP = "/api/fulfillment/dispatches/{id}/"
RMA = "/api/hardware/returns/{id}/"
TASK = "/api/maintenance/tasks/{id}/"
LEAVE = "/api/workforce/leave-requests/{id}/"
OPEN_WORK = ("draft", "pending_approval", "approved", "material_pending", "scheduled", "delayed")
RUNNING = ("running", "partially_completed")


def kinds():
    (SalesOrder, ProductionPlan, ProductionOrder, QualityCheck, PurchaseOrder, Dispatch, Invoice,
     ReturnAuthorization, MaintenanceTask, LeaveRequest) = _models()
    sales, shop, qa, store, money = ("sales",), ("production",), ("quality",), ("store",), ("finance",)
    return [
        Kind("plan", "Production plan", r"\b(PPO-[\d-]*\d)\b|\bproduction plan\s*#?(\d+)\b", r"production plans?",
             lambda c: ProductionPlan.objects.filter(company=c), lambda o: o.plan_number,
             lambda o: [f"{o.item.name}: {o.planned_quantity:g} planned, {o.remaining_quantity:g} not yet scheduled"],
             [Step("approve", r"\bapprove\b", "Approve plan", "approve {ref}", ("pending_approval",),
                   _post(PP + "approve/"), shop),
              Step("mrp", r"\bmaterials?\b|\bmrp\b|\bshortage", "Check materials", "check materials for {ref}",
                   ("planned", "approved", "partially_converted"), _post(PP + "mrp/"), shop),
              Step("cancel", r"\bcancel\b", "Cancel plan", "cancel {ref}", ("planned", "approved", "pending_approval"),
                   _post(PP + "change_status/", lambda o, t: {"status": "cancelled"}), shop),
              Step("convert", r"\bwork order\b|\bconvert\b|\bschedule\b|\bproduce\b|\bsend\b.*\bproduction\b",
                   "Create work order", "create work order from {ref}",
                   ("planned", "approved", "partially_converted"), _post(PP + "convert/", _convert_body), shop)],
             ("pending_approval", "planned", "approved", "partially_converted"), "plan_number",
             ("production", "sales", "store"), _plan_related),
        Kind("work", "Work order", r"\b(PRD-\d+)\b|\b(?:production|work) order\s*#?(\d+)\b",
             r"(?:work|production) orders?",
             lambda c: ProductionOrder.objects.filter(recipe__product__company=c), lambda o: o.order_number,
             lambda o: [f"{o.recipe.product.name}: {o.produced_quantity:g} of {o.quantity:g} produced"],
             [Step("approve", r"\bapprove\b", "Approve", "approve {ref}", ("draft", "pending_approval"),
                   _post(WO + "approve/"), shop),
              Step("materials", r"\bmaterials?\b", "Recheck materials", "refresh materials for {ref}",
                   ("material_pending",), _post(WO + "refresh_materials/"), shop),
              Step("output", r"\boutput\b|\bproduced\b", "Report part output", "report output 1 on {ref}", (),
                   _post(WO + "report_output/", _output_body), shop),
              Step("start", r"\bstart\b|\bbegin\b", "Start work", "start {ref}", ("approved", "scheduled", "delayed"),
                   _post(WO + "start_work/"), shop),
              Step("complete", r"\bcomplete\b|\bfinish\b", "Complete (send to QA)", "complete {ref}", RUNNING,
                   _post(WO + "complete/"), shop),
              Step("close", r"\bclose\b", "Close", "close {ref}", ("completed", "partially_completed"),
                   _post(WO + "close/"), shop),
              Step("cancel", r"\bcancel\b", "Cancel", "cancel {ref}", OPEN_WORK,
                   _post(WO + "cancel/", lambda o, t: {"reason": "Cancelled from chat"}), shop)],
             OPEN_WORK + RUNNING, "order_number", ("production", "sales", "store", "quality"), _work_related),
        Kind("qc", "Quality check", r"\b(?:QC|quality check|inspection)\s*[#-]?\s*(\d+)\b",
             r"quality checks?|inspections?",
             lambda c: QualityCheck.objects.filter(
                 Q(item__company=c) | Q(production_order__recipe__product__company=c)).distinct(),
             lambda o: f"QC {o.pk}",
             lambda o: [f"{(o.item or o.production_order.recipe.product).name}: "
                        f"{o.inspected_quantity or 0:g} to inspect"],
             [Step("rework", r"\bsend\b.*\brework\b", "Send to rework", "send {ref} to rework", (),
                   _post(QC + "send_to_rework/"), qa),
              Step("decide", r"\b(?:accept\w*|pass\w*|reject\w*|fail\w*|rework|quarantine\w*|hold)\s+\d",
                   "Record split result", "{ref} accept 1 reject 1", (), _post(QC + "decide/", _qc_body), qa),
              Step("pass", r"\bpass\b|\bapprove\b|\baccept\b", "Pass all", "pass {ref}", ("pending",),
                   _post(QC + "approve/"), qa),
              Step("reject", r"\breject\b|\bfail\b", "Reject all", "reject {ref}", ("pending",),
                   _post(QC + "reject/"), qa)],
             ("pending",), "", ("quality", "production")),
        Kind("order", "Sales order", r"\bSO[\s#-]*(\d+)\b|\bsales order\s*#?(\d+)\b", r"sales orders?|\border ?book",
             lambda c: SalesOrder.objects.filter(customer__company=c), lambda o: f"SO-{o.pk}",
             lambda o: [o.customer.name] + _order_lines(o),
             [Step("production", r"\bproduction\b|\bmanufactur\w*", "Send to production",
                   "send {ref} to production", ("confirmed",), _plan_request, ("sales", "store", "production")),
              Step("confirm", r"\bconfirm\b|\bapprove\b", "Confirm order", "confirm {ref}",
                   ("draft", "pending", "pending_approval"), _post(SO + "confirm_order/"), sales),
              Step("allocate", r"\ballocat\w*|\breserve\b", "Allocate stock", "allocate stock to {ref}",
                   ("confirmed", "shipped"),
                   lambda o, t: ("post", f"/api/fulfillment/orders/{o.pk}/allocate/", {}), ("sales", "store")),
              Step("dispatch", r"\bdispatch\b|\bpick list\b", "Create dispatch", "create dispatch for {ref}",
                   ("confirmed", "shipped"),
                   lambda o, t: ("post", "/api/fulfillment/dispatches/", {"sales_order": o.pk}), ("sales", "store")),
              Step("invoice", r"\binvoice\b", "Create invoice", "create invoice for {ref}",
                   ("shipped", "delivered"), _post(SO + "generate_invoice/"), ("sales", "finance")),
              Step("ship", r"\bship\b|\bfulfil+\w*", "Ship now", "ship {ref}", (),
                   _post(SO + "fulfill_order/"), ("sales", "store")),
              Step("close", r"\bclose\b", "Close short", "close {ref}", (), _post(SO + "close_order/"), sales)],
             ("draft", "pending", "pending_approval", "confirmed", "shipped"), "",
             ("sales", "store", "production", "finance"), _order_related),
        Kind("purchase", "Purchase order", r"\b(?:PO|purchase order)\s*[#-]?\s*(\d+)\b", r"purchase orders?",
             lambda c: PurchaseOrder.objects.filter(vendor__company=c), lambda o: f"PO {o.pk}",
             lambda o: [f"{o.vendor.name} · total {o.total_amount}"],
             [Step("request", r"\brequest\b.*\bapproval\b|\bsubmit\b", "Request approval",
                   "request approval for {ref}", ("draft",), _post(PO + "request_approval/"), store),
              Step("approve", r"\bapprove\b", "Approve", "approve {ref}", ("draft", "pending"),
                   lambda o, t: ("patch", PO.format(id=o.pk), {"status": "approved"}), ("admin",)),
              # Receiving is handled by the "receive PO 12" rule.
              Step("receive", r"(?!)", "Receive goods", "receive {ref}",
                   ("approved", "ordered", "partially_received"), None, store),
              Step("pay", r"\bpay\b", "Pay vendor bill", "pay bill for {ref}", ("received",),
                   _post(PO + "pay_bill/", lambda o, t: {"amount": _numbers(t)[0]} if _numbers(t) else {}),
                   ("admin",))],
             ("draft", "pending", "approved", "ordered", "partially_received"), "", ("store", "finance")),
        Kind("dispatch", "Dispatch", r"\b(DSP-\d+)\b|\bdispatch\s*#?(\d+)\b", r"dispatch(?:es)?|shipments?",
             lambda c: Dispatch.objects.filter(company=c), lambda o: o.dispatch_number,
             lambda o: [f"SO-{o.sales_order_id} · {o.sales_order.customer.name}"],
             [Step("pick", r"\bpick\b", "Pick", "pick {ref}", ("picking",), _post(DSP + "pick/"), store),
              Step("pack", r"\bpack\b", "Pack", "pack {ref}", ("picked",), _post(DSP + "pack/"), store),
              Step("stage", r"\bstage\b", "Stage", "stage {ref}", ("packed",), _post(DSP + "stage/"), store),
              Step("prepare", r"\bshipment details\b|\bprepare\b|\bpick ?up\b|\bcarrier\b", "Customer pickup",
                   "customer pickup {ref}", ("staged",), _post(DSP + "prepare/", _shipment_body), ("store", "sales")),
              Step("verify", r"\bverify\b", "Verify", "verify {ref}", ("prepared",), _post(DSP + "verify/"),
                   ("store", "sales")),
              Step("invoice", r"\binvoice\b", "Create invoice", "invoice {ref}", (), _post(DSP + "invoice/"),
                   ("sales", "finance")),
              Step("deliver", r"\bdeliver(?:ed)?\b", "Mark delivered", "mark {ref} delivered", ("dispatched",),
                   _post(DSP + "deliver/"), ("store", "sales")),
              Step("cancel", r"\bcancel\b", "Cancel dispatch", "cancel {ref}",
                   ("picking", "picked", "packed", "staged", "prepared", "verified"), _post(DSP + "cancel/"), store),
              Step("confirm", r"\bconfirm\b|\bdispatch\b|\bship\b|\bsend\b", "Confirm dispatch",
                   "confirm dispatch {ref}", ("verified",), _post(DSP + "confirm/"), ("store", "sales"))],
             ("picking", "picked", "packed", "staged", "prepared", "verified", "dispatched"), "dispatch_number",
             ("sales", "store")),
        Kind("invoice", "Invoice", r"\bINV[\s#-]*(\d+)\b|\binvoice\s*#?(\d+)\b", r"invoices?",
             lambda c: Invoice.objects.filter(company=c), lambda o: f"INV-{o.pk}",
             lambda o: [f"{o.customer.name} · total {o.total_amount} · due {o.balance_due}"],
             [Step("pay", r"\bpay(?:ment)?\b|\bpaid\b", "Record full payment", "record full payment for {ref}",
                   ("open", "partial"), _post("/api/sales/invoices/{id}/record_payment/", _payment_body),
                   ("sales", "finance"))],
             ("open", "partial"), "", ("sales", "finance")),
        Kind("rma", "Return", r"\bRMA[\s#-]*(\d+)\b", r"returns?|rmas?",
             lambda c: ReturnAuthorization.objects.filter(company=c), lambda o: o.rma_number,
             lambda o: [f"{o.serial.serial} · {o.customer.name} · {o.get_fault_display()}"],
             [Step(key, words, label, f"{verb} {{ref}}", statuses, _post(RMA + key + "/"), ("sales", "quality"))
              for key, words, label, verb, statuses in (
                  ("approve", r"\bapprove\b", "Approve", "approve", ("requested",)),
                  ("receive", r"\breceive[d]?\b", "Receive unit", "receive", ("approved",)),
                  ("inspect", r"\binspect(?:ed)?\b", "Mark inspected", "inspect", ("received",)),
                  ("replace", r"\breplace(?:ment)?\b", "Ship replacement", "replace", ("inspected",)),
                  ("reject", r"\breject\b", "Reject", "reject", ("requested", "approved", "inspected")))],
             ("requested", "approved", "received", "inspected"), "", ("sales", "quality", "store")),
        Kind("task", "Maintenance task", r"\b(?:maintenance task|maintenance|task)\s*#?(\d+)\b",
             r"maintenance tasks?",
             lambda c: MaintenanceTask.objects.filter(equipment__line__company=c), lambda o: f"task {o.pk}",
             lambda o: [f"{o.equipment.name}"],
             [Step("approve", r"\bapprove\b", "Approve",
                   f"approve {{ref}} on {timezone.localdate() + timedelta(days=1)}", ("requested", "completed"),
                   _post(TASK + "approve/", _task_body), qa),
              Step("reject", r"\breject\b", "Reject", "reject {ref}", ("requested",), _post(TASK + "reject/"), qa),
              Step("start", r"\bstart\b", "Start", "start {ref}", ("scheduled",), _post(TASK + "start/"),
                   ("production", "quality")),
              Step("complete", r"\bcomplete\b|\bfinish\b", "Complete", "complete {ref}", ("in-progress",),
                   _post(TASK + "complete/"), ("production", "quality"))],
             ("requested", "scheduled", "in-progress"), "", ("production", "quality")),
        Kind("leave", "Leave request", r"\bleave(?: request)?\s*#?(\d+)\b", r"leave requests?|pending leaves?",
             lambda c: LeaveRequest.objects.filter(employee__company=c), lambda o: f"leave {o.pk}",
             lambda o: [f"{o.employee} · {o.start_date} to {o.end_date}"],
             [Step("approve", r"\bapprove\b", "Approve", "approve {ref}", ("pending",),
                   _post(LEAVE + "approve/"), ("hr",)),
              Step("reject", r"\breject\b", "Reject", "reject {ref}", ("pending",),
                   _post(LEAVE + "reject/"), ("hr",))],
             ("pending",), "", ("hr",)),
    ]


# --- parsing ------------------------------------------------------------------

# Questions are for the read rules, never for actions.
QUESTION = re.compile(
    r"^\s*(?:is|are|was|were|has|have|had|did|does|do|what|why|when|where|who|how|which|show|view|list|status|"
    r"details?|open|don'?t|never)\b", re.I)
FILLER = re.compile(
    r"§|\b(?:show|view|open|see|status|details?|options?|actions?|next|steps?|what|can|i|do|with|of|for|the|me|"
    r"on|please|is|order|about)\b|[^\w]", re.I)


def find_reference(user, text):
    """(kind, record, rest-of-message) for the first reference in `text`.
    record is None when the reference names nothing in this company."""
    best = None
    for kind in kinds():
        m = re.search(kind.ref, text, re.I)
        if m and (best is None or m.start() < best[1].start()):
            best = (kind, m)
    if not best or not getattr(user, "company", None) or not allowed(user, *best[0].roles):
        return None
    kind, m = best
    token = next(g for g in m.groups() if g)
    queryset = kind.queryset(user.company)
    record = queryset.filter(**{f"{kind.code_field}__iexact": token}).first() if kind.code_field else None
    if record is None:
        digits = re.search(r"\d+$", token)
        # A code that matches nothing may still end in the record's number.
        if digits and not token.upper().startswith("PPO"):
            record = queryset.filter(pk=int(digits.group())).first()
    return kind, record, f"{text[:m.start()]} § {text[m.end():]}".strip()


def _button(label, command):
    return {"label": label, "action": "send_command", "data": {"command": command}}


def buttons(user, kind, record):
    """Next steps for a record, then the open records that follow from it."""
    ref = kind.name(record)
    # The step that moves the record forward comes first; stopping it comes last.
    steps = sorted(kind.steps, key=lambda s: s.key in ("cancel", "reject"))
    found = [_button(s.label, s.command.format(ref=ref)) for s in steps
             if record.status in s.statuses and allowed(user, *s.roles)]
    if kind.related:
        by_key = {k.key: k for k in kinds()}
        for key, other in kind.related(record):
            if allowed(user, *by_key[key].roles):
                name = by_key[key].name(other)
                found.append(_button(f"Open {name}", name))
    return found[:MAX_BUTTONS]


def card(user, kind, record):
    lines = "\n".join(f"• {line}" for line in kind.describe(record))
    status = record.get_status_display() if hasattr(record, "get_status_display") else record.status
    return f"**{kind.name(record)}** · {kind.title} · {status}\n{lines}"


def _with_options(user, kind, record, text):
    options = buttons(user, kind, record)
    if options:
        text += "\n\nChoose a next step below, or type it:\n" + "\n".join(
            f"• {o['data']['command']}" for o in options)
    return text, options


def command(user, text):
    """(summary, run) for an action on an existing record, else None. `run`
    returns (reply, buttons)."""
    if len(text) > 200 or "\n" in text.strip() or QUESTION.match(text):
        return None
    found = find_reference(user, text)
    if not found:
        return None
    kind, record, rest = found
    step = next((s for s in kind.steps if re.search(s.words, rest, re.I)), None)
    if not step:
        return None
    from .rules_actions import Problem
    if record is None:
        raise Problem(f"I found no {kind.title.lower()} with that number.")
    try:
        method, path, body = step.request(record, rest)
    except Missing as exc:
        raise Problem(str(exc))
    ref = kind.name(record)
    details = "".join(f"\n• {k.replace('_', ' ').title()}: {v}" for k, v in body.items()
                      if k not in ("item_id", "sales_order", "line"))
    summary = f"**{step.label}** on {card(user, kind, record)}{details}"

    def run():
        code, data = call_api(user, method, path, body)
        fresh = kind.queryset(user.company).get(pk=record.pk)
        if code >= 400:
            reply = f"⚠️ {ref}: {error_text(data)}"
        else:
            message = data.get("message") if isinstance(data, dict) else None
            if not message and isinstance(data, dict) and data.get("messages"):
                message = " ".join(map(str, data["messages"]))
            reply = f"✅ {step.label} done for {ref}." + (f"\n{message}" if message else "")
            if step.key == "mrp" and isinstance(data, dict):
                short = [r for r in data.get("consolidated", []) if r.get("shortage_quantity", 0) > 0]
                reply += ("\nShort:\n" + "\n".join(
                    f"• {r['item_name']}: {r['shortage_quantity']:g} {r.get('unit', '')}" for r in short)
                    if short else "\nAll materials are available.")
            reply += f"\n\n{card(user, kind, fresh)}"
        return _with_options(user, kind, fresh, reply)

    return summary, run


def record_card(user, text):
    """A message that only names a record ("SO-143", "options for DSP-2")."""
    found = find_reference(user, text)
    if not found or found[1] is None or FILLER.sub("", found[2]):
        return None
    kind, record, _ = found
    return _with_options(user, kind, record, card(user, kind, record))


def listing(user, text):
    """"show dispatches": open records, each as a button."""
    if not getattr(user, "company", None):
        return None
    for kind in kinds():
        if re.match(rf"^\s*(?:(?:show|list|view|open|pending|my|all|the|me)\s+)*(?:{kind.plural})\s*[?.!]*$",
                    text, re.I) and allowed(user, *kind.roles):
            rows = list(kind.queryset(user.company).filter(status__in=kind.open_statuses).order_by("-pk")[:MAX_BUTTONS])
            if not rows:
                return f"No open {kind.title.lower()}s.", []
            return ("\n\n".join(card(user, kind, r) for r in rows),
                    [_button(kind.name(r), kind.name(r)) for r in rows])
    return None


def options_for(user, text):
    """Buttons to add under an answer that a read rule produced."""
    found = find_reference(user, text)
    if found:
        return buttons(user, found[0], found[1]) if found[1] is not None else []
    listed = listing(user, text)
    return listed[1] if listed else []

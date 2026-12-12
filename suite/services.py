import re
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Count, Sum
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework.exceptions import PermissionDenied, ValidationError

from inventory.models import Item, Stock
from solinst.models import Instrument, Site
from solinst.services import accessible_sites, active_site, seasonal_forecast
from workforce.models import Department, Employee, LeaveRequest, SafetyIncident

from .models import Record
from .registry import HR, REGISTERS

COLUMNS = ("title", "site", "employee", "amount", "due")


def spec_for(kind, user, action="read"):
    spec = REGISTERS.get(kind)
    if not spec:
        raise ValidationError("Unknown register.")
    if not getattr(user, "company", None) or user.role not in spec[action]:
        raise PermissionDenied("You do not have access to this.")
    return spec


def visible(kind, user):
    spec = spec_for(kind, user)
    qs = Record.objects.filter(company=user.company, kind=kind).select_related("site", "employee")
    if spec["self_service"] and user.role not in HR:
        return qs.filter(owner=user)
    if user.role != "admin":
        return qs.filter(site__isnull=True) | qs.filter(site__in=accessible_sites(user))
    chosen = active_site(user)
    return qs.filter(site__isnull=True) | qs.filter(site=chosen) if chosen else qs


def _clean(field, raw, user):
    if raw in (None, ""):
        if field["required"]:
            raise ValidationError({field["name"]: "This field is required."})
        return None
    kind = field["type"]
    try:
        if kind == "number":
            value = Decimal(str(raw))
            if not value.is_finite() or value < 0 or value >= 10 ** 11:
                raise InvalidOperation
            return value
        if kind == "date":
            value = parse_date(str(raw))
            if not value:
                raise ValueError
            return value
        if kind == "site":
            return accessible_sites(user, scoped=False).get(pk=raw)
        if kind == "employee":
            return Employee.objects.get(pk=raw, company=user.company)
    except (InvalidOperation, ValueError, TypeError, Site.DoesNotExist, Employee.DoesNotExist):
        raise ValidationError({field["name"]: "Invalid value."})
    value = str(raw).strip()
    if kind == "select" and value not in field["choices"]:
        raise ValidationError({field["name"]: f"Choose one of: {', '.join(field['choices'])}."})
    return value[:200] if field["name"] == "title" else value[:4000]


@transaction.atomic
def create_record(kind, user, payload, status=None):
    spec = spec_for(kind, user, "write")
    values, extra = {}, {}
    for field in spec["fields"]:
        value = _clean(field, payload.get(field["name"]), user)
        if value is None:
            continue
        if field["name"] in COLUMNS:
            values[field["name"]] = value
        else:
            extra[field["name"]] = str(value)
    last = Record.objects.select_for_update().filter(company=user.company, kind=kind).order_by("-id").first()
    n = int(last.number.rsplit("-", 1)[1]) + 1 if last else 1
    return Record.objects.create(company=user.company, kind=kind, number=f"{spec['prefix']}-{n:04d}",
                                 status=status or next(iter(spec["flow"])), owner=user, data=extra, **values)


@transaction.atomic
def move_record(record, user, status):
    spec = spec_for(record.kind, user, "move")
    record = Record.objects.select_for_update().get(pk=record.pk)
    if status not in spec["flow"].get(record.status, []):
        raise ValidationError(f"Cannot move from {record.status} to {status}.")
    record.status = status
    if record.kind == "candidate" and status == "hired":
        record.employee = _hire(record, user)
    record.save()
    return record


def _hire(record, user):
    """A hired candidate becomes an employee with an onboarding checklist."""
    first, _, last = record.title.partition(" ")
    email = record.data.get("email", "")
    if not email or Employee.objects.filter(email=email).exists():
        email = f"new.starter{record.pk}@{user.company.slug}.example"
    department = None
    if record.site:
        department = Department.objects.filter(company=user.company, code=record.site.code).first()
    employee = Employee.objects.create(company=user.company, first_name=first[:100], last_name=last[:100] or "-",
                                       email=email, department=department,
                                       role=record.data.get("position", "")[:100])
    due = str(timezone.localdate() + timedelta(days=7))
    for task in ("Sign contract and policies", "Safety induction", "Set up system access"):
        create_record("onboarding", user, {"title": f"{task}: {employee.name}", "employee": employee.pk,
                                           "site": record.site_id, "due": due})
    return employee


# ---------------------------------------------------------------- HR overview

def hr_overview(user):
    company = user.company
    people = Employee.objects.filter(company=company).exclude(status__in=["resigned", "terminated"])
    chosen = active_site(user)
    if chosen:
        people = people.filter(department__code=chosen.code)
    openings = Record.objects.filter(company=company, kind="job_opening", status="open")
    return {
        "headcount": people.count(),
        "by_factory": list(people.values("department__name").annotate(count=Count("id")).order_by("department__name")),
        "open_positions": sum(int(Decimal(r.data.get("headcount") or 1)) for r in openings),
        "leave_pending": LeaveRequest.objects.filter(employee__company=company, status="pending").count(),
        "cases_open": Record.objects.filter(company=company, kind="hr_case").exclude(status="closed").count(),
        "incidents_open": SafetyIncident.objects.filter(department__company=company)
        .exclude(status__in=["resolved", "closed"]).count(),
    }


# ---------------------------------------------------------------- calculated views

def _on_hand(item_ids):
    rows = Stock.objects.filter(item_id__in=item_ids).values("item_id").annotate(q=Sum("quantity"))
    return {r["item_id"]: r["q"] or 0 for r in rows}


def supplier_risk(company):
    """Materials that are short, or long-lead and close to their reorder point."""
    items = list(Item.objects.filter(company=company, category__in=["raw_material", "packaging"]))
    stock = _on_hand([i.id for i in items])
    out = []
    for i in items:
        have, point, lead = stock.get(i.id, 0), float(i.reorder_point or 0), i.lead_time_days or 0
        if point and (have < point or (lead >= 30 and have < point * 1.5)):
            out.append({"item_id": i.id, "material": i.name, "on_hand": have, "reorder_point": point, "lead_time_days": lead,
                        "advice": f"Order now; {lead} days to arrive" if have < point else "Plan next order"})
    return sorted(out, key=lambda r: r["on_hand"] / r["reorder_point"])


def delivery_risk(company):
    """Open sales-order lines that finished stock cannot cover, oldest order first."""
    from sales.models import SalesOrderItem

    lines = list(SalesOrderItem.objects.filter(sales_order__customer__company=company)
                 .exclude(sales_order__status__in=["delivered", "cancelled", "shipped"])
                 .select_related("item", "sales_order__customer").order_by("sales_order_id"))
    stock = _on_hand([line.item_id for line in lines])
    out = []
    for line in lines:
        need = float(line.quantity) - float(line.shipped_quantity or 0)
        have = stock.get(line.item_id, 0)
        if need > have:
            out.append({"order": f"SO-{line.sales_order_id}", "customer": line.sales_order.customer.name,
                        "product": line.item.name, "needed": need, "available": have, "short": need - have})
        stock[line.item_id] = max(0, have - need)
    return out


def margins(company):
    items = Item.objects.filter(company=company, category="finished_good", selling_price__gt=0)
    rows = [{"product": i.name, "price": float(i.selling_price), "material_cost": float(i.purchase_cost or 0),
             "margin_pct": round(100 * (1 - float(i.purchase_cost or 0) / float(i.selling_price)), 1)} for i in items]
    return sorted(rows, key=lambda r: r["margin_pct"])


def cash_flow(company):
    from procurement.models import Bill
    from sales.models import Invoice

    def totals(model):
        qs = model.objects.filter(company=company).exclude(status__in=["paid", "cancelled", "void"])
        today = timezone.localdate()
        rows = [(float(x.total_amount - x.amount_paid), x.due_date) for x in qs]
        return {"open": round(sum(a for a, _ in rows), 2),
                "overdue": round(sum(a for a, d in rows if d and d < today), 2)}

    receivable, payable = totals(Invoice), totals(Bill)
    return {"receivable": receivable, "payable": payable, "net": round(receivable["open"] - payable["open"], 2)}


def transitions(company):
    """Will old stock sell out before (or long after) the replacement launches?"""
    out = []
    today = timezone.localdate()
    for r in Record.objects.filter(company=company, kind="transition").exclude(status="complete"):
        item = Item.objects.filter(company=company, sku=r.data.get("old_sku")).first()
        if not item or not r.due:
            continue
        months = seasonal_forecast(company, item, 12)["months"]
        if not months:
            continue
        until = max(0, (r.due.year - today.year) * 12 + r.due.month - today.month)
        demand = sum(m["units"] for m in months[:until])
        have = _on_hand([item.id]).get(item.id, 0)
        left = round(have - demand)
        out.append({"old_product": item.name, "replacement": r.title, "launch": r.due, "on_hand": have,
                    "demand_to_launch": demand, "left_at_launch": max(0, left),
                    "advice": (f"{left} units at risk of becoming obsolete: slow builds" if left > 0
                               else f"Short by {-left} units: keep building the old model")})
    return out


def failure_modes(company):
    batches = dict(Instrument.objects.filter(company=company).values_list("serial", "batch"))
    tally = {}
    for r in Record.objects.filter(company=company, kind="service_order").exclude(status="cancelled"):
        mode = r.data.get("failure_mode")
        if not mode:
            continue
        row = tally.setdefault(mode, {"failure_mode": mode, "count": 0, "batches": set()})
        row["count"] += 1
        if batches.get(r.data.get("serial")):
            row["batches"].add(batches[r.data["serial"]])
    rows = [{**v, "batches": ", ".join(sorted(v["batches"]))} for v in tally.values()]
    return sorted(rows, key=lambda v: -v["count"])


def fixed_assets(company, site=None):
    """Straight-line depreciation to today: cost, charge so far and net book value per asset."""
    today = timezone.localdate()
    out = []
    records = Record.objects.filter(company=company, kind="fixed_asset").select_related("site").order_by("number")
    for r in (records.filter(site=site) if site else records):
        try:
            start = date.fromisoformat(r.data.get("in_service_on", ""))
            life = max(float(r.data.get("life_years") or 0), 0.1)
        except ValueError:
            continue
        cost = float(r.amount or 0)
        years = max(0.0, (today - start).days / 365.25)
        charge = 0.0 if r.status == "disposed" else min(cost, cost * years / life)
        out.append({"number": r.number, "asset": r.title, "site": r.site.code if r.site else "-", "status": r.status,
                    "cost": round(cost, 2), "depreciated": round(charge, 2),
                    "net_book_value": 0.0 if r.status == "disposed" else round(cost - charge, 2),
                    "annual_charge": round(cost / life, 2)})
    return out


def quality_actions(company, site=None):
    """Open NCRs and CAPAs, with the ones past their date first."""
    today = timezone.localdate()
    rows = []
    records = Record.objects.filter(company=company, kind__in=["ncr", "capa"]).exclude(status="closed").select_related("site")
    for r in (records.filter(site=site) if site else records):
        rows.append({"number": r.number, "title": r.title, "site": r.site.code if r.site else "-", "status": r.status,
                     "severity": r.data.get("severity", ""), "due": r.due.isoformat() if r.due else "",
                     "overdue": bool(r.due and r.due < today)})
    return sorted(rows, key=lambda x: (not x["overdue"], x["due"] or "9999"))


def subscriptions(company):
    """Recurring device revenue by tier, and what renews in the next 60 days."""
    soon = timezone.localdate() + timedelta(days=60)
    tiers = {}
    for r in Record.objects.filter(company=company, kind="subscription").exclude(status="cancelled"):
        row = tiers.setdefault(r.data.get("tier") or "Standard", {"tier": r.data.get("tier") or "Standard",
                                                                   "plans": 0, "devices": 0, "revenue": 0.0, "renewing_60_days": 0})
        row["plans"] += 1
        row["devices"] += int(Decimal(r.data.get("devices") or 0))
        row["revenue"] += float(r.amount or 0)
        row["renewing_60_days"] += bool(r.due and r.due <= soon)
    return sorted(tiers.values(), key=lambda v: -v["revenue"])


def insights(user):
    from solinst import mrp, planning

    company, site = user.company, active_site(user)
    out = {"delivery_risk": delivery_risk(company), "supplier_risk": supplier_risk(company),
           "capacity": planning.capacity_check(company, site), "transitions": transitions(company),
           "failure_modes": failure_modes(company), "quality_actions": quality_actions(company, site)}
    if user.role in ("admin", "store", "production", "finance"):
        out["mrp"] = mrp.mrp(company)
        out["abc"] = mrp.abc_analysis(company, site)[:25]
    if user.role in ("admin", "finance", "production"):
        out["fixed_assets"] = fixed_assets(company, site)
    if user.role in ("admin", "finance", "sales"):
        out["subscriptions"] = subscriptions(company)
    if user.role in ("admin", "finance"):
        out["margins"] = margins(company)
        out["cash_flow"] = cash_flow(company)
        out["entities"] = planning.entity_margins(company)
        out["intercompany"] = planning.intercompany(company)
    return out


# ---------------------------------------------------------------- support answers

STOP = {"the", "a", "an", "is", "my", "and", "or", "to", "of", "how", "do", "i", "it", "on", "in", "for", "why",
        "what", "not", "can", "does", "with"}


def _words(text):
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in STOP and len(w) > 1}


def answer_question(company, question):
    """Keyword search over published knowledge-base notes; always names its source."""
    asked = _words(question)
    scored = []
    for r in Record.objects.filter(company=company, kind="article", status="published"):
        heading = _words(f"{r.title} {r.data.get('product', '')}")
        score = 2 * len(asked & heading) + len(asked & _words(r.data.get("body", "")))
        if score >= 2:
            scored.append((score, r))
    scored.sort(key=lambda x: -x[0])
    return [{"source": f"{r.number} {r.title}", "answer": r.data.get("body", "")} for _, r in scored[:2]]

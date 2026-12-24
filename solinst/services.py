"""Business logic for the multi-factory layer. Pure functions over the ORM so
views, the chat assistant and tests share one implementation."""
import math
import re
import statistics
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from inventory.models import Item, Stock, Warehouse
from inventory.services import decrease_stock, increase_stock

from .models import CalibrationCert, Instrument, Reading, SellThrough, Site, SiteAccess, StockTransfer


# ---------------------------------------------------------------- access

def active_site(user):
    """The factory an admin has picked in the selector, or None for all factories."""
    return getattr(user, "_active_site", None)


def accessible_sites(user, scoped=True):
    """Admins (and users with no restriction rows) see every site of the company.

    With scoped=True an admin's chosen factory narrows the list to that one. Pass scoped=False where the user
    must still be able to name any of their factories, such as the two ends of a stock transfer.
    """
    sites = Site.objects.filter(company=user.company, is_active=True)
    if user.role != "admin":
        ids = list(SiteAccess.objects.filter(user=user).values_list("site_id", flat=True))
        sites = sites.filter(id__in=ids) if ids else sites
    chosen = active_site(user) if scoped else None
    return sites.filter(pk=chosen.pk) if chosen else sites


# ---------------------------------------------------------------- sites

def site_stock(site):
    """{item_id: quantity} summed over the site's warehouses."""
    rows = Stock.objects.filter(warehouse__in=site.warehouses.all()).values("item_id").annotate(q=Sum("quantity"))
    return {r["item_id"]: r["q"] or 0 for r in rows}


def site_summary(site):
    stock = site_stock(site)
    items = Item.objects.filter(id__in=stock.keys())
    value = sum(stock[i.id] * float(i.purchase_cost or 0) for i in items)
    low = [i for i in items if i.reorder_point and stock[i.id] < float(i.reorder_point)]
    from production.models import ProductionOrder
    open_orders = ProductionOrder.objects.filter(line__in=site.lines.all()).exclude(
        status__in=["completed", "cancelled"]).count()
    return {
        "id": site.id, "code": site.code, "name": site.name, "entity": site.entity, "city": site.city,
        "country": site.country, "focus": site.focus, "skus": len(stock),
        "units_on_hand": round(sum(stock.values()), 2), "inventory_value": round(value, 2),
        "low_stock": len(low), "open_work_orders": open_orders,
        "instruments_built": site.instruments.count(),
        "transfers_in_flight": StockTransfer.objects.filter(
            Q(from_site=site) | Q(to_site=site), status="in_transit").count(),
    }


def company_overview(user):
    sites = list(accessible_sites(user))
    rows = [site_summary(s) for s in sites]
    return {
        "sites": rows,
        "totals": {
            "sites": len(rows),
            "inventory_value": round(sum(r["inventory_value"] for r in rows), 2),
            "low_stock": sum(r["low_stock"] for r in rows),
            "open_work_orders": sum(r["open_work_orders"] for r in rows),
            "transfers_in_flight": StockTransfer.objects.filter(
                company=user.company, status="in_transit").count(),
        },
    }


def item_by_site(user, item):
    """Where one item sits across the user's factories."""
    out = []
    for site in accessible_sites(user):
        qty = site_stock(site).get(item.id, 0)
        out.append({"site": site.code, "name": site.name, "quantity": qty})
    return out


# ---------------------------------------------------------------- managing factories (admin)

SITE_FIELDS = {"code": 12, "name": 100, "entity": 80, "city": 80, "country": 60, "focus": 160}


def _site_values(company, data, site=None):
    """Validate the editable factory fields; a new factory needs all but `focus`."""
    values = {}
    for field, limit in SITE_FIELDS.items():
        if field not in data:
            if site is None and field != "focus":
                raise ValidationError({field: "This field is required."})
            continue
        value = str(data[field] or "").strip()
        if not value and field != "focus":
            raise ValidationError({field: "This field is required."})
        if len(value) > limit:
            raise ValidationError({field: f"Use at most {limit} characters."})
        values[field] = value
    if "code" in values:
        values["code"] = values["code"].upper()
        if not re.fullmatch(r"[A-Z0-9-]+", values["code"]):
            raise ValidationError({"code": "Use letters, numbers and hyphens only."})
    # The HR department of a factory shares its code and name, so both must stay unique.
    from workforce.models import Department

    others = Site.objects.filter(company=company)
    departments = Department.objects.filter(company=company)
    if site:
        others, departments = others.exclude(pk=site.pk), departments.exclude(code=site.code)
    for field in ("code", "name"):
        if field in values and (others.filter(**{f"{field}__iexact": values[field]}).exists()
                                or departments.filter(**{f"{field}__iexact": values[field]}).exists()):
            raise ValidationError({field: f"Another factory or department already uses this {field}."})
    return values


@transaction.atomic
def create_site(company, data):
    """A new factory gets its own warehouses, a production line and an HR department."""
    from production.models import ProductionLine
    from workforce.models import Department

    site = Site.objects.create(company=company, **_site_values(company, data))
    for suffix, kind in (("Components", "raw_material"), ("Finished Goods", "finished_goods")):
        site.warehouses.add(Warehouse.objects.create(
            company=company, name=f"{site.code} {suffix}", location=site.city, warehouse_type=kind))
    site.lines.add(ProductionLine.objects.create(company=company, name=f"{site.code} Line 1", capacity=100))
    Department.objects.create(company=company, name=site.name, code=site.code)
    return site


@transaction.atomic
def update_site(site, data):
    """Edit a factory and carry a new code, name or city to what is labelled with it."""
    from workforce.models import Department

    old_code = site.code
    for field, value in _site_values(site.company, data, site).items():
        setattr(site, field, value)
    site.save()
    Department.objects.filter(company=site.company, code=old_code).update(code=site.code, name=site.name)
    for related in (site.warehouses.all(), site.lines.all()):
        for obj in related:
            if obj.name.startswith(f"{old_code} "):
                obj.name = site.code + obj.name[len(old_code):]
            if hasattr(obj, "location"):
                obj.location = site.city
            obj.save()
    return site


def set_site_active(site, active):
    """Closing hides a factory but keeps its stock and history; it can be reopened."""
    if not active:
        if StockTransfer.objects.filter(Q(from_site=site) | Q(to_site=site),
                                        status__in=["requested", "in_transit"]).exists():
            raise ValidationError("Finish or cancel this factory's open transfers first.")
        if not Site.objects.filter(company=site.company, is_active=True).exclude(pk=site.pk).exists():
            raise ValidationError("At least one factory must stay open.")
    site.is_active = active
    site.save(update_fields=["is_active"])
    return site


# ---------------------------------------------------------------- transfers

def _warehouse(site, item, qty=None):
    """The site warehouse to draw from (needs stock) or deliver to (first)."""
    whs = list(site.warehouses.order_by("id"))
    if not whs:
        raise ValidationError(f"{site.code} has no warehouse.")
    if qty is None:
        return whs[0]
    for wh in whs:
        have = Stock.objects.filter(item=item, warehouse=wh).values_list("quantity", flat=True).first() or 0
        if have >= qty:
            return wh
    raise ValidationError(f"{site.code} does not hold {qty:g} x {item.name} in a single warehouse.")


def request_transfer(user, item, quantity, from_site, to_site, note=""):
    if from_site.id == to_site.id:
        raise ValidationError("Pick two different factories.")
    if from_site.company_id != user.company_id or to_site.company_id != user.company_id:
        raise ValidationError("Unknown factory.")
    if quantity <= 0:
        raise ValidationError("Quantity must be positive.")
    src = _warehouse(from_site, item, quantity)
    dst = _warehouse(to_site, item)
    n = StockTransfer.objects.filter(company=user.company).count() + 1
    return StockTransfer.objects.create(
        company=user.company, number=f"TR-{n:04d}", item=item, quantity=quantity, from_site=from_site,
        to_site=to_site, from_warehouse=src, to_warehouse=dst, note=note, created_by=user)


@transaction.atomic
def advance_transfer(user, transfer, action):
    """requested -> in_transit (stock leaves the source) -> received (arrives)."""
    transfer = StockTransfer.objects.select_for_update().get(pk=transfer.pk)
    ref = f"Transfer {transfer.number}"
    if action == "send" and transfer.status == "requested":
        decrease_stock(transfer.item, transfer.from_warehouse, transfer.quantity, user=user, reference=ref)
        transfer.status, transfer.shipped_at = "in_transit", timezone.now()
        if transfer.from_site.entity != transfer.to_site.entity:  # intercompany sale at cost plus markup
            from .planning import INTERCOMPANY_MARKUP

            transfer.transfer_price = ((transfer.item.purchase_cost or 0) * (1 + INTERCOMPANY_MARKUP)).quantize(Decimal("0.01"))
    elif action == "receive" and transfer.status == "in_transit":
        increase_stock(transfer.item, transfer.to_warehouse, transfer.quantity, user=user, reference=ref)
        transfer.status, transfer.received_at = "received", timezone.now()
    elif action == "cancel" and transfer.status == "requested":
        transfer.status = "cancelled"
    else:
        raise ValidationError(f"Cannot {action} a transfer that is {transfer.status}.")
    transfer.save()
    return transfer


# ---------------------------------------------------------------- calibration and traceability

def calibration_status(instrument, today=None):
    today = today or timezone.localdate()
    cert = instrument.certs.first()
    if not cert:
        return "uncalibrated", None
    if cert.result == "fail":
        return "failed", cert
    if cert.due_on < today:
        return "overdue", cert
    if cert.due_on <= today + timedelta(days=30):
        return "due_soon", cert
    return "valid", cert


def calibration_due(company, within_days=30, site=None):
    today = timezone.localdate()
    rows = []
    instruments = Instrument.objects.filter(company=company).exclude(status="retired").select_related("item", "site")
    if site:
        instruments = instruments.filter(site=site)
    for ins in instruments:
        state, cert = calibration_status(ins, today)
        if state in ("overdue", "due_soon", "uncalibrated", "failed"):
            rows.append({"serial": ins.serial, "item": ins.item.name, "site": ins.site.code, "customer": ins.customer,
                         "state": state, "due_on": cert.due_on if cert else None,
                         "days": (cert.due_on - today).days if cert else None})
    return sorted(rows, key=lambda r: (r["days"] is None, r["days"] if r["days"] is not None else 0))


def trace_instrument(instrument):
    """Build record + calibration + sibling units from the same component batch (recall scope)."""
    state, cert = calibration_status(instrument)
    siblings = []
    if instrument.batch:
        siblings = list(Instrument.objects.filter(company=instrument.company, batch=instrument.batch)
                        .exclude(pk=instrument.pk).values("serial", "status", "customer"))
    return {
        "serial": instrument.serial, "item": instrument.item.name, "status": instrument.status,
        "built_at": {"code": instrument.site.code, "name": instrument.site.name}, "built_on": instrument.built_on,
        "firmware": instrument.firmware, "batch": instrument.batch, "customer": instrument.customer,
        "location": instrument.location, "calibration_state": state,
        "certificates": [{"id": c.pk, "cert_number": c.cert_number, "calibrated_on": c.calibrated_on, "due_on": c.due_on,
                          "result": c.result, "technician": c.technician} for c in instrument.certs.all()],
        "same_batch_units": siblings,
    }


# ---------------------------------------------------------------- field analytics (Solinst Cloud style)

def detect_anomalies(instrument, window=24, z_limit=3.0):
    """Flag readings far from their trailing window, and flat-lined (stuck) sensors."""
    data = list(instrument.readings.order_by("taken_at"))
    flagged = []
    for i in range(window, len(data)):
        past = [r.level_m for r in data[i - window:i]]
        sd = statistics.pstdev(past)
        if sd < 1e-6:
            continue
        z = (data[i].level_m - statistics.fmean(past)) / sd
        if abs(z) >= z_limit:
            flagged.append({"taken_at": data[i].taken_at, "level_m": data[i].level_m, "z": round(z, 1),
                            "kind": "spike" if z > 0 else "drop"})
    faults = []
    if len(data) >= 12 and statistics.pstdev([r.level_m for r in data[-12:]]) < 1e-6:
        faults.append("Level has not changed for 12 readings: possible stuck or blocked sensor.")
    if any(not (-40 <= r.temperature_c <= 80) for r in data):
        faults.append("Temperature outside the sensor range: possible sensor fault.")
    return {"readings": len(data), "anomalies": flagged[-20:], "possible_faults": faults}


def predict_levels(instrument, hours_ahead=72, step_hours=24):
    """Least-squares trend on the recorded levels, projected forward."""
    data = list(instrument.readings.order_by("taken_at"))
    if len(data) < 6:
        return {"trend_m_per_day": None, "forecast": []}
    t0 = data[0].taken_at
    xs = [(r.taken_at - t0).total_seconds() / 86400 for r in data]
    ys = [r.level_m for r in data]
    mx, my = statistics.fmean(xs), statistics.fmean(ys)
    den = sum((x - mx) ** 2 for x in xs) or 1.0
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / den
    last = xs[-1]
    out = []
    for h in range(step_hours, hours_ahead + 1, step_hours):
        x = last + h / 24
        out.append({"at": t0 + timedelta(days=x), "level_m": round(my + slope * (x - mx), 3)})
    return {"trend_m_per_day": round(slope, 4), "forecast": out}


def monitoring_report(instrument):
    d, p = detect_anomalies(instrument), predict_levels(instrument)
    data = list(instrument.readings.order_by("taken_at"))
    if not data:
        return {"serial": instrument.serial, "summary": "No readings uploaded yet."}
    lv = [r.level_m for r in data]
    trend = p["trend_m_per_day"]
    word = "rising" if trend and trend > 0.005 else "falling" if trend and trend < -0.005 else "stable"
    return {
        "serial": instrument.serial, "location": instrument.location, "readings": len(data),
        "from": data[0].taken_at, "to": data[-1].taken_at,
        "level_min_m": round(min(lv), 3), "level_max_m": round(max(lv), 3), "level_mean_m": round(statistics.fmean(lv), 3),
        "trend": word, "trend_m_per_day": trend, "anomalies": len(d["anomalies"]), "possible_faults": d["possible_faults"],
        "summary": (f"{instrument.serial} at {instrument.location or 'unnamed station'}: level {word} "
                    f"({trend:+.3f} m/day), {len(d['anomalies'])} anomalous reading(s)."
                    if trend is not None else f"{instrument.serial}: not enough readings for a trend."),
    }


# ---------------------------------------------------------------- demand forecasting

def seasonal_forecast(company, item, months=3):
    """Next `months` of units from last-12-month level x month-of-year seasonality."""
    rows = SellThrough.objects.filter(company=company, item=item)
    by_month = defaultdict(list)
    series = defaultdict(int)
    for r in rows:
        series[(r.month.year, r.month.month)] += r.units
    for (y, m), u in series.items():
        by_month[m].append(u)
    if len(series) < 12:
        return {"item": item.name, "months": [], "note": "Needs 12+ months of sell-through."}
    overall = statistics.fmean(series.values())
    if overall <= 0:
        return {"item": item.name, "months": [], "note": "No recorded demand."}
    index = {m: statistics.fmean(v) / overall for m, v in by_month.items()}
    keys = sorted(series)
    base = statistics.fmean(series[k] for k in keys[-12:])
    y, m = keys[-1]
    out = []
    for _ in range(months):
        m += 1
        if m > 12:
            y, m = y + 1, 1
        out.append({"month": date(y, m, 1), "units": round(base * index.get(m, 1.0)), "seasonal_index": round(index.get(m, 1.0), 2)})
    return {"item": item.name, "months": out, "baseline_per_month": round(base)}


def replenishment_advice(user, months=3):
    """Compare forecast demand with company-wide stock and supplier lead time."""
    advice = []
    item_ids = SellThrough.objects.filter(company=user.company).values_list("item_id", flat=True).distinct()
    for item in Item.objects.filter(id__in=item_ids):
        f = seasonal_forecast(user.company, item, months)
        if not f["months"]:
            continue
        need = sum(m["units"] for m in f["months"])
        have = Stock.objects.filter(item=item).aggregate(q=Sum("quantity"))["q"] or 0
        short = need - have
        advice.append({"item": item.name, "sku": item.sku, "forecast_units": need, "on_hand": have,
                       "shortfall": max(0, round(short)), "lead_time_days": item.lead_time_days,
                       "action": f"Build or buy {round(short)} units" if short > 0 else "Covered"})
    return sorted(advice, key=lambda a: -a["shortfall"])


def distributor_performance(company):
    rows = SellThrough.objects.filter(company=company).values("distributor", "region").annotate(units=Sum("units"))
    cutoff = timezone.localdate().replace(day=1) - timedelta(days=90)
    recent = {(r["distributor"]): r["units"] for r in SellThrough.objects.filter(
        company=company, month__gte=cutoff).values("distributor").annotate(units=Sum("units"))}
    return sorted(({"distributor": r["distributor"], "region": r["region"], "units": r["units"],
                    "last_90_days": recent.get(r["distributor"], 0)} for r in rows), key=lambda r: -r["units"])


# ---------------------------------------------------------------- configure-to-order quoting

SONDES = {
    "Manta+ 20": {"ports": 4, "base": 2950},
    "Manta+ 30": {"ports": 6, "base": 4350},
    "Manta+ 35": {"ports": 8, "base": 5900},
}
SENSORS = {
    "Temperature/Conductivity": 480, "pH": 395, "ORP": 360, "Dissolved Oxygen (optical)": 1180,
    "Turbidity": 1020, "Chlorophyll a": 2300, "Ammonium": 740, "Chloride": 720, "Nitrate": 760,
    "Depth (vented)": 640, "Fluorometer": 2460,
}
# Ion-selective electrodes that interfere with each other when co-located.
CONFLICTS = [("Ammonium", "Chloride"), ("Nitrate", "Chloride")]
CABLE_PER_M = 7.5
MAX_CABLE_M = 150
CABLE_CHOICES = (30, 50, 100, 150)
CLOUD_PRICE = 360
LEVELSENDER_PRICE = 1850


def configure_quote(sonde, sensors, cable_m, qty=1, telemetry=False, cloud=False):
    problems = []
    spec = SONDES.get(sonde)
    if not spec:
        raise ValidationError(f"Unknown sonde '{sonde}'.")
    unknown = [s for s in sensors if s not in SENSORS]
    if unknown:
        raise ValidationError(f"Unknown sensor(s): {', '.join(unknown)}.")
    if len(set(sensors)) != len(sensors):
        problems.append("A sensor was listed twice.")
    if len(sensors) > spec["ports"]:
        problems.append(f"{sonde} has {spec['ports']} sensor ports; {len(sensors)} requested.")
    for a, b in CONFLICTS:
        if a in sensors and b in sensors:
            problems.append(f"{a} and {b} electrodes interfere with each other; use a separate sonde.")
    max_cable = MAX_CABLE_M if sonde != "Manta+ 20" and "Depth (vented)" not in sensors else 100
    if not 1 <= cable_m <= max_cable:
        problems.append(f"Choose a cable from 1 to {max_cable} m for this configuration.")
    if cloud and not telemetry:
        problems.append("Add LevelSender 5 to include a Cloud and SIM plan.")
    lines = [{"description": sonde, "amount": spec["base"]}]
    lines += [{"description": f"{s} sensor", "amount": SENSORS[s]} for s in sensors]
    lines.append({"description": f"Cable {cable_m:g} m", "amount": round(cable_m * CABLE_PER_M, 2)})
    if telemetry:
        lines.append({"description": "LevelSender 5", "amount": LEVELSENDER_PRICE})
    hardware = round(sum(l["amount"] for l in lines), 2)
    if cloud:
        lines.append({"description": "Cloud and SIM plan (one year)", "amount": CLOUD_PRICE})
    unit = round(sum(l["amount"] for l in lines), 2)
    base_weight = {"Manta+ 20": 1.5, "Manta+ 30": 2.2, "Manta+ 35": 2.8}[sonde]
    weight = base_weight + .12 * len(sensors) + .055 * cable_m + (.45 if telemetry else 0)
    return {"valid": not problems, "problems": problems, "lines": lines, "unit_price": unit,
            "quantity": qty, "total": round(unit * qty, 2), "currency": "USD",
            "hardware_unit_price": hardware, "subscription_unit_price": CLOUD_PRICE if cloud else 0,
            "weight_kg": round(weight * qty, 2),
            "lead_time_days": 10 + (5 if "Fluorometer" in sensors else 0) + (3 if cable_m > 100 else 0)}


# ---------------------------------------------------------------- RFQ text -> draft quotation

def parse_rfq(company, text):
    """Match 'NN x <product>' lines of an RFQ against the item catalogue."""
    items = list(Item.objects.filter(company=company, category="finished_good"))
    lines, unmatched = [], []
    for raw in re.split(r"[\n;]+", text):
        raw = raw.strip(" -*•\t")
        if not raw:
            continue
        m = re.match(r"^(\d+)\s*(?:x|×|pcs|units)?\s+(.+)$", raw, re.I) or re.match(r"^(.+?)\s*(?:x|×)\s*(\d+)$", raw, re.I)
        if not m:
            unmatched.append(raw)
            continue
        a, b = m.group(1), m.group(2)
        qty, name = (int(a), b) if a.isdigit() else (int(b), a)
        words = {w for w in re.findall(r"[a-z0-9+]+", name.lower()) if len(w) > 1}
        best, score = None, 0
        for it in items:
            iw = set(re.findall(r"[a-z0-9+]+", it.name.lower()))
            s = len(words & iw) / (len(words) or 1)
            if s > score:
                best, score = it, s
        if best and score >= 0.6:
            price = float(best.selling_price or 0)
            lines.append({"item": best.name, "sku": best.sku, "quantity": qty, "unit_price": price,
                          "amount": round(price * qty, 2), "match": round(score, 2), "requested_as": name.strip()})
        else:
            unmatched.append(raw)
    return {"lines": lines, "unmatched": unmatched, "total": round(sum(l["amount"] for l in lines), 2),
            "status": "draft: needs approval before it becomes a sales order"}


# ---------------------------------------------------------------- executive copilot

def executive_summary(user):
    over = company_overview(user)
    cal = calibration_due(user.company, site=active_site(user))
    advice = [a for a in replenishment_advice(user) if a["shortfall"] > 0][:5]
    worst = sorted(over["sites"], key=lambda s: -s["low_stock"])[:1]
    headlines = [f"{over['totals']['sites']} factories, inventory value {over['totals']['inventory_value']:,.0f}.",
                 f"{over['totals']['open_work_orders']} open work orders, {over['totals']['transfers_in_flight']} transfers in transit."]
    if worst and worst[0]["low_stock"]:
        headlines.append(f"{worst[0]['code']} has the most items below reorder point ({worst[0]['low_stock']}).")
    overdue = [c for c in cal if c["state"] == "overdue"]
    if overdue:
        headlines.append(f"{len(overdue)} instrument(s) are past their calibration due date.")
    if advice:
        headlines.append(f"Seasonal demand puts {advice[0]['item']} short by {advice[0]['shortfall']} units over the next 3 months.")
    return {"headlines": headlines, "overview": over["totals"], "calibration": cal[:10], "replenishment": advice}

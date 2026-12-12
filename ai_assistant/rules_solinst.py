"""Chat answers about factories, calibration, forecasts and planning (no LLM).

Each handler answers only when the company actually has that data, and returns
None otherwise so the normal rules (or the model) still get the message.
"""
from solinst.services import active_site

from .rules_common import allowed, denied, find_one

MANAGERS = ("sales", "store", "production", "quality", "finance")


def _list(title, lines, limit=12):
    more = f"\n…and {len(lines) - limit} more (see the page)." if len(lines) > limit else ""
    return f"**{title}** ({len(lines)})\n" + "\n".join(f"• {l}" for l in lines[:limit]) + more


def calibration(user, text, m):
    from solinst import services
    from solinst.models import Instrument

    if not Instrument.objects.filter(company=user.company).exists():
        return None
    rows = services.calibration_due(user.company, site=services.active_site(user))
    if not rows:
        return "Every instrument's calibration is valid."
    return _list("Calibration attention", [
        f"{r['serial']} · {r['item']} · {r['site']} · {r['state'].replace('_', ' ')}"
        + (f" · due {r['due_on']}" if r["due_on"] else "") for r in rows])


def factories(user, text, m):
    from solinst import services
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    data = services.company_overview(user)
    if not data["sites"]:
        return "You do not have access to any factory."
    t = data["totals"]
    lines = [f"{s['code']} {s['name']} · value {s['inventory_value']:,.0f} · {s['low_stock']} low stock · "
             f"{s['open_work_orders']} open work orders" for s in data["sites"]]
    return (_list("Factories", lines) + f"\nTotal inventory value {t['inventory_value']:,.0f}; "
            f"{t['transfers_in_flight']} transfer(s) in transit.")


def stock_by_factory(user, text, m):
    from inventory.models import Item
    from solinst import services
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    item, problem = find_one(Item.objects.filter(company=user.company), m.group("name"))
    if not item:
        return None
    rows = [r for r in services.item_by_site(user, item) if r["quantity"]]
    return (_list(f"{item.name} by factory", [f"{r['site']}: {r['quantity']:g}" for r in rows])
            if rows else f"No factory holds {item.name} right now.")


def replenishment(user, text, m):
    from solinst import services
    from solinst.models import SellThrough

    if not SellThrough.objects.filter(company=user.company).exists():
        return None
    rows = [r for r in services.replenishment_advice(user) if r["shortfall"]]
    if not rows:
        return "Seasonal demand for the next 3 months is covered by stock."
    return _list("Short against the next 3 months of demand", [
        f"{r['item']}: need {r['forecast_units']}, have {r['on_hand']:g}, short {r['shortfall']}" for r in rows])


def supplier_risk(user, text, m):
    from suite import services as suite

    rows = suite.supplier_risk(user.company)
    if not suite.Record.objects.filter(company=user.company).exists() and not rows:
        return None
    if not rows:
        return "No material is at risk."
    return _list("Materials at risk", [f"{r['material']}: {r['on_hand']:g} on hand, reorder point "
                                       f"{r['reorder_point']:g}, lead time {r['lead_time_days']} days" for r in rows])


def late_orders(user, text, m):
    from solinst.models import Site
    from suite import services as suite

    if not Site.objects.filter(company=user.company).exists():
        return None
    rows = suite.delivery_risk(user.company)
    if not rows:
        return "Every open order is covered by stock."
    return _list("Orders stock cannot cover", [f"{r['order']} · {r['customer']} · {r['product']}: short {r['short']:g}"
                                               for r in rows])


def capacity(user, text, m):
    from solinst import planning
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    rows = planning.capacity_check(user.company, active_site(user))
    if not rows:
        return "No production line has queued work."
    return _list("Line load", [f"{r['line']}: {r['queued_units']:g} units queued, {r['backlog_days']} days"
                               + (f", late: {r['late_orders']}" if r["late_orders"] else "") for r in rows])


def transitions(user, text, m):
    from suite import services as suite

    rows = suite.transitions(user.company)
    return _list("Product transitions", [f"{r['old_product']} → {r['replacement']}: {r['advice']}" for r in rows]) if rows else None


def executive(user, text, m):
    from solinst.models import Site
    from solinst import services

    if not Site.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "finance"):
        return denied("see the executive summary")
    return _list("What needs attention", services.executive_summary(user)["headlines"])


def entity_margins(user, text, m):
    from solinst import planning
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "finance"):
        return denied("see margins")
    rows = planning.entity_margins(user.company)
    return _list("Material margin by entity", [
        f"{r['entity']}: sales {r['revenue']:,.0f}, margin {r['margin_pct'] if r['margin_pct'] is not None else '-'}%"
        for r in rows])


def intercompany(user, text, m):
    from solinst import planning
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "finance"):
        return denied("see intercompany sales")
    rows = planning.intercompany(user.company)
    return _list("Intercompany sales", [f"{r['seller']} → {r['buyer']}: {r['units']:g} units, {r['value']:,.0f}"
                                        for r in rows]) if rows else "No intercompany transfers yet."


def headcount(user, text, m):
    from suite import services as suite
    from workforce.models import Employee

    if not Employee.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "hr"):
        return denied("see headcount")
    data = suite.hr_overview(user)
    return _list(f"Headcount: {data['headcount']}", [f"{r['department__name'] or 'No department'}: {r['count']}"
                                                      for r in data["by_factory"]])


def support(user, text, m):
    from suite import services as suite

    answers = suite.answer_question(user.company, text)
    return "\n\n".join(f"{a['answer']}\n_Source: {a['source']}_" for a in answers) or None


def mrp_plan(user, text, m):
    from solinst import mrp
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "store", "production", "finance"):
        return denied("see the MRP plan")
    rows = mrp.mrp(user.company)
    if not rows:
        return "Nothing to buy or make: stock and open purchase orders cover every order."
    return _list("MRP: what to buy or make", [f"{r['action']} {r['item']}: {r['net']:g} (on hand {r['on_hand']:g}, "
                                             f"on order {r['on_order']:g}, lead {r['lead_time_days']} d)" for r in rows])


def promise(user, text, m):
    from inventory.models import Item
    from solinst import mrp
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    item, problem = find_one(Item.objects.filter(company=user.company, category="finished_good"), m.group("name"))
    if not item:
        return None
    r = mrp.atp(user, item, float(m.group("qty")))
    where = ", ".join(f"{x['site']} {x['available']:g}" for x in r["by_site"] if x["available"])
    return f"**{r['verdict']}** for {r['requested']:g} x {item.name}. On hand {r['on_hand']:g}" + (f" ({where})" if where else "") + "."


def abc(user, text, m):
    from solinst import mrp
    from solinst.models import Site

    if not Site.objects.filter(company=user.company).exists():
        return None
    if not allowed(user, "store", "finance"):
        return denied("see the ABC analysis")
    rows = [r for r in mrp.abc_analysis(user.company, active_site(user)) if r["class"] == "A"]
    return _list("Class A items (about 80% of stock value)", [f"{r['item']}: {r['value']:,.0f} ({r['share_pct']}%)" for r in rows]) if rows else None


def assets(user, text, m):
    from suite import services as suite

    if not allowed(user, "finance", "production"):
        return denied("see fixed assets")
    rows = suite.fixed_assets(user.company, active_site(user))
    return _list("Fixed assets", [f"{r['asset']} ({r['site']}): net book value {r['net_book_value']:,.0f} of {r['cost']:,.0f}"
                                  for r in rows]) if rows else None


def quality_actions(user, text, m):
    from suite import services as suite

    rows = suite.quality_actions(user.company, active_site(user))
    if not rows:
        return None
    return _list("Open quality actions", [f"{r['number']} {r['title']} ({r['site']})" + (" - OVERDUE" if r["overdue"] else "")
                                           for r in rows])


RULES = [
    (r"\bmrp\b|\bmaterial requirements?\b|\bwhat (?:should|do) we (?:need to )?(?:buy|order)\b", mrp_plan),
    (r"\bcan we (?:promise|deliver|ship|supply)\s+(?P<qty>\d+(?:\.\d+)?)\s*(?:x|units? of)?\s*(?P<name>[\w+\-. ]{3,60})", promise),
    (r"\babc (?:analysis|class\w*)\b|\bclass a items\b", abc),
    (r"\bfixed assets?\b|\bdepreciation\b|\bnet book value\b", assets),
    (r"\bncrs?\b|\bcapas?\b|\bnon-?conformances?\b|\bcorrective actions?\b", quality_actions),
    (r"\bcalibrations?\b.*\b(?:due|overdue|expired|expiring|attention)\b|\b(?:overdue|due)\b.*\bcalibrat|\bcalibrations? (?:status|list)\b", calibration),
    (r"\b(?:factories|factory (?:overview|status|summary|list))\b|\b(?:our|all|the) (?:plants|sites)\b", factories),
    (r"(?P<name>[\w+\-. ]{3,60}?)\s+(?:by|across|per|in each)\s+(?:factory|factories|site|sites|plant|plants)\b", stock_by_factory),
    (r"\b(?:replenish\w*|seasonal (?:forecast|demand)|demand forecast)\b", replenishment),
    (r"\bsupplier (?:risk|lead[- ]?time)s?\b|\blead[- ]?time risks?\b|\bmaterials? (?:at risk|running short)\b|\bat[- ]risk materials?\b", supplier_risk),
    (r"\b(?:late|delayed|at[- ]risk) (?:sales )?orders?\b|\bwhich orders (?:are|will be) late\b", late_orders),
    (r"\b(?:line|production) (?:capacity|load|backlog)\b|\bcapacity (?:check|of (?:the )?lines?)\b|\boverloaded lines?\b", capacity),
    (r"\bproduct transitions?\b|\brun[- ]?out\b", transitions),
    (r"\bexecutive summary\b|\bwhat needs (?:my )?attention\b|\bmanagement summary\b", executive),
    (r"\bintercompany\b", intercompany),
    (r"\bmargins?\b.*\b(?:by|per) (?:entity|entities|company|brand)\b|\bentity margins?\b", entity_margins),
    (r"\bheadcount\b|\bhow many (?:employees|people|staff)\b", headcount),
    (r"\b(?:troubleshoot\w*|drifts?|drifting|unstable|won'?t (?:wake|connect|turn on)|short battery|battery life)\b", support),
]

"""A printable monitoring report for one logger, with the source readings it was built from."""
from django.utils import timezone
from django.utils.html import escape

from . import services


def instrument_report_html(instrument):
    trace = services.trace_instrument(instrument)
    summary = services.monitoring_report(instrument)
    anomalies = services.detect_anomalies(instrument)
    forecast = services.predict_levels(instrument)["forecast"]
    readings = list(instrument.readings.order_by("-taken_at")[:60])

    def row(*cells):
        return "<tr>" + "".join(f"<td>{escape(str(c))}</td>" for c in cells) + "</tr>"

    findings = [f"{a['kind'].title()} of {a['level_m']} m at {a['taken_at']:%Y-%m-%d %H:%M} (z = {a['z']})"
                for a in anomalies["anomalies"]] + anomalies["possible_faults"]
    stats = "".join(row(k, v) for k, v in (
        ("Readings", summary.get("readings", 0)), ("Period", f"{summary.get('from', '')} to {summary.get('to', '')}"),
        ("Level min / mean / max (m)", f"{summary.get('level_min_m')} / {summary.get('level_mean_m')} / {summary.get('level_max_m')}"),
        ("Trend", f"{summary.get('trend')} ({summary.get('trend_m_per_day')} m/day)")) if summary.get("readings"))
    certificate = trace["certificates"][0] if trace["certificates"] else None
    return f"""<!doctype html><html><head><meta charset="utf-8"><title>Monitoring report {escape(instrument.serial)}</title>
<style>body{{font:14px/1.5 system-ui,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem;color:#111}}
h1{{font-size:20px}}h2{{font-size:15px;margin-top:1.5rem;border-bottom:1px solid #ccc}}table{{border-collapse:collapse;width:100%}}
td,th{{border:1px solid #ddd;padding:4px 8px;text-align:left}}.small{{color:#555;font-size:12px}}
@media print{{button{{display:none}}}}</style></head><body>
<button onclick="window.print()">Print</button>
<h1>Environmental monitoring report: {escape(instrument.serial)}</h1>
<p class="small">{escape(instrument.item.name)} · station {escape(instrument.location or 'not set')} ·
customer {escape(instrument.customer or 'not set')} · prepared {timezone.localtime():%Y-%m-%d %H:%M}</p>
<h2>Summary</h2><p>{escape(summary['summary'])}</p><table>{stats}</table>
<h2>Instrument record</h2><table>{row('Built at', f"{trace['built_at']['code']} {trace['built_at']['name']}")}
{row('Built on', trace['built_on'])}{row('Firmware', trace['firmware'] or 'n/a')}
{row('Calibration', f"{trace['calibration_state']}" + (f" (certificate {certificate['cert_number']}, due {certificate['due_on']})" if certificate else ''))}</table>
<h2>Findings for expert review</h2>{"<ul>" + "".join(f"<li>{escape(f)}</li>" for f in findings) + "</ul>" if findings else "<p>No anomalies or sensor faults detected.</p>"}
<h2>Projection (straight-line trend)</h2>{"<table>" + "".join(row(f"{p['at']:%Y-%m-%d %H:%M}", f"{p['level_m']} m") for p in forecast) + "</table>" if forecast else "<p>Not enough readings.</p>"}
<h2>Source measurements (latest {len(readings)})</h2><table><tr><th>Time</th><th>Level (m)</th><th>Temperature (C)</th></tr>
{"".join(row(f"{r.taken_at:%Y-%m-%d %H:%M}", r.level_m, r.temperature_c) for r in readings)}</table>
<p class="small">Generated automatically from the readings above. Findings are for review by a qualified person; the
projection is a simple trend and not a forecast of rainfall or pumping.</p></body></html>"""

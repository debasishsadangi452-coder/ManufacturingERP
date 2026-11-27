"""Printable invoice in English, French or Spanish, in the order's currency."""
from decimal import ROUND_HALF_UP, Decimal

from django.utils.html import escape

from .services import list_price, usd_rate

CENT = Decimal("0.01")

TEXT = {
    "en": {"title": "Invoice", "bill_to": "Bill to", "number": "Invoice no.", "date": "Invoice date",
           "due": "Due date", "terms": "Payment terms", "item": "Description", "qty": "Qty",
           "price": "Unit price", "amount": "Amount", "total": "Total", "paid": "Paid", "balance": "Balance due",
           "serials": "Serial numbers", "packing": "Packaging", "retail": "Retail box", "bulk": "Bulk polybag",
           "warranty": "Hardware is covered by a limited warranty from the date of shipment. "
                       "Quote the serial number in any return request."},
    "fr": {"title": "Facture", "bill_to": "Facturé à", "number": "Facture n°", "date": "Date de facture",
           "due": "Date d'échéance", "terms": "Conditions de paiement", "item": "Désignation", "qty": "Qté",
           "price": "Prix unitaire", "amount": "Montant", "total": "Total", "paid": "Réglé",
           "balance": "Solde à payer", "serials": "Numéros de série", "packing": "Emballage",
           "retail": "Boîte de vente", "bulk": "Sachet en vrac",
           "warranty": "Le matériel bénéficie d'une garantie limitée à compter de la date d'expédition. "
                       "Indiquez le numéro de série pour tout retour."},
    "es": {"title": "Factura", "bill_to": "Facturar a", "number": "N.º de factura", "date": "Fecha de factura",
           "due": "Fecha de vencimiento", "terms": "Condiciones de pago", "item": "Descripción", "qty": "Cant.",
           "price": "Precio unitario", "amount": "Importe", "total": "Total", "paid": "Pagado",
           "balance": "Saldo pendiente", "serials": "Números de serie", "packing": "Embalaje",
           "retail": "Caja minorista", "bulk": "Bolsa a granel",
           "warranty": "El hardware tiene una garantía limitada desde la fecha de envío. "
                       "Indique el número de serie en cualquier devolución."},
}
TERMS = {
    "fr": {"Net 30": "30 jours nets", "Paid at checkout": "Payé à la commande"},
    "es": {"Net 30": "30 días netos", "Paid at checkout": "Pagado al comprar"},
}
SYMBOL = {"USD": "US$", "EUR": "€", "CAD": "CA$"}


def money(value, currency, lang):
    text = f"{Decimal(value).quantize(CENT, ROUND_HALF_UP):,.2f}"
    if lang == "en":
        return f"{SYMBOL[currency]}{text}"
    thousands = " " if lang == "fr" else "."
    text = text.replace(",", "\0").replace(".", ",").replace("\0", thousands)
    return f"{text} {SYMBOL[currency]}"


def invoice_data(invoice, language=None):
    """Localised figures. The books stay in USD; other currencies use the
    price fixed on the order, else the list price, else the exchange rate."""
    order = invoice.sales_order
    profile = getattr(invoice.customer, "hardware_profile", None)
    doc = getattr(order, "hardware_document", None) if order else None
    lang = language or (doc.language if doc else None) or (profile.language if profile else "en")
    if lang not in TEXT:
        lang = "en"
    currency = doc.currency if doc else (profile.currency if profile else "USD")
    rate = doc.usd_per_unit if doc else usd_rate(invoice.company, currency)
    lines, total = [], Decimal("0")
    for line in invoice.lines.select_related("item"):
        if currency == "USD":
            price = line.unit_price
        else:
            fixed = (doc.unit_prices or {}).get(str(line.item_id)) if doc else None
            fixed = fixed or list_price(line.item, currency, profile.segment if profile else "b2b")
            price = Decimal(str(fixed)) if fixed else (line.unit_price / rate).quantize(CENT, ROUND_HALF_UP)
        amount = (price * Decimal(str(line.quantity))).quantize(CENT, ROUND_HALF_UP)
        total += amount
        # Warranty replacements share the order but were never billed on it.
        serials = list(order.serials.filter(item=line.item, replaces__isnull=True)
                       .values_list("serial", flat=True)) if order else []
        lines.append({"name": line.item.name, "sku": line.item.sku, "quantity": line.quantity,
                      "unit_price": price, "amount": amount, "serials": serials})
    # Discounts and tax are held in USD on the invoice; convert the difference.
    adjustment = ((invoice.tax_amount or 0) - (invoice.discount_amount or 0)) / rate
    total += adjustment.quantize(CENT, ROUND_HALF_UP)
    if invoice.total_amount and invoice.amount_paid >= invoice.total_amount:
        paid = total
    else:
        paid = ((invoice.amount_paid or 0) / rate).quantize(CENT, ROUND_HALF_UP)
    return {"language": lang, "currency": currency, "lines": lines, "total": total, "paid": paid,
            "balance": total - paid,
            "packaging": doc.packaging if doc else (profile.packaging if profile else "")}


def invoice_html(invoice, language=None):
    data = invoice_data(invoice, language)
    lang, cur = data["language"], data["currency"]
    t = TEXT[lang]
    terms = invoice.customer.payment_terms
    terms = TERMS.get(lang, {}).get(terms, terms)

    def serial_text(serials):
        if not serials:
            return ""
        shown = ", ".join(serials) if len(serials) <= 6 else f"{serials[0]} … {serials[-1]} ({len(serials)})"
        return f"<div class='sn'>{t['serials']}: {escape(shown)}</div>"

    def day(value):
        if not value:
            return "-"
        return value.strftime("%Y-%m-%d" if lang == "en" else "%d/%m/%Y")

    rows = "".join(
        f"<tr><td>{escape(l['name'])}<div class='sn'>{escape(l['sku'])}</div>{serial_text(l['serials'])}</td>"
        f"<td class='r'>{l['quantity']:g}</td><td class='r'>{money(l['unit_price'], cur, lang)}</td>"
        f"<td class='r'>{money(l['amount'], cur, lang)}</td></tr>"
        for l in data["lines"]
    )
    packing = f"<p>{t['packing']}: {t[data['packaging']]}</p>" if data["packaging"] else ""
    seller = escape(invoice.company.name) if invoice.company else ""
    return f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8"><title>{t['title']} INV-{invoice.id}</title>
<style>body{{font-family:Segoe UI,Arial,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;color:#1c2430}}
table{{width:100%;border-collapse:collapse;margin-top:20px}}th,td{{border-bottom:1px solid #d8dde5;padding:8px;text-align:left;vertical-align:top}}
.r{{text-align:right;white-space:nowrap}}.sn{{font-size:11px;color:#667085}}h1{{margin-bottom:4px}}</style></head><body>
<h1>{t['title']}</h1><p><b>{seller}</b></p>
<p>{t['number']}: INV-{invoice.id}<br>{t['date']}: {day(invoice.invoice_date)}<br>{t['due']}: {day(invoice.due_date)}<br>{t['terms']}: {escape(terms or '-')}</p>
<p><b>{t['bill_to']}</b><br>{escape(invoice.customer.name)}<br>{escape(invoice.customer.address or '')}</p>{packing}
<table><thead><tr><th>{t['item']}</th><th class="r">{t['qty']}</th><th class="r">{t['price']}</th><th class="r">{t['amount']}</th></tr></thead>
<tbody>{rows}
<tr><td colspan="3" class="r"><b>{t['total']}</b></td><td class="r"><b>{money(data['total'], cur, lang)}</b></td></tr>
<tr><td colspan="3" class="r">{t['paid']}</td><td class="r">{money(data['paid'], cur, lang)}</td></tr>
<tr><td colspan="3" class="r"><b>{t['balance']}</b></td><td class="r"><b>{money(data['balance'], cur, lang)}</b></td></tr>
</tbody></table><p class="sn">{t['warranty']}</p></body></html>"""

from datetime import timedelta
from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.html import format_html, format_html_join
from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from accounting.models import JournalEntry
from sales.models import Customer, SalesOrder

from . import cloud_billing, control_tower, device_workflows, orders, routing, services
from .models import CalibrationCert, CloudBill, CloudSubscription, StockTransfer
from .views import _Base

FINANCE = ("admin", "finance")
SALES = ("admin", "sales")
FULFILMENT = ("admin", "sales", "store")
BUILD = ("admin", "production", "quality")
QUALITY = ("admin", "quality")
REPAIR = ("admin", "sales", "quality", "production", "store")


def clean(serializer, data):
    form = serializer(data=data)
    form.is_valid(raise_exception=True)
    return form.validated_data


class ConfigInput(serializers.Serializer):
    sonde = serializers.ChoiceField(choices=tuple(services.SONDES))
    sensors = serializers.ListField(child=serializers.ChoiceField(choices=tuple(services.SENSORS)), max_length=20)
    cable_m = serializers.DecimalField(max_digits=7, decimal_places=2, min_value=Decimal("0"))
    quantity = serializers.IntegerField(min_value=1, max_value=10000, default=1)
    telemetry = serializers.BooleanField(default=False)
    cloud = serializers.BooleanField(default=False)

    def validate_cable_m(self, value):
        return float(value)


class ConfigDraftInput(ConfigInput):
    customer = serializers.IntegerField(min_value=1)


class ControlTowerView(_Base):
    def get(self, request):
        user = self.user(FINANCE)
        return Response(control_tower.overview(user.company, request.query_params.get("entity", ""),
                                              request.query_params.get("currency", "USD")))


class ConfigDraftView(_Base):
    def post(self, request):
        user = self.user(SALES)
        data = clean(ConfigDraftInput, request.data)
        draft = orders.save_configured_quote(user, data.pop("customer"), data)
        return Response({"id": draft.pk, "number": draft.quote_number, "total": draft.total_amount}, status=201)


class ConfigConvertView(_Base):
    def post(self, request, pk):
        return Response(orders.order_from_saved_quote(self.user(SALES), pk))


class RoutingInput(serializers.Serializer):
    destination = serializers.ChoiceField(choices=tuple(routing.DESTINATIONS))
    consolidate = serializers.BooleanField(default=False)
    excluded_site = serializers.CharField(max_length=12, required=False, allow_blank=True)
    apply = serializers.BooleanField(default=False)


class RouteOrderView(_Base):
    def get(self, request, pk):
        user = self.user(FULFILMENT)
        get_object_or_404(SalesOrder, pk=pk, customer__company=user.company)
        return Response({
            "destinations": [{"id": key, "label": value[0]} for key, value in routing.DESTINATIONS.items()],
            "sites": list(services.accessible_sites(user, scoped=False).filter(code__in=routing.HUBS).values("code", "name")),
        })

    def post(self, request, pk):
        user = self.user(FULFILMENT)
        order = get_object_or_404(SalesOrder, pk=pk, customer__company=user.company)
        data = clean(RoutingInput, request.data)
        apply = data.pop("apply")
        if apply:
            self.user(("admin", "store"))
            return Response(routing.apply_plan(user, order, **data), status=201)
        return Response(routing.plan(user, order, **data))


class BuildInput(serializers.Serializer):
    lot = serializers.IntegerField(min_value=1)
    firmware = serializers.CharField(max_length=20)


class BuildOrdersView(_Base):
    def get(self, request):
        user = self.user(BUILD)
        rows = device_workflows.scoped_orders(user).exclude(status="cancelled").order_by("-id")[:60]
        return Response([device_workflows.build_row(order) for order in rows])


class BuildOrderView(_Base):
    def get(self, request, pk):
        order = get_object_or_404(device_workflows.scoped_orders(self.user(BUILD)), pk=pk)
        return Response(device_workflows.build_detail(order))

    def post(self, request, pk):
        user = self.user(("admin", "production"))
        order = get_object_or_404(device_workflows.scoped_orders(user).exclude(status="cancelled"), pk=pk)
        data = clean(BuildInput, request.data)
        return Response(device_workflows.register_build_lot(user, order, data["lot"], data["firmware"]))


class PressureReading(serializers.Serializer):
    reference = serializers.DecimalField(max_digits=9, decimal_places=3)
    measured = serializers.DecimalField(max_digits=9, decimal_places=3)


class CalibrationInput(serializers.Serializer):
    result = serializers.ChoiceField(choices=["pass", "fail"])
    due_on = serializers.DateField()
    measurements = PressureReading(many=True, allow_empty=False, max_length=24)


class SignCalibrationView(_Base):
    def post(self, request, pk):
        user = self.user(QUALITY)
        instrument = get_object_or_404(device_workflows.instruments_for(user), pk=pk)
        cert = device_workflows.sign_calibration(user, instrument, **clean(CalibrationInput, request.data))
        return Response({"id": cert.pk, "number": cert.cert_number}, status=201)


class CalibrationDocumentView(_Base):
    def get(self, request, pk):
        user = self.user()
        cert = get_object_or_404(CalibrationCert.objects.select_related("instrument__item", "instrument__site"),
                                 pk=pk, instrument__in=device_workflows.instruments_for(user))
        inst = cert.instrument
        rows = format_html_join("", "<tr><td>{}</td><td>{}</td></tr>",
                                ((row["reference"], row["measured"]) for row in cert.measurements))
        page = format_html(
            '<!doctype html><html><meta charset="utf-8"><title>{}</title>'
            '<style>body{{font:16px system-ui;max-width:760px;margin:3rem auto;padding:1rem}}'
            'td,th{{padding:.5rem;border-bottom:1px solid #ddd;text-align:left}}'
            '@media print{{button{{display:none}}}}</style><body>'
            '<button onclick="window.print()">Print / Save PDF</button><p>{}</p>'
            '<h1>Calibration certificate {}</h1><p>{} · {} · {}</p>'
            '<p>Firmware {} · Calibrated {} · Next check {}</p><p>Signed by {} · Result {}</p>'
            '<table><thead><tr><th>Reference pressure (kPa)</th><th>Measured pressure (kPa)</th>'
            '</tr></thead><tbody>{}</tbody></table><p>Internal calibration record.</p></body></html>',
            cert.cert_number, user.company.name, cert.cert_number, inst.item.name, inst.serial, inst.site.name,
            inst.firmware or "Unrecorded", cert.calibrated_on, cert.due_on, cert.technician or "Unrecorded",
            cert.get_result_display(), rows,
        )
        return HttpResponse(page, content_type="text/html; charset=utf-8")


class ServiceLookupView(_Base):
    def get(self, request):
        user = self.user(REPAIR)
        query = request.query_params.get("q", "").strip()[:160]
        return Response(device_workflows.lookup(user, query) if len(query) >= 2 else [])


class RepairInput(serializers.Serializer):
    tag = serializers.ChoiceField(choices=device_workflows.REPAIR_TAGS)
    notes = serializers.CharField(max_length=2000, allow_blank=True, default="")


class ServiceInstrumentView(_Base):
    def get(self, request, pk):
        instrument = get_object_or_404(device_workflows.instruments_for(self.user(REPAIR)), pk=pk)
        return Response(device_workflows.lifecycle(instrument))

    def post(self, request, pk):
        user = self.user(REPAIR)
        instrument = get_object_or_404(device_workflows.instruments_for(user), pk=pk)
        device_workflows.log_repair(user, instrument, **clean(RepairInput, request.data))
        return Response(device_workflows.lifecycle(instrument), status=201)


class RepairDocumentInput(serializers.Serializer):
    action = serializers.ChoiceField(choices=["quote", "replacement"])
    charge = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"), required=False)


class RepairDocumentView(_Base):
    def post(self, request, pk, repair_id):
        user = self.user(SALES)
        instrument = get_object_or_404(device_workflows.instruments_for(user), pk=pk)
        data = clean(RepairDocumentInput, request.data)
        replacement = data["action"] == "replacement"
        if not replacement and "charge" not in data:
            raise ValidationError({"charge": "Enter the repair quote amount."})
        return Response({"id": device_workflows.repair_document(
            user, instrument, repair_id, replacement=replacement, charge=data.get("charge"),
        )})


class ManualQueryInput(serializers.Serializer):
    question = serializers.CharField(min_length=3, max_length=500)


class DeviceManualView(_Base):
    def post(self, request):
        user = self.user(REPAIR)
        question = clean(ManualQueryInput, request.data)["question"]
        return Response({"answers": device_workflows.manual_answers(user.company, question)})


class SubscriptionInput(serializers.Serializer):
    instrument = serializers.IntegerField(min_value=1)
    customer = serializers.IntegerField(min_value=1)
    sim_id = serializers.CharField(max_length=60)
    plan = serializers.CharField(max_length=100)
    interval = serializers.ChoiceField(choices=["monthly", "annual"])
    charge = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    tax_code = serializers.IntegerField(min_value=1)
    starts_on = serializers.DateField()
    reminder_days = serializers.IntegerField(min_value=0, max_value=90, default=14)


def journal_summary(entry):
    if entry is None:
        return None
    return {"id": entry.pk, "number": entry.entry_number, "status": entry.status, "lines": [
        {"account": row.account.name, "debit": row.debit, "credit": row.credit, "description": row.description}
        for row in entry.lines.select_related("account").order_by("line_number")
    ]}


def subscription_row(plan):
    today = timezone.localdate()
    return {
        "id": plan.pk, "plan": plan.plan, "customer": plan.customer.name, "customer_id": plan.customer_id,
        "serial": plan.instrument.serial, "sim": plan.sim_id, "interval": plan.interval, "charge": plan.charge,
        "tax": plan.tax_code.name if plan.tax_code_id else "", "active": plan.active, "renews_on": plan.renews_on,
        "due": plan.active and plan.renews_on <= today, "remind_on": plan.renews_on - timedelta(days=plan.reminder_days),
    }


class BillingView(_Base):
    def get(self, request):
        user = self.user(FINANCE)
        company = user.company
        plans = CloudSubscription.objects.filter(company=company).select_related("instrument", "customer", "tax_code")
        bills = list(CloudBill.objects.filter(subscription__company=company).select_related(
            "subscription", "invoice__customer", "recognized_entry",
        ).prefetch_related("invoice__lines__item").order_by("-id")[:40])
        postings = {entry.source_id: entry for entry in JournalEntry.objects.filter(
            company=company, source_module="sales.invoice", source_id__in=[bill.invoice_id for bill in bills], status="posted",
        )}
        transfers = StockTransfer.objects.filter(company=company, status="received", transfer_price__isnull=False).select_related(
            "from_site", "to_site",
        )[:40]
        transfer_postings = {entry.source_id: entry for entry in JournalEntry.objects.filter(
            company=company, source_module="solinst.intercompany", source_id__in=[row.pk for row in transfers], status="posted",
        )}
        return Response({
            "plans": [subscription_row(plan) for plan in plans],
            "customers": list(Customer.objects.filter(company=company).order_by("name").values("id", "name")),
            "instruments": list(device_workflows.instruments_for(user).values("id", "serial")),
            "tax_codes": list(cloud_billing.tax_codes(company, timezone.localdate()).values("id", "name", "rate", "code")),
            "hardware_orders": list(SalesOrder.objects.filter(customer__company=company, status="delivered").exclude(
                invoices__status__in=["open", "partial", "paid"],
            ).order_by("-id").values("id", "customer_id", "total_amount")[:80]),
            "bills": [{
                "id": bill.pk, "invoice": bill.invoice_id, "customer": bill.invoice.customer.name,
                "start": bill.period_start, "end": bill.period_end, "tax": bill.invoice.tax_amount,
                "total": bill.invoice.total_amount, "deferred": bill.deferred_amount,
                "eligible": not bill.recognized_entry_id and bill.invoice.status != "cancelled" and bill.period_end <= timezone.localdate(),
                "lines": [{"item": row.description or row.item.name, "amount": row.amount,
                           "category": "subscription" if row.item.sku == "SVC-CLOUD" else "hardware"}
                          for row in bill.invoice.lines.all()],
                "ledger": journal_summary(postings.get(bill.invoice_id)), "recognition": journal_summary(bill.recognized_entry),
            } for bill in bills],
            "transfers": [{"id": row.pk, "number": row.number, "from": row.from_site.entity, "to": row.to_site.entity,
                           "value": cloud_billing.transfer_journal(row)[0],
                           "ledger": journal_summary(transfer_postings.get(row.pk))} for row in transfers],
        })

    def post(self, request):
        user = self.user(FINANCE)
        data = clean(SubscriptionInput, request.data)
        instrument = get_object_or_404(device_workflows.instruments_for(user), pk=data.pop("instrument"))
        customer = get_object_or_404(Customer, company=user.company, pk=data.pop("customer"))
        tax = get_object_or_404(cloud_billing.tax_codes(user.company, timezone.localdate()), pk=data.pop("tax_code"))
        if instrument.hardware_serial and instrument.hardware_serial.customer_id not in (None, customer.pk):
            raise ValidationError({"customer": "Select the customer recorded on the serialized shipment."})
        try:
            with transaction.atomic():
                plan = CloudSubscription.objects.create(company=user.company, instrument=instrument, customer=customer,
                                                         tax_code=tax, renews_on=data["starts_on"], **data)
        except IntegrityError as exc:
            raise ValidationError({"sim_id": "This SIM is already registered."}) from exc
        return Response(subscription_row(plan), status=201)


class InvoicePeriodInput(serializers.Serializer):
    period_start = serializers.DateField()
    hardware_order = serializers.IntegerField(min_value=1, required=False)
    freight = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal(0), default=Decimal(0))


class SubscriptionInvoiceView(_Base):
    def post(self, request, pk):
        user = self.user(FINANCE)
        plan = get_object_or_404(CloudSubscription, company=user.company, pk=pk)
        bill = cloud_billing.issue(plan, user, **clean(InvoicePeriodInput, request.data))
        return Response({"invoice": bill.invoice_id, "reference": str(bill.invoice)}, status=201)


class ProcessBillingView(_Base):
    def post(self, request):
        return Response(cloud_billing.process_due(self.user(FINANCE)))


class SubscriptionStatusInput(serializers.Serializer):
    active = serializers.BooleanField()


class SubscriptionStatusView(_Base):
    @transaction.atomic
    def post(self, request, pk):
        user = self.user(FINANCE)
        plan = get_object_or_404(CloudSubscription.objects.select_for_update(), company=user.company, pk=pk)
        plan.active = clean(SubscriptionStatusInput, request.data)["active"]
        plan.save(update_fields=["active"])
        return Response(subscription_row(plan))


class RecognizeCloudView(_Base):
    def post(self, request, pk):
        user = self.user(FINANCE)
        bill = get_object_or_404(CloudBill, pk=pk, subscription__company=user.company)
        try:
            return Response(journal_summary(cloud_billing.recognize(bill, user)))
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages) from exc


class PostTransferView(_Base):
    def post(self, request, pk):
        user = self.user(FINANCE)
        transfer = get_object_or_404(StockTransfer, pk=pk, company=user.company)
        try:
            return Response(journal_summary(cloud_billing.post_transfer(transfer, user)))
        except DjangoValidationError as exc:
            raise ValidationError(exc.messages) from exc

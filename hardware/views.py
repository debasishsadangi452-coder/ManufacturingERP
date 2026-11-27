from django.db.models import Count, Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from sales.models import Invoice

from . import documents, services
from .models import ProductPrice, ReturnAuthorization, SerialNumber

READ_ROLES = ("admin", "sales", "store", "quality", "production", "finance")
RETURN_ROLES = ("admin", "sales", "quality")
INVOICE_ROLES = ("admin", "sales", "finance")


class _Base(APIView):
    permission_classes = [IsAuthenticated]
    roles = READ_ROLES

    def company(self, roles=None):
        user = self.request.user
        if not getattr(user, "company", None) or user.role not in (roles or self.roles):
            raise PermissionDenied("You do not have access to this.")
        return user.company


class SerialListView(_Base):
    def get(self, request):
        qs = SerialNumber.objects.filter(company=self.company())
        summary = list(qs.values("item__name").annotate(
            total=Count("id"), in_stock=Count("id", filter=Q(status="in_stock")),
            shipped=Count("id", filter=Q(status="shipped"))).order_by("item__name"))
        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(serial__icontains=search) | Q(customer__name__icontains=search))
        status = request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)
        count = qs.count()
        rows = qs.select_related("item", "customer", "production_order", "lot")[:200]
        return Response({"count": count, "summary": summary, "results": [{
            "id": s.id, "serial": s.serial, "item": s.item.name, "status": s.status,
            "lot": s.lot.batch_number if s.lot else None,
            "work_order": s.production_order.order_number if s.production_order else None,
            "sales_order": s.sales_order_id, "customer": s.customer.name if s.customer else None,
            "shipped_on": s.shipped_on, "warranty_expires": s.warranty_expires,
        } for s in rows]})


def _return_row(r):
    return {
        "id": r.id, "rma_number": r.rma_number, "serial": r.serial.serial, "item": r.serial.item.name,
        "customer": r.customer.name, "fault": r.get_fault_display(), "description": r.description,
        "average_daily_steps": r.average_daily_steps, "status": r.status,
        "under_warranty": r.under_warranty, "inspection_notes": r.inspection_notes,
        "replacement_serial": r.replacement_serial.serial if r.replacement_serial else None,
        "created_at": r.created_at,
    }


class ReturnListView(_Base):
    def get(self, request):
        qs = ReturnAuthorization.objects.filter(company=self.company()).select_related(
            "serial__item", "customer", "replacement_serial")
        return Response({"results": [_return_row(r) for r in qs],
                         "faults": [{"value": v, "label": l} for v, l in ReturnAuthorization.FAULTS]})

    def post(self, request):
        company = self.company(RETURN_ROLES)
        serial = SerialNumber.objects.filter(
            company=company, serial__iexact=str(request.data.get("serial", "")).strip()).first()
        if not serial:
            raise ValidationError({"detail": "No unit has that serial number."})
        fault = request.data.get("fault")
        if fault not in dict(ReturnAuthorization.FAULTS):
            raise ValidationError({"detail": "Choose a fault type."})
        steps = str(request.data.get("average_daily_steps") or "")
        rma = services.open_return(company, serial, fault, str(request.data.get("description") or ""),
                                   int(steps) if steps.isdigit() else None)
        return Response(_return_row(rma), status=201)


class ReturnActionView(_Base):
    def post(self, request, pk, action):
        rma = get_object_or_404(ReturnAuthorization, pk=pk, company=self.company(RETURN_ROLES))
        rma = services.advance_return(rma, action, request.user, str(request.data.get("notes") or ""))
        return Response(_return_row(rma))


class PriceListView(_Base):
    def get(self, request):
        rows = ProductPrice.objects.filter(company=self.company()).select_related("item")
        return Response({"results": [{
            "id": p.id, "item": p.item.name, "sku": p.item.sku, "segment": p.segment,
            "currency": p.currency, "unit_price": p.unit_price,
        } for p in rows]})


class InvoiceListView(_Base):
    roles = INVOICE_ROLES

    def get(self, request):
        qs = Invoice.objects.filter(company=self.company()).select_related("customer")[:100]
        rows = []
        for inv in qs:
            data = documents.invoice_data(inv)
            rows.append({"id": inv.id, "customer": inv.customer.name, "date": inv.invoice_date,
                         "status": inv.status, "language": data["language"], "currency": data["currency"],
                         "total": data["total"]})
        return Response({"results": rows})


class InvoiceDocumentView(_Base):
    roles = INVOICE_ROLES

    def get(self, request, pk):
        invoice = get_object_or_404(Invoice, pk=pk, company=self.company())
        return HttpResponse(documents.invoice_html(invoice, request.query_params.get("lang")),
                            content_type="text/html; charset=utf-8")

from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from inventory.models import Item

from . import mrp, orders, planning, reports, services
from .models import Instrument, Site, StockTransfer

READ = ("admin", "sales", "store", "quality", "production", "finance")
OPERATE = ("admin", "store", "production")


class _Base(APIView):
    permission_classes = [IsAuthenticated]
    roles = READ

    def user(self, roles=None):
        u = self.request.user
        if not getattr(u, "company", None) or u.role not in (roles or self.roles):
            raise PermissionDenied("You do not have access to this.")
        return u

    def site(self, user, pk):
        return get_object_or_404(services.accessible_sites(user, scoped=False), pk=pk)


class OverviewView(_Base):
    def get(self, request):
        u = self.user()
        data = services.company_overview(u)
        if u.role == "admin":
            data["closed"] = list(Site.objects.filter(company=u.company, is_active=False)
                                  .values("id", "code", "name", "city"))
        return Response(data)


class SiteListView(_Base):
    def get(self, request):
        """Every open factory, for the admin's selector. It is not narrowed by the current choice."""
        u = self.user(("admin",))
        return Response(list(services.accessible_sites(u, scoped=False).order_by("code").values("id", "code", "name")))

    def post(self, request):
        u = self.user(("admin",))
        return Response(services.site_summary(services.create_site(u.company, request.data)), status=201)


class SiteStatusView(_Base):
    def post(self, request, pk):
        u = self.user(("admin",))
        site = get_object_or_404(Site, pk=pk, company=u.company)
        active = request.data.get("active")
        if not isinstance(active, bool):
            raise ValidationError({"active": "Send true or false."})
        services.set_site_active(site, active)
        return Response({"id": site.id, "active": site.is_active})


class SiteDetailView(_Base):
    def patch(self, request, pk):
        u = self.user(("admin",))
        site = get_object_or_404(Site, pk=pk, company=u.company)
        return Response(services.site_summary(services.update_site(site, request.data)))

    def get(self, request, pk):
        u = self.user()
        site = self.site(u, pk)
        stock = services.site_stock(site)
        items = Item.objects.filter(id__in=stock.keys()).order_by("name")
        lines = list(site.lines.values_list("id", "name"))
        return Response({
            **services.site_summary(site),
            "warehouses": [w.name for w in site.warehouses.all()],
            "lines": [name for _, name in lines],
            "line_ids": [line_id for line_id, _ in lines],
            "stock": [{"item_id": i.id, "sku": i.sku, "name": i.name, "quantity": stock[i.id],
                       "reorder_point": float(i.reorder_point or 0),
                       "low": bool(i.reorder_point and stock[i.id] < float(i.reorder_point))} for i in items],
        })


def _transfer_row(t):
    return {"id": t.id, "number": t.number, "item": t.item.name, "item_id": t.item_id, "quantity": t.quantity,
            "from": t.from_site.code, "to": t.to_site.code, "status": t.status, "note": t.note,
            "created_at": t.created_at, "shipped_at": t.shipped_at, "received_at": t.received_at}


class TransferListView(_Base):
    def get(self, request):
        u = self.user()
        ids = services.accessible_sites(u).values_list("id", flat=True)
        qs = StockTransfer.objects.filter(company=u.company).filter(from_site__in=ids) | \
            StockTransfer.objects.filter(company=u.company, to_site__in=ids)
        return Response([_transfer_row(t) for t in qs.distinct().select_related("item", "from_site", "to_site")[:100]])

    def post(self, request):
        u = self.user(OPERATE)
        d = request.data
        try:
            item = Item.objects.get(pk=d.get("item"), company=u.company)
            qty = float(d.get("quantity"))
        except (Item.DoesNotExist, TypeError, ValueError):
            raise ValidationError("Choose an item and a numeric quantity.")
        sites = services.accessible_sites(u, scoped=False)
        t = services.request_transfer(u, item, qty, get_object_or_404(sites, pk=d.get("from_site")),
                                      get_object_or_404(sites, pk=d.get("to_site")), d.get("note", ""))
        return Response(_transfer_row(t), status=201)


class TransferActionView(_Base):
    def post(self, request, pk, action):
        u = self.user(OPERATE)
        t = get_object_or_404(StockTransfer, pk=pk, company=u.company)
        return Response(_transfer_row(services.advance_transfer(u, t, action)))


class InstrumentListView(_Base):
    def get(self, request):
        u = self.user()
        qs = Instrument.objects.filter(company=u.company, site__in=services.accessible_sites(u))
        q = request.query_params.get("search", "").strip()
        if q:
            qs = qs.filter(serial__icontains=q) | qs.filter(customer__icontains=q)
        rows = []
        for ins in qs.distinct().select_related("item", "site")[:200]:
            state, cert = services.calibration_status(ins)
            rows.append({"id": ins.id, "serial": ins.serial, "item": ins.item.name, "site": ins.site.code,
                         "status": ins.status, "customer": ins.customer, "firmware": ins.firmware,
                         "calibration": state, "due_on": cert.due_on if cert else None})
        return Response({"count": len(rows), "results": rows})


class InstrumentDetailView(_Base):
    def get(self, request, pk):
        u = self.user()
        ins = get_object_or_404(Instrument, pk=pk, company=u.company, site__in=services.accessible_sites(u))
        data = services.trace_instrument(ins)
        data["monitoring"] = services.monitoring_report(ins)
        data["forecast"] = services.predict_levels(ins)["forecast"]
        data["anomalies"] = services.detect_anomalies(ins)
        data["readings"] = [{"t": r.taken_at, "level": r.level_m, "temp": r.temperature_c}
                            for r in ins.readings.order_by("-taken_at")[:200]][::-1]
        return Response(data)


class InstrumentReportView(_Base):
    def get(self, request, pk):
        u = self.user()
        ins = get_object_or_404(Instrument, pk=pk, company=u.company, site__in=services.accessible_sites(u))
        return HttpResponse(reports.instrument_report_html(ins), content_type="text/html; charset=utf-8")


class CalibrationDueView(_Base):
    def get(self, request):
        return Response(services.calibration_due(self.user().company, site=services.active_site(self.request.user)))


class ForecastView(_Base):
    def get(self, request):
        u = self.user()
        return Response({"replenishment": services.replenishment_advice(u),
                         "distributors": services.distributor_performance(u.company)})


class QuoteConfigView(_Base):
    def get(self, request):
        self.user()
        return Response({"sondes": services.SONDES, "sensors": services.SENSORS, "conflicts": services.CONFLICTS,
                         "cable_per_m": services.CABLE_PER_M, "max_cable_m": services.MAX_CABLE_M})

    def post(self, request):
        self.user()
        d = request.data
        try:
            return Response(services.configure_quote(d.get("sonde", ""), list(d.get("sensors", [])),
                                                     float(d.get("cable_m", 0)), int(d.get("quantity", 1))))
        except (TypeError, ValueError):
            raise ValidationError("cable_m and quantity must be numbers.")


class QuoteOrderView(_Base):
    roles = ("admin", "sales")

    def post(self, request):
        u, d = self.user(self.roles), request.data
        try:
            return Response(orders.order_from_quote(u, d.get("customer"), d.get("sonde", ""), list(d.get("sensors", [])),
                                                    float(d.get("cable_m", 0)), int(d.get("quantity", 1))), status=201)
        except (TypeError, ValueError):
            raise ValidationError("cable_m and quantity must be numbers.")


class RFQOrderView(_Base):
    def post(self, request):
        u = self.user(("admin", "sales"))
        return Response(orders.order_from_rfq(u, request.data.get("customer"), str(request.data.get("text", ""))),
                        status=201)


class RFQEmailsView(_Base):
    def get(self, request):
        return Response(orders.inbound_emails(self.user(("admin", "sales", "store")).company))


class RequisitionView(_Base):
    def post(self, request):
        u = self.user(("admin", "store"))
        ids = request.data.get("materials")
        if ids is not None and not (isinstance(ids, list) and all(isinstance(i, int) for i in ids)):
            raise ValidationError({"materials": "Send a list of item ids."})
        return Response(orders.requisition_from_risk(u, ids), status=201)


class MRPView(_Base):
    def get(self, request):
        return Response(mrp.mrp(self.user(("admin", "store", "production", "finance")).company))

    def post(self, request):
        return Response(orders.requisition_from_mrp(self.user(("admin", "store"))), status=201)


class ATPView(_Base):
    def get(self, request):
        u = self.user()
        item = get_object_or_404(Item, pk=request.query_params.get("item") or 0, company=u.company)
        try:
            qty = float(request.query_params.get("quantity", 1))
        except ValueError:
            raise ValidationError({"quantity": "Must be a number."})
        return Response(mrp.atp(u, item, qty))


class RFQView(_Base):
    def post(self, request):
        u = self.user()
        text = str(request.data.get("text", ""))
        if not text.strip():
            raise ValidationError("Paste the RFQ text.")
        return Response(services.parse_rfq(u.company, text))


class ExecutiveView(_Base):
    roles = ("admin", "finance")

    def get(self, request):
        return Response(services.executive_summary(self.user()))

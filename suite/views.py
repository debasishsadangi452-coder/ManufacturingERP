from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from solinst.services import accessible_sites
from workforce.models import Employee

from . import services
from .registry import HR, REGISTERS


class _Base(APIView):
    permission_classes = [IsAuthenticated]

    def user(self, roles=None):
        u = self.request.user
        if not getattr(u, "company", None) or (roles and u.role not in roles):
            raise PermissionDenied("You do not have access to this.")
        return u


def _row(r):
    return {**r.data, "id": r.id, "number": r.number, "title": r.title, "status": r.status,
            "site": r.site.code if r.site else None, "employee": r.employee.name if r.employee else None,
            "amount": r.amount, "due": r.due}


class RegisterListView(_Base):
    def get(self, request):
        u = self.user()
        group = request.query_params.get("group")
        registers = [{"kind": k, "label": s["label"], "about": s["about"], "fields": s["fields"], "flow": s["flow"],
                      "can_write": u.role in s["write"], "can_move": u.role in s["move"]}
                     for k, s in REGISTERS.items() if u.role in s["read"] and (not group or s["group"] == group)]
        employees = []
        if u.role in HR:
            employees = [{"id": e.id, "label": e.name} for e in Employee.objects.filter(company=u.company)]
        return Response({"registers": registers, "employees": employees,
                         "sites": [{"id": s.id, "label": s.code} for s in accessible_sites(u, scoped=False)]})


class RecordListView(_Base):
    def get(self, request, kind):
        return Response([_row(r) for r in services.visible(kind, self.user())[:200]])

    def post(self, request, kind):
        return Response(_row(services.create_record(kind, self.user(), request.data)), status=201)


class RecordStatusView(_Base):
    def post(self, request, kind, pk):
        u = self.user()
        record = get_object_or_404(services.visible(kind, u), pk=pk)
        return Response(_row(services.move_record(record, u, str(request.data.get("status", "")))))


class HROverviewView(_Base):
    def get(self, request):
        return Response(services.hr_overview(self.user(HR)))


class InsightsView(_Base):
    def get(self, request):
        return Response(services.insights(self.user(("admin", "finance", "production", "store", "sales", "quality"))))


class SupportView(_Base):
    def post(self, request):
        u = self.user()
        question = str(request.data.get("question", "")).strip()
        if not question:
            raise ValidationError("Type a question.")
        return Response({"answers": services.answer_question(u.company, question[:500])})

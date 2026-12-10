from io import StringIO

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from suite import services
from suite.models import Record
from suite.registry import REGISTERS
from workforce.models import Employee


class SuiteTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company
        cls.hr = User.objects.get(company=cls.company, role="hr")
        cls.prod = User.objects.get(company=cls.company, role="production")
        cls.sales = User.objects.get(company=cls.company, role="sales")

    def client_for(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def record(self, kind, **filters):
        return Record.objects.filter(company=self.company, kind=kind, **filters).first()

    def move(self, user, record, status):
        return self.client_for(user).post(f"/api/suite/records/{record.kind}/{record.pk}/status/",
                                          {"status": status}, format="json")

    def test_every_register_has_demo_data_or_is_filled_by_a_workflow(self):
        for kind in REGISTERS:
            if kind != "onboarding":  # created by hiring
                self.assertTrue(self.record(kind), kind)

    def test_every_register_lists_for_the_admin(self):
        c = self.client_for(self.admin)
        for kind in REGISTERS:
            self.assertEqual(c.get(f"/api/suite/records/{kind}/").status_code, 200, kind)

    def test_seed_is_safe_to_run_again(self):
        before = Record.objects.count(), Employee.objects.count()
        call_command("seed_solinst_suite", stdout=StringIO())
        self.assertEqual((Record.objects.count(), Employee.objects.count()), before)

    def test_hr_data_is_hidden_from_other_roles(self):
        c = self.client_for(self.prod)
        for path in ("records/compensation/", "records/candidate/", "records/review/", "hr-overview/"):
            self.assertEqual(c.get(f"/api/suite/{path}").status_code, 403, path)
        meta = c.get("/api/suite/registers/?group=hr").json()
        self.assertEqual([r["kind"] for r in meta["registers"]], ["hr_case"])
        self.assertEqual(meta["employees"], [])

    def test_self_service_cases_show_only_your_own(self):
        c = self.client_for(self.prod)
        self.assertEqual(c.get("/api/suite/records/hr_case/").json(), [])
        made = c.post("/api/suite/records/hr_case/", {"title": "Leave question", "category": "Leave"}, format="json")
        self.assertEqual(made.status_code, 201)
        self.assertEqual(len(c.get("/api/suite/records/hr_case/").json()), 1)
        self.assertEqual(len(self.client_for(self.hr).get("/api/suite/records/hr_case/").json()), 2)
        case = Record.objects.get(pk=made.json()["id"])
        self.assertEqual(self.move(self.prod, case, "closed").status_code, 403)
        self.assertEqual(self.move(self.hr, case, "closed").status_code, 200)

    def test_only_admin_approves_pay_changes(self):
        change = self.record("compensation")
        self.assertEqual(self.move(self.hr, change, "approved").status_code, 403)
        self.assertEqual(self.move(self.admin, change, "approved").status_code, 200)

    def test_hiring_creates_the_employee_and_onboarding(self):
        candidate = self.record("candidate", status="offer")
        before = Employee.objects.filter(company=self.company).count()
        self.assertEqual(self.move(self.hr, candidate, "hired").status_code, 200)
        self.assertEqual(Employee.objects.filter(company=self.company).count(), before + 1)
        candidate.refresh_from_db()
        self.assertEqual(candidate.employee.name, candidate.title)
        self.assertEqual(candidate.employee.department.code, candidate.site.code)
        self.assertEqual(Record.objects.filter(kind="onboarding", employee=candidate.employee).count(), 3)

    def test_status_flow_and_input_are_validated(self):
        candidate = self.record("candidate", status="applied")
        self.assertEqual(self.move(self.hr, candidate, "hired").status_code, 400)  # cannot skip interview
        c = self.client_for(self.admin)
        for bad in ({}, {"title": "X", "amount": "abc"}, {"title": "X", "amount": "NaN"},
                    {"title": "X", "site": 999999}):
            self.assertEqual(c.post("/api/suite/records/job_opening/", bad, format="json").status_code, 400, bad)
        self.assertEqual(c.get("/api/suite/records/nope/").status_code, 400)

    def test_site_restricted_user_does_not_see_other_factories(self):
        rows = self.client_for(self.prod).get("/api/suite/records/project/").json()
        self.assertTrue(rows)
        self.assertEqual({r["site"] for r in rows} - {"GTN-LL", None}, set())

    def test_insights(self):
        data = services.insights(self.admin)
        self.assertTrue(any(r["product"].startswith("Water FLUTe") for r in data["delivery_risk"]))
        self.assertTrue(any("Dissolved-Oxygen" in r["material"] for r in data["supplier_risk"]))
        self.assertEqual(data["failure_modes"][0]["failure_mode"], "Pressure sensor drift")
        self.assertEqual(data["failure_modes"][0]["batches"], "TRD-02")
        self.assertEqual(data["transitions"][0]["replacement"], "Levelogger 6 M10")
        self.assertGreater(data["cash_flow"]["receivable"]["open"], 0)
        self.assertNotIn("margins", services.insights(self.sales))  # money views are admin and finance only

    def test_support_answer_names_its_source(self):
        answers = services.answer_question(self.company, "my dissolved oxygen reading is unstable")
        self.assertIn("optical cap", answers[0]["answer"])
        self.assertTrue(answers[0]["source"].startswith("KB-"))
        self.assertEqual(services.answer_question(self.company, "what is the weather"), [])

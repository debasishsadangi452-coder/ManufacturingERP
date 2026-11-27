"""Chat acting on real records with no AI model, through the real API."""
from io import StringIO

from django.core.cache import cache
from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import Company, CompanySubscription, User
from ai_assistant import rules_workflow
from ai_assistant.tests import CHAT_URL, make_company_on_plan, make_user
from fulfillment.models import Dispatch
from hardware.models import ReturnAuthorization
from inventory.models import Item
from production.models import ProductionOrder, ProductionPlan
from quality.models import QualityCheck
from sales.models import Customer, Invoice, SalesOrder, SalesOrderItem


@override_settings(AI_CONFIG={}, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class WorkflowChatTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_biosole_demo", password="pw-for-tests-1", stdout=StringIO())
        cls.company = Company.objects.get(slug="biosole")
        cls.admin = User.objects.get(username="admin@biosole")
        CompanySubscription.objects.update_or_create(
            company=cls.company, defaults={"plan": "premium_ai", "status": "active"})

    def setUp(self):
        cache.clear()
        self.client.force_authenticate(self.admin)
        self.history = []

    def say(self, message):
        res = self.client.post(CHAT_URL, {"message": message, "history": self.history}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.history += [{"role": "user", "content": message},
                         {"role": "assistant", "content": res.data["response"]}]
        return res.data

    def do(self, command):
        asked = self.say(command)
        self.assertIn("Reply **yes**", asked["response"], command)
        done = self.say("Yes, please proceed with that action.")
        self.assertIn("✅", done["response"], f"{command}: {done['response']}")
        return done

    def commands(self, reply):
        return [a["data"]["command"] for a in reply["actions"] if a["action"] == "send_command"]

    def new_order(self, quantity=5):
        item = Item.objects.get(company=self.company, sku="FG-BS-M-STD")
        customer = Customer.objects.get(company=self.company, name="Apex Logistics Corp")
        order = SalesOrder.objects.create(customer=customer, status="confirmed")
        SalesOrderItem.objects.create(sales_order=order, item=item, quantity=quantity, unit_price=100)
        return order

    def test_send_an_order_to_production(self):
        for wording in ("send SO-{} to production", "send SO-{} in fully to the production"):
            order = self.new_order(20)
            ref = f"SO-{order.id}"
            asked = self.say(wording.format(order.id))
            self.assertIn("Send to production", asked["response"])
            self.assertFalse(ProductionPlan.objects.filter(sales_order=order).exists(), "nothing before yes")
            done = self.say("yes")
            self.assertIn("✅", done["response"], done["response"])
            plan = ProductionPlan.objects.get(sales_order=order)
            self.assertEqual(plan.planned_quantity, 20, ref)
            self.assertIn(plan.plan_number, self.commands(done))

    def test_a_record_offers_its_next_steps(self):
        order = self.new_order()
        reply = self.say(f"SO-{order.id}")
        self.assertIn(f"send SO-{order.id} to production", self.commands(reply))
        self.assertIn(f"create dispatch for SO-{order.id}", self.commands(reply))
        self.assertEqual(ProductionPlan.objects.filter(sales_order=order).count(), 0)

    def test_questions_change_nothing(self):
        order = self.new_order()
        for question in (f"is SO-{order.id} in production?", f"show invoice for SO-{order.id}",
                         f"why is SO-{order.id} not shipped"):
            res = self.client.post(CHAT_URL, {"message": question, "history": []}, format="json")
            self.assertNotIn("Reply **yes**", res.data["response"], question)

    def test_production_to_quality_using_only_buttons(self):
        order = self.new_order(2)
        done = self.do(f"send SO-{order.id} to production")
        plan = ProductionPlan.objects.get(sales_order=order)
        card = self.say(plan.plan_number)
        convert = next(c for c in self.commands(card) if c.startswith("create work order"))
        line = self.client.get("/api/production/lines/").data
        line = (line["results"] if isinstance(line, dict) else line)[0]["name"]
        self.do(f"{convert} on {line}")
        work = ProductionOrder.objects.get(production_plan=plan)
        for _ in range(3):
            status = ProductionOrder.objects.get(pk=work.pk).status
            if status in ("approved", "scheduled", "pending_approval", "draft"):
                step = next(c for c in self.commands(self.say(work.order_number))
                            if c.startswith(("approve", "start")))
                done = self.do(step)
        self.assertEqual(ProductionOrder.objects.get(pk=work.pk).status, "running", done["response"])
        done = self.do(f"report output 1 on {work.order_number}")
        check = QualityCheck.objects.get(production_order=work, status="pending")
        self.assertIn(f"QC {check.id}", self.commands(self.say(work.order_number)))
        self.do(f"pass QC {check.id}")
        self.assertEqual(QualityCheck.objects.get(pk=check.pk).status, "approved")

    def test_a_whole_dispatch(self):
        order = SalesOrder.objects.get(
            customer__company=self.company, customer__name="Stride Performance Lab")
        dispatch = Dispatch.objects.get(sales_order=order)
        seen = []
        for _ in range(6):
            dispatch.refresh_from_db()
            if dispatch.status in ("dispatched", "delivered"):
                break
            card = self.say(dispatch.dispatch_number)
            self.assertTrue(self.commands(card), f"{dispatch.dispatch_number} {dispatch.status}: {card['response']}")
            step = self.commands(card)[0]
            seen.append(dispatch.status)
            self.do(step)
        dispatch.refresh_from_db()
        self.assertEqual(dispatch.status, "dispatched", seen)
        invoice = Invoice.objects.get(sales_order=order)
        self.do(f"record payment 100 for INV-{invoice.id}")
        invoice.refresh_from_db()
        self.assertEqual(invoice.amount_paid, 100)

    def test_a_return(self):
        rma = ReturnAuthorization.objects.get(status="received")
        self.do(f"inspect {rma.rma_number}")
        self.do(f"replace {rma.rma_number}")
        rma.refresh_from_db()
        self.assertEqual(rma.status, "replaced")

    def test_the_api_decides_what_is_allowed(self):
        order = self.new_order()
        self.say(f"confirm SO-{order.id}")
        refused = self.say("yes")
        self.assertIn("cannot be confirmed", refused["response"])
        self.assertTrue(self.commands(refused))

        quality = User.objects.get(username="lena.quality@biosole")
        self.client.force_authenticate(quality)
        self.history = []
        asked = self.say(f"send SO-{order.id} to production")
        self.assertNotIn("Reply **yes**", asked["response"])
        self.assertFalse(ProductionPlan.objects.filter(sales_order=order).exists())

    def test_other_companies_records_are_invisible(self):
        order = self.new_order()
        other = make_company_on_plan("Elsewhere", "premium_ai")
        self.client.force_authenticate(make_user(other, "admin@elsewhere"))
        self.history = []
        reply = self.say(f"send SO-{order.id} to production")
        self.assertIn("found no", reply["response"])
        self.assertNotIn("Apex", reply["response"])

    def test_listing_offers_records(self):
        reply = self.say("show dispatches")
        self.assertTrue(any(c.startswith("DSP-") for c in self.commands(reply)))

    def test_every_button_parses_back_to_an_action_or_a_card(self):
        for kind in rules_workflow.kinds():
            for record in kind.queryset(self.company)[:5]:
                for step in kind.steps:
                    command = step.command.format(ref=kind.name(record))
                    if step.key in ("receive", "output", "decide", "prepare"):
                        continue
                    found = rules_workflow.find_reference(self.admin, command)
                    self.assertIsNotNone(found, command)
                    self.assertEqual(found[0].key, kind.key, command)
                    matched = next((s for s in found[0].steps if __import__("re").search(s.words, found[2], 2)), None)
                    self.assertIsNotNone(matched, command)
                    self.assertEqual(matched.key, step.key, command)

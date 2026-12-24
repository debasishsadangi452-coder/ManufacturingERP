from datetime import timedelta
from decimal import Decimal
from io import StringIO

from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounting.models import JournalEntry
from accounts.models import User
from core.models import Notification
from fulfillment.models import Dispatch
from sales.models import SalesOrder

from .models import CloudSubscription, Instrument, StockTransfer


class SolinstWorkflowTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        call_command("seed_solinst_workflows", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company
        cls.production = User.objects.get(username="victor.production@solinstdemo")
        cls.instrument = Instrument.objects.get(company=cls.company, hardware_serial__serial__endswith="-8841")
        cls.order = SalesOrder.objects.get(customer__company=cls.company, customer_order_reference="SOLINST-ROUTING-DEMO")

    def setUp(self):
        self.api = APIClient()
        self.api.force_authenticate(self.admin)

    def post(self, path, data, expected=201):
        response = self.api.post("/api/solinst/" + path, data, format="json")
        self.assertEqual(response.status_code, expected, response.content)
        return response.json()

    def test_control_tower_entity_and_currency(self):
        result = self.api.get("/api/solinst/control-tower/", {"currency": "GBP"})
        self.assertEqual(result.status_code, 200, result.content)
        self.assertIn("Solinst UK", result.json()["entities"])
        self.assertEqual(result.json()["currency"], "GBP")
        self.assertTrue(result.json()["demand"])
        self.assertTrue(result.json()["transitions"][0]["reserved"])
        single = self.api.get("/api/solinst/control-tower/", {"entity": "Solinst UK"})
        self.assertEqual(single.json()["columns"], ["Solinst UK"])
        self.api.force_authenticate(self.production)
        self.assertEqual(self.api.get("/api/solinst/control-tower/").status_code, 403)

    def test_config_quote_to_order_uses_hardware_and_records_subscription_offer(self):
        inputs = {"sonde": "Manta+ 30", "sensors": ["Fluorometer"], "cable_m": 150,
                  "quantity": 2, "telemetry": True, "cloud": True}
        preview = self.post("quote-config/", inputs, 200)
        self.assertTrue(preview["valid"])
        self.assertGreater(preview["weight_kg"], 0)
        self.assertFalse(self.post("quote-config/", {**inputs, "telemetry": False}, 200)["valid"])
        quote = self.post("quote-config/draft/", {**inputs, "customer": self.order.customer_id})
        self.assertEqual(self.api.get(f"/api/documents/quotation/{quote['id']}/").status_code, 200)
        converted = self.post(f"quote-config/draft/{quote['id']}/convert/", {}, 200)
        order = SalesOrder.objects.get(pk=converted["order_id"])
        self.assertEqual(order.status, "pending_approval")
        self.assertEqual(order.salesorderitem_set.count(), 1)
        self.assertIn("Cloud and SIM", order.custom_specifications)
        self.assertEqual(self.post(f"quote-config/draft/{quote['id']}/convert/", {}, 200)["order_id"], order.pk)

    def test_routing_simulates_and_applies_without_shipping(self):
        path = f"routing/{self.order.pk}/"
        result = self.post(path, {"destination": "california"}, 200)
        self.assertFalse(result["unallocated"])
        self.assertGreaterEqual(len({row["warehouse_id"] for row in result["allocations"]}), 2)
        outage = self.post(path, {"destination": "california", "excluded_site": "AUS-EU"}, 200)
        self.assertFalse(any(row["site"] == "AUS-EU" for row in outage["allocations"]))
        self.assertNotEqual(result["allocations"], outage["allocations"])
        result = self.post(path, {"destination": "california", "apply": True})
        self.assertTrue(result["dispatches"])
        self.assertFalse(Dispatch.objects.filter(pk__in=result["dispatches"]).exclude(status="picking").exists())
        self.post(path, {"destination": "california", "apply": True}, 400)

    def test_build_registration_and_calibration_are_retry_safe(self):
        order = self.instrument.hardware_serial.production_order
        lot = order.lots.get(batch_number="DEMO-LL6-CAL")
        payload = {"lot": lot.pk, "firmware": "3.14"}
        result = self.post(f"build/{order.pk}/", payload, 200)
        self.assertTrue(result["components"][0]["lots"])
        self.assertEqual(len(result["devices"]), 3)
        self.assertEqual(result["devices"], self.post(f"build/{order.pk}/", payload, 200)["devices"])
        target = next(row["id"] for row in result["devices"] if row["id"] != self.instrument.id)
        payload = {"result": "pass", "due_on": (timezone.localdate() + timedelta(days=365)).isoformat(),
                   "measurements": [{"reference": "25.00", "measured": "25.01"}]}
        certificate = self.post(f"instruments/{target}/calibration/", payload)
        self.assertEqual(certificate, self.post(f"instruments/{target}/calibration/", payload))
        report = self.api.get(f"/api/solinst/certificates/{certificate['id']}/")
        self.assertContains(report, certificate["number"])
        self.assertContains(report, "25.010")

    def test_combined_billing_uses_tax_and_posts_once(self):
        subscription = CloudSubscription.objects.get(company=self.company, sim_id="DEMO-SIM-8841")
        hardware = SalesOrder.objects.get(customer=subscription.customer, customer_order_reference="SOLINST-CLOUD-HARDWARE")
        payload = {"period_start": subscription.renews_on.isoformat(), "hardware_order": hardware.pk, "freight": "25"}
        path = f"billing/plans/{subscription.pk}/invoice/"
        result = self.post(path, payload)
        self.assertEqual(result, self.post(path, payload))
        bill = subscription.bills.select_related("invoice").get()
        self.assertEqual(bill.deferred_amount, Decimal("360"))
        self.assertEqual(bill.invoice.lines.count(), 3)
        self.assertGreater(bill.invoice.tax_amount, 0)
        entry = JournalEntry.objects.get(company=self.company, source_module="sales.invoice", source_id=result["invoice"])
        self.assertEqual(entry.status, "posted")
        self.assertEqual(sum(row.credit for row in entry.lines.all()), sum(row.debit for row in entry.lines.all()))
        self.assertTrue(entry.lines.filter(account__name="Deferred Cloud Subscription Revenue").exists())
        status = self.api.get("/api/solinst/billing/")
        self.assertEqual(status.status_code, 200, status.content)
        self.assertTrue(status.json()["bills"][0]["ledger"]["lines"])

    def test_intercompany_clearing_is_idempotent(self):
        transfer = StockTransfer.objects.filter(company=self.company, transfer_price__isnull=False).first()
        path = f"billing/transfers/{transfer.pk}/post/"
        journal = self.post(path, {}, 200)
        self.assertEqual(journal, self.post(path, {}, 200))
        self.assertEqual(len(journal["lines"]), 4)
        self.assertEqual(sum(Decimal(line["debit"]) for line in journal["lines"]),
                         sum(Decimal(line["credit"]) for line in journal["lines"]))

    def test_due_processing_sends_internal_reminders_and_only_one_invoice_per_period(self):
        result = self.post("billing/process/", {}, 200)
        self.assertEqual(result["errors"], [])
        self.assertEqual(result["invoices"], 1)
        self.assertGreaterEqual(result["reminders"], 1)
        repeated = self.post("billing/process/", {}, 200)
        self.assertEqual(repeated["invoices"], 0)
        self.assertEqual(repeated["reminders"], 0)
        self.assertTrue(Notification.objects.filter(company=self.company, recipient_role="finance",
                                                     related_type__startswith="solinst.cloud.").exists())

    def test_service_connects_repair_lookup_quotes_and_manual(self):
        path = f"service/{self.instrument.pk}/"
        result = self.post(path, {"tag": "Pressure sensor drift", "notes": "Bench check"})
        repair = result["repairs"][0]
        found = self.api.get("/api/solinst/service/lookup/", {"q": repair["number"]})
        self.assertEqual(found.status_code, 200, found.content)
        self.assertEqual(found.json()[0]["serial"], self.instrument.serial)
        self.assertTrue(any(row["event"] == "Shipped" for row in result["events"]))
        document = path + f"repairs/{repair['id']}/document/"
        quote = self.post(document, {"action": "quote", "charge": "200"}, 200)
        replacement = self.post(document, {"action": "replacement"}, 200)
        self.assertEqual(SalesOrder.objects.get(pk=replacement["id"]).total_amount, 0)
        self.assertEqual(self.api.get(f"/api/documents/quotation/{quote['id']}/").status_code, 200)
        hits = self.post("service/manual/", {"question": "Levelogger 6 barometric compensation"}, 200)
        self.assertTrue(any(row.get("url", "").startswith("https://www.solinst.com/") for row in hits["answers"]))

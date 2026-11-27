from decimal import Decimal
from io import StringIO

from django.core.management import call_command
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.models import Company, User
from hardware import documents
from hardware.models import ReturnAuthorization, SerialNumber, SerialRule
from insights.traceability import trace
from inventory.lots import create_finished_lot, trace_forward
from inventory.models import BOM, Batch, Item, LotConsumption, Stock
from production.execution import create_rework_order
from production.models import ProductionOrder, ProductionOutput
from quality.models import QualityCheck
from quality.services import decide
from sales.models import Invoice, SalesOrder


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class BioSoleDemoTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_biosole_demo", password="pw-for-tests-1", stdout=StringIO())
        cls.company = Company.objects.get(slug="biosole")
        cls.admin = User.objects.get(username="admin@biosole")
        cls.year = timezone.localdate().year

    def item(self, sku):
        return Item.objects.get(company=self.company, sku=sku)

    def on_hand(self, sku):
        return sum(s.quantity for s in Stock.objects.filter(item=self.item(sku)))

    def invoice(self, name):
        return Invoice.objects.get(company=self.company, customer__name=name)

    def rolled_up(self, item, factor=1, out=None):
        out = {} if out is None else out
        for line in BOM.objects.get(finished_good=item).lines.all():
            part = line.raw_material
            if part.category == "intermediate":
                self.rolled_up(part, factor * line.quantity, out)
            else:
                out[part.sku] = out.get(part.sku, 0) + factor * line.quantity
        return out

    def test_recipes_match_the_brief(self):
        electronics = {f"RM-{s}": 2 for s in ("SENS-01", "MCU-02", "BLE-03", "BAT-04", "COIL-05")}
        kit = {"RM-PAD-ASM": 1, "RM-CBL-USBC": 1}
        standard = {**electronics, **kit, "RM-FOAM-STD": 2, "RM-FAB-01": 2, "RM-SIL-01": 50, "RM-PKG-RET": 1}
        heavy = {**electronics, **kit, "RM-FOAM-HD": 2, "RM-FAB-01": 2, "RM-SIL-01": 60}
        expected = {
            "FG-BS-M-STD": standard, "FG-BS-W-STD": standard,
            "FG-BS-SPT-HD": {**heavy, "RM-PKG-RET": 1},
            "FG-BS-ENT-HD": {**heavy, "RM-PKG-BLK": 1},
            "FG-BS-CHGPAD": {**kit, "RM-PKG-BLK": 1},
        }
        for sku, recipe in expected.items():
            self.assertEqual(self.rolled_up(self.item(sku)), recipe, sku)

    def test_work_orders_serials_and_low_stock(self):
        ent = list(SerialNumber.objects.filter(item=self.item("FG-BS-ENT-HD")).order_by("serial"))
        self.assertEqual(len(ent), 500)
        self.assertEqual(ent[0].serial, f"BS-{self.year}-ENT-0001")
        self.assertEqual(ent[-1].serial, f"BS-{self.year}-ENT-0500")
        order = ent[0].production_order
        self.assertEqual((order.status, order.qa_status, order.quantity), ("completed", "passed", 500))
        running = ProductionOrder.objects.get(recipe__product=self.item("FG-BS-M-STD"))
        self.assertEqual((running.status, running.quantity), ("running", 200))
        self.assertEqual(self.on_hand("RM-MCU-02"), 80)
        self.assertLess(self.on_hand("RM-MCU-02"), self.item("RM-MCU-02").reorder_point)
        self.assertFalse(SerialNumber.objects.filter(item=self.item("FG-BS-CHGPAD")).exists())

    def test_sales_orders_shipping_and_serial_assignment(self):
        apex = SalesOrder.objects.get(customer__name="Apex Logistics Corp")
        self.assertEqual((apex.status, apex.total_amount), ("delivered", Decimal("43750.00")))
        invoice = self.invoice("Apex Logistics Corp")
        self.assertEqual(invoice.total_amount, Decimal("43750.00"))
        self.assertEqual((invoice.due_date - invoice.invoice_date).days, 30)
        # 250 shipped plus one warranty replacement.
        self.assertEqual(apex.serials.count(), 251)
        stride = SalesOrder.objects.get(customer__name="Stride Performance Lab")
        self.assertEqual(stride.salesorderitem_set.get().quantity, 40)
        self.assertEqual(stride.status, "confirmed")

    def test_french_euro_invoice_and_other_languages(self):
        invoice = self.invoice("Camille Laurent")
        data = documents.invoice_data(invoice)
        self.assertEqual((data["currency"], data["language"], data["total"]), ("EUR", "fr", Decimal("218.00")))
        self.assertEqual(data["balance"], Decimal("0.00"))
        html = documents.invoice_html(invoice)
        for text in ("Facture", "218,00 €", f"BS-{self.year}-W-0001", "Boîte de vente"):
            self.assertIn(text, html)
        self.assertIn("Factura", documents.invoice_html(invoice, "es"))
        self.assertIn("Invoice", documents.invoice_html(invoice, "en"))

    def test_returns(self):
        done = ReturnAuthorization.objects.get(status="replaced")
        self.assertTrue(done.under_warranty)
        self.assertEqual(done.serial.status, "returned")
        self.assertEqual(done.replacement_serial.status, "shipped")
        self.assertEqual(done.replacement_serial.warranty_expires, done.serial.warranty_expires)
        self.assertEqual(self.on_hand("FG-BS-ENT-HD"), 249)

    def test_replacement_is_traced_but_not_invoiced(self):
        done = ReturnAuthorization.objects.get(status="replaced")
        unit = done.replacement_serial
        invoice = self.invoice("Apex Logistics Corp")
        listed = documents.invoice_data(invoice)["lines"][0]["serials"]
        self.assertEqual(len(listed), 250)
        self.assertIn(done.serial.serial, listed)
        self.assertNotIn(unit.serial, listed)

        raw = LotConsumption.objects.filter(
            production_order=unit.production_order, lot__isnull=False).first().lot
        sent = [s for row in trace_forward(raw) for s in row["shipments"] if s.get("replacement")]
        self.assertEqual([(s["customer"], s["quantity"]) for s in sent], [("Apex Logistics Corp", 1)])
        chain = trace(self.company, "sales_order", unit.sales_order_id)["results"][0]
        dispatch = next(s for s in chain["stages"] if s["key"] == "dispatch")
        self.assertTrue(any(unit.serial in r["label"] for r in dispatch["records"]))

    def produce(self, quantity):
        """A new serialised lot of the charger, waiting for QA."""
        item = self.item("FG-BS-CHGPAD")
        SerialRule.objects.create(company=self.company, item=item, prefix="T-")
        warehouse = Stock.objects.filter(item=item).first().warehouse
        order = ProductionOrder.objects.filter(recipe__product=item).first() or \
            ProductionOrder.objects.filter(recipe__product__company=self.company).first()
        lot = create_finished_lot(item, warehouse, quantity, order, company=self.company)
        check = QualityCheck.objects.create(
            inspection_type="production", production_order=order, lot=lot, item=item, warehouse=warehouse,
            output=ProductionOutput.objects.create(production_order=order, quantity=quantity, lot=lot),
            received_quantity=quantity, status="pending")
        return lot, check

    def numbers(self, lot, status="in_stock"):
        return [int(s[2:]) for s in
                lot.serials.filter(status=status).order_by("serial").values_list("serial", flat=True)]

    def test_partial_qa_rejection_moves_serials(self):
        lot, check = self.produce(10)
        decide(check, {"accepted_quantity": 6, "rejected_quantity": 3, "quarantined_quantity": 1}, self.admin)
        self.assertEqual(self.numbers(lot), [1, 2, 3, 4, 5, 6])
        self.assertEqual(self.numbers(Batch.objects.get(parent=lot, qa_status="rejected"), "scrapped"), [8, 9, 10])
        self.assertEqual(self.numbers(Batch.objects.get(parent=lot, qa_status="quarantine")), [7])
        self.assertEqual(SerialNumber.objects.filter(serial__startswith="T-").count(), 10)

    def test_nothing_accepted_keeps_held_units_alive(self):
        lot, check = self.produce(5)
        decide(check, {"accepted_quantity": 0, "rejected_quantity": 3, "quarantined_quantity": 2}, self.admin)
        self.assertEqual(len(self.numbers(lot, "scrapped")), 3)
        self.assertEqual(len(self.numbers(Batch.objects.get(parent=lot, qa_status="quarantine"))), 2)

    def test_rework_keeps_the_same_serials(self):
        lot, check = self.produce(5)
        decide(check, {"accepted_quantity": 3, "rework_quantity": 2}, self.admin)
        held = Batch.objects.get(parent=lot, qa_status="rework")
        order = create_rework_order(held, self.admin)
        output = create_finished_lot(held.item, held.warehouse, 2, order, company=self.company)
        self.assertEqual(self.numbers(output), [4, 5])
        self.assertEqual(SerialNumber.objects.filter(serial__startswith="T-").count(), 5)

    def test_api(self):
        self.client.force_authenticate(self.admin)
        res = self.client.get("/api/hardware/serials/", {"search": "ENT-0001"})
        self.assertEqual(res.data["count"], 1)
        self.assertEqual(len(self.client.get("/api/hardware/prices/").data["results"]), 21)
        self.assertEqual(len(self.client.get("/api/hardware/invoices/").data["results"]), 2)
        doc = self.client.get(f"/api/hardware/invoices/{self.invoice('Camille Laurent').id}/document/?lang=fr")
        self.assertContains(doc, "Facture")

        shipped = SerialNumber.objects.filter(status="shipped", returns__isnull=True).first()
        res = self.client.post("/api/hardware/returns/", {"serial": shipped.serial, "fault": "battery"})
        self.assertEqual(res.status_code, 201, res.data)
        url = f"/api/hardware/returns/{res.data['id']}/"
        self.assertEqual(self.client.post(url + "replace/").status_code, 400)  # must be inspected first
        for action in ("approve", "receive", "inspect", "replace"):
            res = self.client.post(url + action + "/")
            self.assertEqual(res.status_code, 200, res.data)
        self.assertTrue(res.data["replacement_serial"])

        unshipped = SerialNumber.objects.filter(status="in_stock").first()
        res = self.client.post("/api/hardware/returns/", {"serial": unshipped.serial, "fault": "battery"})
        self.assertEqual(res.status_code, 400)

    def test_other_companies_cannot_see_the_data(self):
        other = Company.objects.create(name="Other Co", slug="otherco")
        user = User.objects.create_user(username="admin@otherco", password="x", role="admin", company=other)
        self.client.force_authenticate(user)
        self.assertEqual(self.client.get("/api/hardware/serials/").data["count"], 0)
        res = self.client.get(f"/api/hardware/invoices/{self.invoice('Camille Laurent').id}/document/")
        self.assertEqual(res.status_code, 404)

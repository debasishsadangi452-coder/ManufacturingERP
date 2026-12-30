from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.db.models import Sum
from django.test import TestCase
from rest_framework.test import APIClient

from accounting.models import JournalEntryLine
from accounts.models import Company, User
from hardware.models import SerialNumber
from inventory.models import Item, Stock
from procurement.models import Vendor
from sales.models import Customer, InboundOrderEmail
from solinst import services
from solinst.management.commands.seed_torontronics_demo import SERVICES
from suite.models import Record


class TorontronicsDemoTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.output = StringIO()
        call_command("seed_torontronics_demo", password="Demo-12345-x", stdout=cls.output)
        cls.admin = User.objects.get(username="admin@torontronicsdemo")
        cls.company = cls.admin.company

    def get(self, path):
        client = APIClient()
        client.force_authenticate(self.admin)
        response = client.get(path)
        self.assertEqual(response.status_code, 200, path)
        return response.json()

    def test_every_website_service_is_sellable_and_documented(self):
        products = Item.objects.filter(company=self.company, category="finished_good")
        articles = Record.objects.filter(company=self.company, kind="article")
        self.assertEqual(len(SERVICES), 7)
        for name, slug, _ in SERVICES:
            self.assertTrue(products.filter(name__startswith=name, selling_price__gt=0).exists(), name)
            self.assertIn(slug, articles.get(title=name).data["source_url"])

    def test_invented_parties_are_marked_as_samples(self):
        for model in (Customer, Vendor):
            names = list(model.objects.filter(company=self.company).values_list("name", flat=True))
            self.assertTrue(names)
            for name in names:
                self.assertIn("(sample)", name)

    def test_books_balance_and_stock_is_never_negative(self):
        sums = JournalEntryLine.objects.filter(company=self.company).aggregate(d=Sum("debit"), c=Sum("credit"))
        self.assertGreater(sums["d"], 0)
        self.assertEqual(sums["d"], sums["c"])
        self.assertFalse(Stock.objects.filter(item__company=self.company, quantity__lt=0).exists())

    def test_finished_units_are_serialised(self):
        serials = SerialNumber.objects.filter(company=self.company)
        self.assertEqual(serials.filter(item__sku="TT-BOXBUILD").count(), 30)
        self.assertEqual(serials.filter(item__sku="TT-SMT-THT").count(), 150)

    def test_sample_rfqs_match_the_intended_products(self):
        expected = {"RFQ: controller boards": ["TT-PCBA-LF", "TT-TESTING"],
                    "Quick-turn prototype and harness": ["TT-PROTO", "TT-HARNESS"]}
        for mail in InboundOrderEmail.objects.filter(company=self.company):
            draft = services.parse_rfq(self.company, mail.raw_body)
            self.assertEqual([line["sku"] for line in draft["lines"]], expected[mail.subject])

    def test_screens_load_and_show_what_needs_attention(self):
        overview = self.get("/api/solinst/overview/")
        self.assertEqual([s["code"] for s in overview["sites"]], ["SCAR"])
        self.assertGreater(overview["totals"]["low_stock"], 0)
        self.assertEqual({r["state"] for r in self.get("/api/solinst/calibration-due/")},
                         {"overdue", "due_soon", "failed"})
        self.assertEqual(len(self.get("/api/solinst/forecast/")["replenishment"]), 5)
        self.get("/api/solinst/executive/")
        self.get("/api/solinst/control-tower/")
        self.get("/api/solinst/mrp/")

    def test_refuses_to_overwrite_and_sits_beside_the_solinst_demo(self):
        with self.assertRaises(CommandError):
            call_command("seed_torontronics_demo", stdout=StringIO())
        before = Item.objects.filter(company=self.company).count()
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        self.assertEqual(Company.objects.filter(slug__in=["solinstdemo", "torontronicsdemo"]).count(), 2)
        self.assertEqual(Item.objects.filter(company=self.company).count(), before)

    def test_replace_rebuilds_the_company(self):
        call_command("seed_torontronics_demo", password="Demo-12345-x", replace=True, stdout=StringIO())
        company = Company.objects.get(slug="torontronicsdemo")
        self.assertNotEqual(company.pk, self.company.pk)
        self.assertEqual(Item.objects.filter(company=company, category="finished_good").count(), 8)

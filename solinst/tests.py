from io import StringIO
from unittest import mock

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from rest_framework.exceptions import ValidationError
from rest_framework.test import APIClient

from accounts.models import User
from inventory.models import Item, Stock
from solinst import services
from solinst.models import Instrument, Site, StockTransfer


class SolinstTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company
        cls.prod = User.objects.get(username="victor.production@solinstdemo")

    def client_for(self, user):
        c = APIClient()
        c.force_authenticate(user)
        return c

    def qty(self, sku, code):
        item = Item.objects.get(company=self.company, sku=sku)
        return services.site_stock(Site.objects.get(company=self.company, code=code)).get(item.id, 0)

    # --- one admin, six factories -------------------------------------------------
    def test_admin_controls_all_six_factories(self):
        data = self.client_for(self.admin).get("/api/solinst/overview/").json()
        self.assertEqual(len(data["sites"]), 6)
        self.assertEqual(data["totals"]["sites"], 6)

    def test_site_restricted_user_sees_one_factory(self):
        data = self.client_for(self.prod).get("/api/solinst/overview/").json()
        self.assertEqual([s["code"] for s in data["sites"]], ["GTN-LL"])
        other = Site.objects.get(company=self.company, code="AUS-EU")
        self.assertEqual(self.client_for(self.prod).get(f"/api/solinst/sites/{other.id}/").status_code, 404)

    def test_every_factory_has_stock_and_a_line(self):
        for site in Site.objects.filter(company=self.company):
            self.assertTrue(site.warehouses.exists() and site.lines.exists(), site.code)

    # --- transfers ----------------------------------------------------------------
    def test_transfer_moves_stock_between_factories(self):
        item = Item.objects.get(company=self.company, sku="BL5")
        gtn, kit = (Site.objects.get(company=self.company, code=c) for c in ("GTN-LL", "KIT-SV"))
        before_src, before_dst = services.site_stock(gtn)[item.id], services.site_stock(kit).get(item.id, 0)
        t = services.request_transfer(self.admin, item, 5, gtn, kit)
        self.assertEqual(services.site_stock(gtn)[item.id], before_src)  # nothing leaves until sent
        services.advance_transfer(self.admin, t, "send")
        self.assertEqual(services.site_stock(gtn)[item.id], before_src - 5)
        self.assertEqual(services.site_stock(kit).get(item.id, 0), before_dst)  # in transit
        services.advance_transfer(self.admin, t, "receive")
        self.assertEqual(services.site_stock(kit)[item.id], before_dst + 5)

    def test_transfer_rules(self):
        item = Item.objects.get(company=self.company, sku="BL5")
        gtn, kit = (Site.objects.get(company=self.company, code=c) for c in ("GTN-LL", "KIT-SV"))
        with self.assertRaises(ValidationError):
            services.request_transfer(self.admin, item, 1, gtn, gtn)
        with self.assertRaises(ValidationError):
            services.request_transfer(self.admin, item, 10 ** 6, gtn, kit)
        t = services.request_transfer(self.admin, item, 1, gtn, kit)
        with self.assertRaises(ValidationError):
            services.advance_transfer(self.admin, t, "receive")  # not sent yet
        services.advance_transfer(self.admin, t, "cancel")
        self.assertEqual(StockTransfer.objects.get(pk=t.pk).status, "cancelled")

    def test_only_operating_roles_can_create_transfers(self):
        sales = User.objects.get(username="priya.sales@solinstdemo")
        r = self.client_for(sales).post("/api/solinst/transfers/", {"item": 1, "quantity": 1,
                                                                     "from_site": 1, "to_site": 2}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_seed_pcb_transfer_arrived(self):
        self.assertGreater(self.qty("SA-PCBA-01", "GTN-LL"), 0)
        self.assertEqual(StockTransfer.objects.filter(company=self.company, status="in_transit").count(), 1)

    # --- calibration and traceability -------------------------------------------------
    def test_calibration_due_and_recall_scope(self):
        serials = {r["serial"]: r for r in services.calibration_due(self.company)}
        self.assertTrue(any(r["state"] == "failed" for r in serials.values()))
        bad = Instrument.objects.get(company=self.company, serial="LL5-M10-260006")
        trace = services.trace_instrument(bad)
        self.assertEqual(trace["calibration_state"], "failed")
        self.assertEqual(trace["built_at"]["code"], "GTN-LL")
        self.assertTrue(trace["same_batch_units"])  # recall scope = units sharing the transducer batch

    # --- field analytics ----------------------------------------------------------------
    def test_spike_and_stuck_sensor_detected(self):
        normal, spike, stuck = (Instrument.objects.get(company=self.company, serial=s) for s in
                                ("LL5-M10-260001", "LL5-M10-260002", "LL5-M10-260003"))
        self.assertEqual(services.detect_anomalies(normal)["anomalies"], [])
        self.assertTrue(any(a["kind"] == "spike" for a in services.detect_anomalies(spike)["anomalies"]))
        self.assertTrue(services.detect_anomalies(stuck)["possible_faults"])
        self.assertEqual(services.monitoring_report(normal)["trend"], "falling")
        self.assertEqual(len(services.predict_levels(normal)["forecast"]), 3)

    # --- forecasting ---------------------------------------------------------------------
    def test_forecast_follows_the_field_season(self):
        item = Item.objects.get(company=self.company, sku="LL5-M10")
        f = services.seasonal_forecast(self.company, item, 12)["months"]
        by_month = {m["month"].month: m["units"] for m in f}
        self.assertGreater(by_month[6], 2 * by_month[12])
        advice = services.replenishment_advice(self.admin)
        self.assertTrue(advice and all("action" in a for a in advice))

    def test_executive_summary_is_admin_or_finance_only(self):
        self.assertEqual(self.client_for(self.admin).get("/api/solinst/executive/").status_code, 200)
        self.assertEqual(self.client_for(self.prod).get("/api/solinst/executive/").status_code, 403)

    # --- configure-to-order and RFQ -------------------------------------------------------
    def test_configurator_validates_compatibility(self):
        ok = services.configure_quote("Manta+ 30", ["pH", "Dissolved Oxygen (optical)"], 20, 2)
        self.assertTrue(ok["valid"])
        self.assertEqual(ok["unit_price"], 4350 + 395 + 1180 + 150)
        self.assertEqual(ok["total"], ok["unit_price"] * 2)
        bad = services.configure_quote("Manta+ 20", ["pH", "ORP", "Turbidity", "Chlorophyll a", "Nitrate"], 500)
        self.assertFalse(bad["valid"])
        self.assertEqual(len(bad["problems"]), 2)  # too many ports, cable too long
        clash = services.configure_quote("Manta+ 35", ["Ammonium", "Chloride"], 10)
        self.assertIn("interfere", clash["problems"][0])
        with self.assertRaises(ValidationError):
            services.configure_quote("Nope", [], 5)

    def test_rfq_parsing_drafts_a_quote(self):
        out = services.parse_rfq(self.company, "10 x Levelogger 5 M10\n3 Eureka Manta+ 20 Sonde\nsomething odd")
        self.assertEqual([l["sku"] for l in out["lines"]], ["LL5-M10", "MANTA20"])
        self.assertEqual(out["total"], 10 * 590 + 3 * 2950)
        self.assertEqual(out["unmatched"], ["something odd"])
        self.assertIn("approval", out["status"])


class SchemaGuardTests(TestCase):
    def run_command(self, schema, vendor="postgresql"):
        with override_settings(DB_SCHEMA=schema), mock.patch("core.management.commands.ensure_schema.connections") as conns:
            conn = conns.__getitem__.return_value
            conn.vendor = vendor
            call_command("ensure_schema", stdout=StringIO())
            return conn

    def test_refuses_public_and_system_schemas(self):
        for bad in ("public", "information_schema", "pg_catalog", "Solinst; DROP", ""):
            with self.assertRaises(CommandError, msg=bad):
                self.run_command(bad)

    def test_creates_the_schema_idempotently(self):
        conn = self.run_command("solinst")
        sql = conn.cursor.return_value.__enter__.return_value.execute.call_args[0][0]
        self.assertEqual(sql, 'CREATE SCHEMA IF NOT EXISTS "solinst"')

    def test_noop_on_sqlite(self):
        conn = self.run_command("solinst", vendor="sqlite")
        conn.cursor.assert_not_called()

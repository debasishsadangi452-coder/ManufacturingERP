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


class ManageFactoryTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")

    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(self.admin)

    def site(self, code):
        return Site.objects.get(company=self.admin.company, code=code)

    def new(self, **over):
        return {"code": "uk-01", "name": "Solinst UK", "entity": "Solinst UK", "city": "Fareham",
                "country": "United Kingdom", **over}

    def test_admin_adds_a_factory_ready_to_use(self):
        r = self.client.post("/api/solinst/sites/", self.new(), format="json")
        self.assertEqual(r.status_code, 201, r.content)
        site = self.site("UK-01")
        self.assertEqual((site.warehouses.count(), site.lines.count()), (2, 1))
        self.assertEqual(len(self.client.get("/api/solinst/overview/").json()["sites"]), 7)

    def test_admin_renames_a_factory_everywhere(self):
        site = self.site("GTN-LL")
        r = self.client.patch(f"/api/solinst/sites/{site.id}/",
                              {"code": "GEO", "name": "Georgetown Main", "city": "Acton"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        site.refresh_from_db()
        self.assertEqual((site.code, site.name), ("GEO", "Georgetown Main"))
        self.assertTrue(all(w.name.startswith("GEO ") and w.location == "Acton" for w in site.warehouses.all()))
        from workforce.models import Department
        self.assertTrue(Department.objects.filter(code="GEO", name="Georgetown Main").exists())

    def test_bad_values_are_rejected(self):
        for bad in (self.new(code="GTN-LL"), self.new(name=""), self.new(code="a b"), self.new(city="x" * 81), {}):
            self.assertEqual(self.client.post("/api/solinst/sites/", bad, format="json").status_code, 400, bad)

    def test_close_and_reopen(self):
        busy, quiet = self.site("GTN-MT"), self.site("HAL-EL")  # GTN-MT has a transfer on the road
        self.assertEqual(self.client.post(f"/api/solinst/sites/{busy.id}/status/", {"active": False},
                                          format="json").status_code, 400)
        url = f"/api/solinst/sites/{quiet.id}/status/"
        self.assertEqual(self.client.post(url, {"active": False}, format="json").status_code, 200)
        data = self.client.get("/api/solinst/overview/").json()
        self.assertEqual((len(data["sites"]), [s["code"] for s in data["closed"]]), (5, ["HAL-EL"]))
        self.assertEqual(self.client.post(url, {"active": True}, format="json").status_code, 200)
        self.assertEqual(len(self.client.get("/api/solinst/overview/").json()["sites"]), 6)

    def test_only_admin_can_change_factories(self):
        self.client.force_authenticate(User.objects.get(username="victor.production@solinstdemo"))
        site = self.site("GTN-LL")
        self.assertEqual(self.client.post("/api/solinst/sites/", self.new(), format="json").status_code, 403)
        self.assertEqual(self.client.patch(f"/api/solinst/sites/{site.id}/", {"name": "x"}, format="json").status_code, 403)
        self.assertEqual(self.client.post(f"/api/solinst/sites/{site.id}/status/", {"active": False},
                                          format="json").status_code, 403)


class PlanningAndOrdersTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company

    def api(self, user=None):
        c = APIClient()
        c.force_authenticate(user or self.admin)
        return c

    def customer(self):
        from sales.models import Customer
        return Customer.objects.filter(company=self.company).first()

    def test_quote_becomes_order_awaiting_approval(self):
        r = self.api().post("/api/solinst/quote-config/order/", {
            "customer": self.customer().id, "sonde": "Manta+ 20", "sensors": ["pH"], "cable_m": 10, "quantity": 2},
            format="json")
        self.assertEqual(r.status_code, 201, r.content)
        from sales.models import SalesOrder
        so = SalesOrder.objects.get(pk=r.json()["order_id"])
        self.assertEqual(so.status, "pending_approval")
        self.assertEqual(so.salesorderitem_set.count(), 1)

    def test_invalid_quote_is_refused_and_creates_nothing(self):
        from sales.models import SalesOrder
        before = SalesOrder.objects.count()
        r = self.api().post("/api/solinst/quote-config/order/", {
            "customer": self.customer().id, "sonde": "No such sonde", "sensors": [], "cable_m": 1, "quantity": 1},
            format="json")
        self.assertEqual(r.status_code, 400)
        self.assertEqual(SalesOrder.objects.count(), before)

    def test_rfq_text_becomes_order(self):
        r = self.api().post("/api/solinst/rfq/order/", {
            "customer": self.customer().id, "text": "5 x Levelogger 5 M10"}, format="json")
        self.assertEqual(r.status_code, 201, r.content)

    def test_seeded_rfq_emails_match_both_products(self):
        response = self.api().get("/api/solinst/rfq/emails/")
        self.assertEqual(response.status_code, 200)
        emails = {row["sender"]: row["body"] for row in response.json()}
        for sender, expected_skus in (
            ("buyer@boreal-consulting.example", ["LL5-M10", "BL5"]),
            ("procurement@hydro-prairie.example", ["MANTA20", "M101-30"]),
        ):
            with self.subTest(sender=sender):
                draft = self.api().post("/api/solinst/rfq/", {"text": emails[sender]}, format="json")
                self.assertEqual(draft.status_code, 200, draft.content)
                self.assertEqual([line["sku"] for line in draft.json()["lines"]], expected_skus)

    def test_requisition_is_a_draft(self):
        r = self.api().post("/api/solinst/supplier-risk/requisition/", {}, format="json")
        self.assertIn(r.status_code, (200, 201), r.content)

    def test_capacity_flags_and_entity_views(self):
        from solinst import planning
        call_command("seed_solinst_suite", stdout=StringIO())
        rows = planning.capacity_check(self.company)
        self.assertTrue(rows)
        self.assertTrue(any(r["advice"] != "Within capacity" for r in rows))
        self.assertGreaterEqual(len(planning.entity_margins(self.company)), 2)
        self.assertTrue(planning.intercompany(self.company))

    def test_seed_extras_are_idempotent(self):
        from production.models import ProductionOrder
        call_command("seed_solinst_suite", stdout=StringIO())
        n = ProductionOrder.objects.count()
        call_command("seed_solinst_suite", stdout=StringIO())
        self.assertEqual(ProductionOrder.objects.count(), n)

    def test_printable_report(self):
        ins = Instrument.objects.filter(company=self.company, serial="LL5-M10-260002").first()
        r = self.api().get(f"/api/solinst/instruments/{ins.id}/report/")
        self.assertEqual(r.status_code, 200)
        self.assertIn("LL5-M10-260002", r.content.decode())

    def test_chat_answers_new_questions(self):
        from ai_assistant import rules
        for q in ("which calibrations are overdue", "show me the factories", "supplier risk",
                  "line capacity", "intercompany", "margin by entity"):
            out = rules.answer(self.admin, q)
            self.assertIsNotNone(out, q)
        call_command("seed_solinst_suite", stdout=StringIO())
        self.assertIn("Intercompany", rules.answer(self.admin, "intercompany")["response"])

    def test_chat_finance_rules_deny_store_role(self):
        from ai_assistant import rules
        store = User.objects.filter(company=self.company, role="store").first()
        if store:
            out = rules.answer(store, "executive summary")
            self.assertNotIn("What needs attention", out["response"])


class InforParityTests(TestCase):
    """MRP, available-to-promise, ABC, fixed assets and quality actions."""

    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company

    def api(self, user=None):
        c = APIClient()
        c.force_authenticate(user or self.admin)
        return c

    def test_mrp_explodes_bom_and_nets_stock(self):
        from solinst import mrp
        from sales.models import Customer, SalesOrder, SalesOrderItem
        item = Item.objects.filter(company=self.company, category="finished_good", bom__isnull=False).first()
        self.assertIsNotNone(item)
        before = {r["item_id"]: r["net"] for r in mrp.mrp(self.company)}
        so = SalesOrder.objects.create(customer=Customer.objects.filter(company=self.company).first(), status="confirmed")
        SalesOrderItem.objects.create(sales_order=so, item=item, quantity=5000, unit_price=1)
        after = {r["item_id"]: r for r in mrp.mrp(self.company)}
        self.assertEqual(after[item.id]["action"], "Make")
        self.assertGreater(after[item.id]["net"], 4000)
        grew = [i for i, r in after.items() if i != item.id and r["net"] > before.get(i, 0)]
        self.assertTrue(grew, "components of the product should be needed")

    def test_mrp_is_read_only_and_role_checked(self):
        self.assertEqual(self.api().get("/api/solinst/mrp/").status_code, 200)
        sales = User.objects.filter(company=self.company, role="sales").first()
        if sales:
            self.assertEqual(self.api(sales).get("/api/solinst/mrp/").status_code, 403)

    def test_mrp_requisition_is_a_draft(self):
        from solinst import mrp
        if not any(r["action"] == "Buy" for r in mrp.mrp(self.company)):
            self.skipTest("demo has nothing to buy")
        r = self.api().post("/api/solinst/mrp/", {}, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()["status"], "draft")

    def test_atp(self):
        item = Item.objects.filter(company=self.company, category="finished_good").first()
        ok = self.api().get(f"/api/solinst/atp/?item={item.id}&quantity=1").json()
        self.assertIn("by_site", ok)
        huge = self.api().get(f"/api/solinst/atp/?item={item.id}&quantity=99999999").json()
        self.assertFalse(huge["can_promise_now"])
        self.assertEqual(self.api().get(f"/api/solinst/atp/?item={item.id}&quantity=abc").status_code, 400)
        self.assertEqual(self.api().get("/api/solinst/atp/?item=0").status_code, 404)

    def test_abc_classes_cover_all_value(self):
        from solinst import mrp
        rows = mrp.abc_analysis(self.company)
        self.assertTrue(rows)
        self.assertEqual(rows[0]["class"], "A")
        self.assertAlmostEqual(sum(r["share_pct"] for r in rows), 100, delta=1)

    def test_assets_and_quality_actions(self):
        from suite import services as suite
        call_command("seed_solinst_suite", stdout=StringIO())
        assets = suite.fixed_assets(self.company)
        self.assertEqual(len(assets), 4)
        for a in assets:
            self.assertAlmostEqual(a["cost"], a["depreciated"] + a["net_book_value"], places=1)
            self.assertGreaterEqual(a["net_book_value"], 0)
        actions = suite.quality_actions(self.company)
        self.assertTrue(actions[0]["overdue"])
        call_command("seed_solinst_suite", stdout=StringIO())
        self.assertEqual(len(suite.fixed_assets(self.company)), 4)  # idempotent

    def test_insights_shows_new_sections_by_role(self):
        call_command("seed_solinst_suite", stdout=StringIO())
        data = self.api().get("/api/suite/insights/").json()
        for key in ("mrp", "abc", "fixed_assets", "quality_actions", "capacity"):
            self.assertIn(key, data)
        sales = User.objects.filter(company=self.company, role="sales").first()
        if sales:
            self.assertNotIn("fixed_assets", self.api(sales).get("/api/suite/insights/").json())

    def test_chat_new_rules(self):
        from ai_assistant import rules
        call_command("seed_solinst_suite", stdout=StringIO())
        for q in ("run mrp", "show fixed assets", "open ncrs", "abc analysis"):
            self.assertIsNotNone(rules.answer(self.admin, q), q)
        item = Item.objects.filter(company=self.company, category="finished_good").first()
        out = rules.answer(self.admin, f"can we promise 1 {item.name}")
        self.assertIsNotNone(out)


class FactorySelectorTests(TestCase):
    """The admin's X-Factory header narrows the view to one factory, for admins only."""

    @classmethod
    def setUpTestData(cls):
        call_command("seed_solinst_demo", password="Demo-12345-x", stdout=StringIO())
        cls.admin = User.objects.get(username="admin@solinstdemo")
        cls.company = cls.admin.company
        cls.prod = User.objects.get(username="victor.production@solinstdemo")

    def call(self, user, path, factory=None, method="get", data=None):
        from rest_framework_simplejwt.tokens import AccessToken
        c = APIClient()
        extra = {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(user)}"}
        if factory is not None:
            extra["HTTP_X_FACTORY"] = str(factory)
        return getattr(c, method)(path, data, format="json", **extra) if data is not None else getattr(c, method)(path, **extra)

    def site(self, code):
        return Site.objects.get(company=self.company, code=code)

    def test_overview_and_instruments_narrow_to_the_chosen_factory(self):
        aus = self.site("AUS-EU")
        data = self.call(self.admin, "/api/solinst/overview/", aus.id).json()
        self.assertEqual([s["code"] for s in data["sites"]], ["AUS-EU"])
        every = self.call(self.admin, "/api/solinst/overview/").json()
        self.assertEqual(len(every["sites"]), 6)
        rows = self.call(self.admin, "/api/solinst/instruments/", aus.id).json()["results"]
        self.assertTrue(rows)
        self.assertEqual({r["site"] for r in rows}, {"AUS-EU"})

    def test_selector_list_is_never_narrowed(self):
        rows = self.call(self.admin, "/api/solinst/sites/", self.site("AUS-EU").id).json()
        self.assertEqual(len(rows), 6)

    def test_factory_detail_identifies_dashboard_stock_and_work_order_lines(self):
        site = self.site("GTN-LL")
        response = self.call(self.admin, f"/api/solinst/sites/{site.id}/", site.id)
        self.assertEqual(response.status_code, 200)
        detail = response.json()
        self.assertEqual(set(detail["line_ids"]), set(site.lines.values_list("id", flat=True)))
        self.assertEqual({row["item_id"] for row in detail["stock"]}, set(services.site_stock(site)))
        self.assertEqual(detail["skus"], len(detail["stock"]))

    def test_calibration_and_line_load_are_scoped(self):
        call_command("seed_solinst_suite", stdout=StringIO())
        gtn = self.site("GTN-LL")
        cal = self.call(self.admin, "/api/solinst/calibration-due/", gtn.id).json()
        self.assertTrue(all(r["site"] == "GTN-LL" for r in cal))
        lines = self.call(self.admin, "/api/suite/insights/", gtn.id).json()["capacity"]
        self.assertTrue(all(r["site"] == "GTN-LL" for r in lines))

    def test_transfer_between_two_factories_still_works_while_one_is_chosen(self):
        item = Item.objects.filter(company=self.company, category="finished_good").first()
        r = self.call(self.admin, "/api/solinst/transfers/", self.site("GTN-LL").id, "post", {
            "item": item.id, "quantity": 1, "from_site": self.site("GTN-LL").id, "to_site": self.site("KIT-SV").id})
        self.assertEqual(r.status_code, 201, r.content)

    def test_bad_ids_are_ignored_and_never_widen_access(self):
        for bad in ("abc", "999999", "-1"):
            self.assertEqual(len(self.call(self.admin, "/api/solinst/overview/", bad).json()["sites"]), 6, bad)
        # A restricted plant user cannot pick another factory with the header.
        other = self.site("AUS-EU")
        seen = {s["code"] for s in self.call(self.prod, "/api/solinst/overview/", other.id).json()["sites"]}
        self.assertEqual(seen, {s["code"] for s in self.call(self.prod, "/api/solinst/overview/").json()["sites"]})

    def test_closed_factory_choice_is_ignored(self):
        kit = self.site("KIT-SV")
        kit.is_active = False
        kit.save(update_fields=["is_active"])
        self.assertEqual(len(self.call(self.admin, "/api/solinst/overview/", kit.id).json()["sites"]), 5)

    def test_chat_uses_the_chosen_factory(self):
        from ai_assistant import rules
        self.admin._active_site = self.site("AUS-EU")
        out = rules.answer(self.admin, "show me the factories")
        self.assertIn("AUS-EU", out["response"])
        self.assertNotIn("GTN-LL", out["response"])

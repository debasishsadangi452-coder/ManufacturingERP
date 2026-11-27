"""Semi-finished goods can be chosen in the QuickBooks setup wizard and in Inventory."""
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import Company, User
from inventory.models import BOM, BOMLine, Item

CLASSIFY = "/api/inventory/onboarding/classify_items/"
TO_CLASSIFY = "/api/inventory/onboarding/items_to_classify/"


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class SemiFinishedTests(APITestCase):
    def setUp(self):
        self.company = Company.objects.create(name="Crumb Co", slug="crumbco")
        self.admin = User.objects.create_user(username="admin@crumbco", role="admin", company=self.company, password="p")
        self.client.force_authenticate(self.admin)

        def qb_item(name, category, qb_id):
            # As imported from QuickBooks: not yet classified in the ERP.
            return Item.objects.create(company=self.company, name=name, category=category, unit="kg",
                                       quickbooks_id=qb_id)

        self.dough = qb_item("Cookie Dough", "raw_material", "11")
        self.flour = qb_item("Flour", "raw_material", "12")
        self.bag = qb_item("Cookie Bag 12ct", "finished_good", "13")

    def classify(self, *pairs):
        return self.client.post(CLASSIFY, {"classifications": [
            {"item_id": item.id, "classification": kind} for item, kind in pairs]}, format="json")

    # --- QuickBooks setup wizard ------------------------------------------------

    def test_wizard_can_classify_an_item_as_semi_finished(self):
        res = self.classify((self.dough, "intermediate"), (self.flour, "raw_material"), (self.bag, "finished_good"))
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["updated"], 3)
        self.dough.refresh_from_db()
        self.assertEqual((self.dough.category, self.dough.erp_classification), ("intermediate", "intermediate"))
        self.assertIsNotNone(self.dough.classification_completed_at)
        self.assertEqual(res.data["next_status"], "bom_setup")  # nothing left to classify
        self.assertEqual(self.client.get(TO_CLASSIFY).data, [])

    def test_legacy_spelling_is_accepted_and_stored_as_intermediate(self):
        self.classify((self.dough, "semi_finished"))
        self.dough.refresh_from_db()
        self.assertEqual((self.dough.category, self.dough.erp_classification), ("intermediate", "intermediate"))

    def test_unknown_classification_is_ignored(self):
        res = self.classify((self.dough, "bogus"))
        self.assertEqual(res.data["updated"], 0)
        self.dough.refresh_from_db()
        self.assertIsNone(self.dough.erp_classification)

    def test_semi_finished_has_its_own_bom_and_feeds_a_finished_goods_bom(self):
        self.classify((self.dough, "intermediate"), (self.flour, "raw_material"), (self.bag, "finished_good"))
        dough_bom = self.client.post("/api/inventory/bom/", {"finished_good": self.dough.id}, format="json")
        self.assertEqual(dough_bom.status_code, 201, dough_bom.data)
        line = self.client.post(f"/api/inventory/bom/{dough_bom.data['id']}/add_line/",
                                {"raw_material_id": self.flour.id, "quantity": 0.5, "unit": "kg"}, format="json")
        self.assertEqual(line.status_code, 201, line.data)
        bag_bom = self.client.post("/api/inventory/bom/", {"finished_good": self.bag.id}, format="json")
        line = self.client.post(f"/api/inventory/bom/{bag_bom.data['id']}/add_line/",
                                {"raw_material_id": self.dough.id, "quantity": 1, "unit": "kg"}, format="json")
        self.assertEqual(line.status_code, 201, line.data)
        self.assertEqual(line.data["raw_material_category"], "intermediate")

    def test_packaging_items_can_be_added_to_a_bom(self):
        box = Item.objects.create(company=self.company, name="Gift Box", category="packaging", unit="each")
        bom = self.client.post("/api/inventory/bom/", {"finished_good": self.bag.id}, format="json")
        res = self.client.post(f"/api/inventory/bom/{bom.data['id']}/add_line/",
                               {"raw_material_id": box.id, "quantity": 1, "unit": "each"}, format="json")
        self.assertEqual(res.status_code, 201, res.data)

    # --- Inventory: change an existing item's type ---------------------------------

    def patch_category(self, item, category):
        return self.client.patch(f"/api/inventory/items/{item.id}/", {"category": category}, format="json")

    def test_inventory_can_make_an_existing_item_semi_finished(self):
        self.classify((self.dough, "raw_material"))
        res = self.patch_category(self.dough, "intermediate")
        self.assertEqual(res.status_code, 200, res.data)
        self.dough.refresh_from_db()
        self.assertEqual((self.dough.category, self.dough.erp_classification), ("intermediate", "intermediate"))
        self.assertEqual(res.data["procurement_policy"], "Sub-assembly/Manufactured component")

    def test_out_of_scope_items_stay_out_of_scope_when_the_type_changes(self):
        self.classify((self.dough, "out_of_scope"))
        self.patch_category(self.dough, "intermediate")
        self.dough.refresh_from_db()
        self.assertEqual(self.dough.erp_classification, "out_of_scope")

    def test_an_item_with_a_bom_cannot_become_a_material(self):
        bom = BOM.objects.create(finished_good=self.dough)
        BOMLine.objects.create(bom=bom, raw_material=self.flour, quantity=1)
        self.dough.category = "intermediate"
        self.dough.save()
        res = self.patch_category(self.dough, "raw_material")
        self.assertEqual(res.status_code, 400)
        self.assertIn("has a BOM", str(res.data))

    def test_a_component_cannot_become_a_finished_good(self):
        self.dough.category = "intermediate"
        self.dough.save()
        bom = BOM.objects.create(finished_good=self.bag)
        BOMLine.objects.create(bom=bom, raw_material=self.dough, quantity=1)
        res = self.patch_category(self.dough, "finished_good")
        self.assertEqual(res.status_code, 400)
        self.assertIn("component", str(res.data))
        self.dough.refresh_from_db()
        self.assertEqual(self.dough.category, "intermediate")

"""Seed Bio_Sole International Group: a smart-insole hardware manufacturer.

    python manage.py seed_biosole_demo
    python manage.py seed_biosole_demo --password "..." [--replace]

Physical hardware only: no software, subscription or licence products.

Products and recipes follow the brief. The Sport Edition is built in two BOM
levels (a "Sensor Electronics Core" sub-assembly, then the insole pair) whose
rolled-up quantities equal the specified recipe; the other recipes are single
level exactly as specified.

Seeded activity: purchasing and receipts, a completed work order for 500
Enterprise pairs (serials BS-<year>-ENT-0001..0500), an in-progress order for
200 Men's pairs that leaves the MCU low on stock, the three sales orders from
the brief (USD / EUR-French / partner) and two warranty returns.

Safety is that of seed_welding_wire_demo: the command stops if the company
exists unless --replace, which DELETES it first.
"""
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from core.utils import send_notification
from fulfillment import services as fulfilment
from hardware import services as hardware
from hardware.models import (
    CustomerProfile, ExchangeRate, OrderDocument, ProductPrice, ReturnAuthorization, SerialNumber, SerialRule,
)
from inventory.lots import create_finished_lot
from inventory.management.commands.seed_welding_wire_demo import Command as DemoCommand
from inventory.models import BOM, BOMLine, Warehouse
from inventory.services import increase_stock
from procurement.models import Vendor, VendorPriceList
from production import execution
from production.models import ProductionLine, ProductionOrder, Recipe, RecipeIngredient
from quality.models import QualityCheck
from quality.services import decide
from sales.models import Customer, SalesOrder, SalesOrderItem

D = Decimal
YEAR_WARRANTY = 12

# key: (sku, name, unit, uom, unit cost, lead time, vendor, reorder point, received quantity)
MATERIALS = {
    "sens": ("RM-SENS-01", "Flexible Piezoelectric Pressure Sensor Array", "pcs", "each", "6.50", 21, "sensor", 500, 2200),
    "mcu": ("RM-MCU-02", "Ultra-Low-Power Edge AI Microcontroller (MCU)", "pcs", "each", "4.20", 30, "silicon", 600, 1600),
    "ble": ("RM-BLE-03", "BLE (Bluetooth Low Energy) Radio Module", "pcs", "each", "2.10", 14, "silicon", 500, 2200),
    "bat": ("RM-BAT-04", "Thin-Film Rechargeable Lithium-Polymer Battery", "pcs", "each", "3.00", 14, "power", 500, 2200),
    "coil": ("RM-COIL-05", "Inductive Wireless Charging Coil (Internal)", "pcs", "each", "1.15", 10, "sensor", 500, 2200),
    "foam_std": ("RM-FOAM-STD", "Medical-Grade EVA Cushioning Foam Sheet (Die-Cut)", "pcs", "each", "1.80", 7, "footcare", 250, 900),
    "foam_hd": ("RM-FOAM-HD", "High-Density EVA Foam Sheet (Die-Cut, Heavy-Duty)", "pcs", "each", "2.40", 7, "footcare", 250, 1600),
    "fab": ("RM-FAB-01", "Breathable Antimicrobial Top-Cloth Fabric (Die-Cut)", "pcs", "each", "1.10", 7, "footcare", 400, 2300),
    "sil": ("RM-SIL-01", "Protective Flexible Silicone Encapsulation", "g", "g", "0.04", 5, "polymer", 5000, 60000),
    "pad": ("RM-PAD-ASM", "Wireless Charging Pad Assembly (Transmitter + Housing)", "pcs", "each", "5.50", 14, "power", 250, 1200),
    "cable": ("RM-CBL-USBC", "USB-C Power Cable (1m)", "pcs", "each", "0.85", 5, "power", 250, 1200),
    "box": ("RM-PKG-RET", "Retail Packaging Box & Protective Inserts", "pcs", "each", "1.90", 10, "packaging", 200, 700),
    "bag": ("RM-PKG-BLK", "Bulk Enterprise Protective Polybag", "pcs", "each", "0.25", 3, "packaging", 200, 900),
}

VENDORS = {
    # key: (name, email, phone, address, tax id, rating, terms)
    "sensor": ("Nordic Sensor Works", "orders@nordicsensor.example", "+46-8-555-0140",
               "Isafjordsgatan 22, 164 40 Kista, Sweden", "SE556201447701", 4.7, "Net 30"),
    "silicon": ("EdgeSilicon Components", "sales@edgesilicon.example", "+1-408-555-0162",
                "2900 Orchard Pkwy, San Jose, CA 95134", "94-3381207", 4.5, "Net 45"),
    "power": ("VoltCell Power Systems", "orders@voltcell.example", "+886-3-555-0199",
              "18 Science Park Rd, Hsinchu 300, Taiwan", "TW28440917", 4.4, "Net 30"),
    "footcare": ("Atlantic Footcare", "partners@atlanticfootcare.example", "+1-401-555-0128",
                 "75 Mill Street, Warwick, RI 02886", "05-0417762", 4.9, "Net 30"),
    "polymer": ("Polyseal Compounds", "ar@polyseal.example", "+1-330-555-0177",
                "410 Exchange St, Akron, OH 44304", "34-2208815", 4.3, "Net 30"),
    "packaging": ("ParcelCraft Packaging", "orders@parcelcraft.example", "+1-973-555-0111",
                  "220 Frelinghuysen Ave, Newark, NJ 07114", "22-6619034", 4.2, "Net 15"),
}

# key: (sku, name, USD price, serial code, {currency: price})
PRODUCTS = {
    "men": ("FG-BS-M-STD", "Bio_Sole Smart Insole – Men’s (Sizes 8–12)", "199.00", "M", {"EUR": "189.00", "CAD": "269.00"}),
    "women": ("FG-BS-W-STD", "Bio_Sole Smart Insole – Women’s (Sizes 6–10)", "199.00", "W", {"EUR": "189.00", "CAD": "269.00"}),
    "sport": ("FG-BS-SPT-HD", "Bio_Sole Smart Insole – Sport Edition (High-Impact)", "229.00", "SPT", {"EUR": "219.00", "CAD": "309.00"}),
    "ent": ("FG-BS-ENT-HD", "Bio_Sole Smart Insole – Enterprise Workforce Edition", "175.00", "ENT", {"EUR": "165.00", "CAD": "239.00"}),
    "charger": ("FG-BS-CHGPAD", "Bio_Sole Inductive Wireless Charging Pad", "29.00", None, {"EUR": "29.00", "CAD": "39.00"}),
}
SEGMENTS = {"men": ("d2c",), "women": ("d2c",), "sport": ("d2c", "b2b"), "ent": ("b2b",), "charger": ("d2c", "b2b")}
RATES = {"EUR": "1.080000", "CAD": "0.730000"}

ELECTRONICS = [("sens", 2), ("mcu", 2), ("ble", 2), ("bat", 2), ("coil", 2)]
CHARGER_KIT = [("pad", 1), ("cable", 1)]
RECIPES = {
    "men": ELECTRONICS + [("foam_std", 2), ("fab", 2), ("sil", 50)] + CHARGER_KIT + [("box", 1)],
    "women": ELECTRONICS + [("foam_std", 2), ("fab", 2), ("sil", 50)] + CHARGER_KIT + [("box", 1)],
    "ent": ELECTRONICS + [("foam_hd", 2), ("fab", 2), ("sil", 60)] + CHARGER_KIT + [("bag", 1)],
    "charger": CHARGER_KIT + [("bag", 1)],
    # Sport: two levels. "core" holds one insole's electronics, two per pair.
    "core": [(key, 1) for key, _ in ELECTRONICS],
    "sport": [("core", 2), ("foam_hd", 2), ("fab", 2), ("sil", 60)] + CHARGER_KIT + [("box", 1)],
}


class Command(DemoCommand):
    help = "Seed the Bio_Sole International Group smart-insole hardware demo company."

    def add_arguments(self, parser):
        super().add_arguments(parser)
        for action in parser._actions:
            if action.dest == "company":
                action.required, action.default = False, "Bio_Sole International Group"
            elif action.dest == "slug":
                action.default = "biosole"

    def build_history(self):
        company = self.company
        plant = Warehouse.objects.create(company=company, name="Assembly Plant - Components",
                                         location="Warwick, RI", warehouse_type="raw_material")
        fg = Warehouse.objects.create(company=company, name="Finished Hardware Warehouse",
                                      location="Warwick, RI", warehouse_type="finished_goods")
        line = lambda name, capacity: ProductionLine.objects.create(company=company, name=name, capacity=capacity)  # noqa: E731
        electronics = line("SMT & Electronics Sub-assembly", 120)
        insole = line("Insole Lamination & Encapsulation", 60)
        packing = line("Final Test & Packing", 150)

        vendors = self._hw_vendors()
        rm = self._hw_materials(vendors)
        products = self._hw_products()
        recipes = self._hw_recipes(rm, products)
        for key, recipe in recipes.items():
            recipe.default_line = electronics if key == "core" else packing if key == "charger" else insole
            recipe.save(update_fields=["default_line"])
        customers = self._hw_customers()

        # --- Purchasing ----------------------------------------------------------
        for n, vendor_key in enumerate(VENDORS):
            rows = [(rm[k], m[8], m[4]) for k, m in MATERIALS.items() if m[6] == vendor_key]
            po = self._po(vendors[vendor_key], rows, "ordered", 30)
            bill = self._receive(po, plant, 24)
            if n < 3:
                self._pay_bill(bill, bill.total_amount, 8 - n, f"WIRE-{70310 + n}")
        # Replenishment already on order for the component that will run low.
        self.mcu_po = self._po(vendors["silicon"], [(rm["mcu"], 2000, "4.20")], "ordered", 6)

        # --- Opening finished stock (serialised like any other lot) ----------------
        opening = D("0")
        for key, qty in (("women", 60), ("charger", 150)):
            item = products[key]
            increase_stock(item, fg, qty, user=self.users["store"], reference="Opening balance")
            create_finished_lot(item, fg, qty, None, company=company,
                                lot_code=f"OPEN-{item.sku}")
            opening += item.purchase_cost * qty
        self._journal(31, "Opening finished goods inventory",
                      [("1230", str(opening), "0"), ("3010", "0", str(opening))])

        # --- Production ------------------------------------------------------------
        self._build(recipes["core"], 120, electronics, plant, 18)        # level 1
        self._build(recipes["sport"], 60, insole, fg, 16)                # level 2
        self.completed = self._build(recipes["ent"], 500, insole, fg, 12)
        self.running = ProductionOrder.objects.create(
            recipe=recipes["men"], quantity=200, warehouse=fg, line=insole, status="scheduled",
            planned_start=self._at(1, 7), notes="MCU stock falls below reorder point after this issue.",
        )
        execution.start_order(self.running, self.users["production"])
        execution.reserve_materials(self.running, self.users["production"])
        rm["mcu"].refresh_from_db()
        on_hand = sum(s.quantity for s in rm["mcu"].stock_set.all())
        send_notification(
            "store",
            f"Low stock: {rm['mcu'].sku} has {on_hand:g} pcs on hand (reorder point {rm['mcu'].reorder_point:g}). "
            f"PO-{self.mcu_po.id:04d} for 2,000 pcs is open; supplier lead time 30 days.",
            related_id=rm["mcu"].id, related_type="Item", company=company, module="inventory",
        )

        # --- Sales and fulfilment ----------------------------------------------------
        apex = self._sales(customers["apex"], [(products["ent"], 250, "b2b")], 6, "APX-PO-20931",
                           "Bulk shipment, polybagged, palletised.")
        self.dispatch = self._ship_order(apex, "XPO Logistics", "BOL-APX-5521", 4, "3,100 lb gross")
        camille = self._sales(customers["camille"], [(products["women"], 1, "d2c"), (products["charger"], 1, "d2c")],
                              4, "WEB-FR-10482", "Parcel to home address, retail packaging.", source="other")
        parcel = self._ship_order(camille, "Colissimo", "6A00987123", 1, "0.9 kg", auto_paid=True)
        stride = self._sales(customers["stride"], [(products["sport"], 40, "b2b")], 2, "SPL-1187",
                             "Partner order; ship when picked.")
        fulfilment.allocate(stride, user=self.users["sales"])
        open_dispatch = fulfilment.create_dispatch(stride, user=self.users["store"])
        fulfilment.pick(open_dispatch, user=self.users["store"])
        self.invoices = {"apex": self.dispatch.invoice, "camille": parcel.invoice}

        self._hw_returns(apex)

        # --- ERP-only accounting ---------------------------------------------------
        self._journal(32, "Investor capital contribution", [("1010", "600000.00", "0"), ("3010", "0", "600000.00")])
        self._journal(20, "Plant rent", [("6050", "11000.00", "0"), ("1010", "0", "11000.00")])
        self._journal(5, "Outbound freight", [("6030", "1850.00", "0"), ("1010", "0", "1850.00")])
        self._journal(1, "Admin & sales salaries", [("6010", "38000.00", "0"), ("1010", "0", "38000.00")])

    # ------------------------------------------------------------------ catalogue

    def _hw_vendors(self):
        vendors = {}
        for key, (name, email, phone, address, tax_id, rating, terms) in VENDORS.items():
            vendors[key] = Vendor.objects.create(
                company=self.company, name=name, email=email, phone=phone, address=address,
                tax_id=tax_id, rating=rating, payment_terms=terms)
        return vendors

    def _hw_materials(self, vendors):
        rm = {}
        for key, (sku, name, unit, uom, cost, lead, vendor, reorder, _) in MATERIALS.items():
            category = "packaging" if sku.startswith("RM-PKG") else "raw_material"
            item = self._item(name, category, unit, uom, cost, sku=sku)
            item.lead_time_days, item.reorder_point = lead, reorder
            item.safety_stock, item.minimum_order_quantity = reorder / 2, 100
            item.save(update_fields=["lead_time_days", "reorder_point", "safety_stock", "minimum_order_quantity"])
            VendorPriceList.objects.create(vendor=vendors[vendor], item=item, unit_price=D(cost),
                                           min_order_qty=100, lead_time_days=lead)
            rm[key] = item
        return rm

    def _cost(self, key):
        """Rolled-up material cost of one unit of a product or sub-assembly."""
        return sum((self._cost(part) if part in RECIPES else D(MATERIALS[part][4])) * qty
                   for part, qty in RECIPES[key])

    def _hw_products(self):
        company = self.company
        products = {"core": self._item("Sensor Electronics Core (per insole)", "intermediate", "pcs", "each",
                                       str(self._cost("core")), sku="SA-BS-CORE-01")}
        for currency, rate in RATES.items():
            ExchangeRate.objects.create(company=company, currency=currency, usd_per_unit=D(rate))
        for key, (sku, name, usd, code, foreign) in PRODUCTS.items():
            item = self._item(name, "finished_good", "pcs" if key == "charger" else "pair", "each",
                              str(self._cost(key)), usd, sku)
            for segment in SEGMENTS[key]:
                for currency, price in {"USD": usd, **foreign}.items():
                    ProductPrice.objects.create(company=company, item=item, currency=currency,
                                                segment=segment, unit_price=D(price))
            if code:  # the charging pad is lot-tracked only
                SerialRule.objects.create(company=company, item=item, prefix=f"BS-{{year}}-{code}-",
                                          warranty_months=YEAR_WARRANTY)
            products[key] = item
        return products

    def _hw_recipes(self, rm, products):
        parts = {**rm, "core": products["core"]}
        recipes = {}
        for key, lines in RECIPES.items():
            product = products[key]
            recipe = Recipe.objects.create(product=product, batch_size=1)
            bom = BOM.objects.create(finished_good=product, version="1.0", status="active", is_active=True)
            for part, qty in lines:
                item = parts[part]
                RecipeIngredient.objects.create(recipe=recipe, item=item, quantity=qty)
                BOMLine.objects.create(bom=bom, raw_material=item, quantity=qty, unit=item.unit,
                                       unit_of_measure=item.base_unit)
            recipes[key] = recipe
        return recipes

    def _hw_customers(self):
        spec = {
            # key: (name, email, phone, address, terms, segment, currency, language, country, packaging)
            "apex": ("Apex Logistics Corp", "ap@apexlogistics.example", "+1-901-555-0133",
                     "5100 Airways Blvd, Memphis, TN 38116", "Net 30", "b2b", "USD", "en", "United States", "bulk"),
            "camille": ("Camille Laurent", "camille.laurent@mail.example", "+33-4-55-50-01-86",
                        "14 Rue de la République, 69002 Lyon, France", "Paid at checkout", "d2c", "EUR", "fr",
                        "France", "retail"),
            "stride": ("Stride Performance Lab", "orders@strideperformance.example", "+1-303-555-0147",
                       "880 Walnut St, Boulder, CO 80302", "Net 30", "b2b", "USD", "en", "United States", "retail"),
            "maple": ("Maple Workforce Safety", "buying@maplesafety.example", "+1-416-555-0172",
                      "55 King St W, Toronto, ON M5K 1A2", "Net 30", "b2b", "CAD", "en", "Canada", "bulk"),
            "lucia": ("Lucía Fernández", "lucia.fernandez@mail.example", "+34-91-555-0118",
                      "Calle de Alcalá 52, 28014 Madrid, Spain", "Paid at checkout", "d2c", "EUR", "es",
                      "Spain", "retail"),
        }
        customers = {}
        for key, (name, email, phone, address, terms, segment, currency, language, country, packaging) in spec.items():
            customers[key] = Customer.objects.create(
                company=self.company, name=name, email=email, phone=phone, address=address, payment_terms=terms)
            CustomerProfile.objects.create(customer=customers[key], segment=segment, currency=currency,
                                           language=language, country=country, packaging=packaging)
        return customers

    # ------------------------------------------------------------------ activity

    def _build(self, recipe, quantity, line, warehouse, days_ago):
        """A completed work order through the same output and QA steps the app uses.
        Serial numbers are generated by the finished lot."""
        user = self.users["production"]
        order = ProductionOrder.objects.create(recipe=recipe, quantity=quantity, warehouse=warehouse,
                                               line=line, status="scheduled", planned_start=self._at(days_ago, 7))
        execution.report_output(order, quantity, user)
        check = QualityCheck.objects.filter(production_order=order, status="pending").first()
        if check:  # sub-assemblies have no QA gate
            decide(check, {"accepted_quantity": quantity, "result": "All units passed functional test",
                           "test_type": "Gait sensor & charging test",
                           "parameter": "Pressure channels, BLE link, charge cycle"}, self.users["quality"])
        order.refresh_from_db()
        ProductionOrder.objects.filter(pk=order.pk).update(
            start_time=self._at(days_ago, 7), end_time=self._at(days_ago - 1, 16), created_at=self._at(days_ago, 6))
        if order.qa_status == "passed" and check:
            self._post("production_completed", order.id, user)
        return order

    def _sales(self, customer, rows, days_ago, reference, delivery, source="manual"):
        profile = customer.hardware_profile
        rate = hardware.usd_rate(self.company, profile.currency)
        order = SalesOrder.objects.create(customer=customer, status="confirmed", source=source,
                                          customer_order_reference=reference, delivery_requirements=delivery)
        total, prices = D("0"), {}
        for item, qty, segment in rows:
            foreign = hardware.list_price(item, profile.currency, segment)
            usd = (foreign * rate).quantize(D("0.01"), ROUND_HALF_UP)
            SalesOrderItem.objects.create(sales_order=order, item=item, quantity=qty, unit_price=usd)
            prices[str(item.id)] = str(foreign)
            total += usd * qty
        OrderDocument.objects.create(
            sales_order=order, currency=profile.currency, language=profile.language, usd_per_unit=rate,
            packaging=profile.packaging, unit_prices=prices)
        SalesOrder.objects.filter(pk=order.pk).update(
            total_amount=total, subtotal=total, created_at=self._at(days_ago, 11),
            required_delivery_date=self.today + timedelta(days=7))
        order.refresh_from_db()
        return order

    def _ship_order(self, order, carrier, reference, packages, weight, auto_paid=False):
        store, sales = self.users["store"], self.users["sales"]
        fulfilment.allocate(order, user=sales)
        dispatch = fulfilment.create_dispatch(order, user=store)
        fulfilment.pick(dispatch, user=store)
        fulfilment.pack(dispatch, packages=packages, gross_weight=weight, user=store)
        fulfilment.stage(dispatch, user=store)
        fulfilment.prepare_shipment(dispatch, {
            "shipment_mode": "road", "carrier": carrier, "shipment_reference": reference,
            "expected_delivery": self.today + timedelta(days=4),
        }, user=store)
        fulfilment.verify(dispatch, user=store)
        fulfilment.confirm_dispatch(dispatch, user=store, auto_invoice=True)
        dispatch.refresh_from_db()
        if not dispatch.invoice_id:
            raise RuntimeError(f"Order {order.id} was not invoiced: {dispatch.invoice_error}")
        self._post("dispatch_shipment", dispatch.id, store)
        self._post("sales_invoice", dispatch.invoice_id, sales)
        if auto_paid:  # web orders are paid by card at checkout
            invoice = dispatch.invoice
            invoice.due_date = invoice.invoice_date
            invoice.save(update_fields=["due_date"])
            self._customer_payment(invoice, invoice.total_amount, 0, "CARD-FR-88120")
        return dispatch

    def _hw_returns(self, order):
        units = list(SerialNumber.objects.filter(sales_order=order).order_by("serial")[:3])
        quality = self.users["quality"]
        # 1: worked through to a replacement.
        first = hardware.open_return(
            self.company, units[0], "delamination",
            "Top cloth lifting at the heel after daily warehouse shifts.", 6800)
        for action, notes in (("approve", ""), ("receive", ""),
                              ("inspect", "Heel-strike wear delamination confirmed; covered."), ("replace", "")):
            hardware.advance_return(first, action, quality, notes)
        # 2: received, waiting for inspection.
        second = hardware.open_return(self.company, units[1], "sensor",
                                      "Forefoot channel reads zero after about six weeks.", 5400)
        for action in ("approve", "receive"):
            hardware.advance_return(second, action, quality)
        # 3: just requested.
        hardware.open_return(self.company, units[2], "battery", "Does not hold charge for a full shift.", 7000)

    def _report(self, password):
        super()._report(password)
        c = self.company
        ent = SerialNumber.objects.filter(company=c, item__sku="FG-BS-ENT-HD")
        self.stdout.write(f"Serial numbers: {SerialNumber.objects.filter(company=c).count()} "
                          f"(Enterprise {ent.first().serial} .. {ent.last().serial})")
        self.stdout.write(f"Work orders: completed {self.completed.order_number} (500 Enterprise), "
                          f"in progress {self.running.order_number} (200 Men's)")
        self.stdout.write(f"Invoices: Apex INV-{self.invoices['apex'].id} (USD, Net 30), "
                          f"France INV-{self.invoices['camille'].id} (EUR, French)")
        self.stdout.write(f"Returns: {ReturnAuthorization.objects.filter(company=c).count()}")

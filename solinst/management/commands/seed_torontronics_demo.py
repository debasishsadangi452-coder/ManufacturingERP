"""Seed a demo company for ToronTronics, a contract electronics manufacturer in Scarborough, ON.

    python manage.py seed_torontronics_demo
    python manage.py seed_torontronics_demo --password "..." [--replace]

FROM https://www.torontronics.com/ (read 30 December 2026): the company name, the
address, the seven services in SERVICES and the wording of the knowledge-base articles.

SAMPLE DATA, invented for the demo: customers, suppliers, people, SKUs, prices, costs,
quantities, materials, equipment and every transaction. The website publishes no customer
names and no prices, so customers and suppliers carry "(sample)" in their name.

Safety is that of seed_welding_wire_demo: the command stops if the company exists
unless --replace, which DELETES it first.
"""
import random
from datetime import date, time, timedelta
from decimal import Decimal

from fulfillment import services as fulfilment
from hardware.models import ExchangeRate, SerialNumber, SerialRule
from inventory.management.commands.seed_welding_wire_demo import Command as DemoCommand
from inventory.models import BOM, BOMLine, Item, Warehouse
from maintenance.models import Equipment, MaintenanceTask
from procurement.models import Vendor, VendorPriceList
from production.models import (
    ProductionLine, ProductionOrder, ProductionPlan, Recipe, RecipeIngredient, Resource, RoutingStep,
)
from sales.models import Customer, InboundOrderEmail, SalesOrder
from solinst.models import CalibrationCert, Instrument, SellThrough, Site
from suite.models import Record
from suite.services import create_record
from workforce.models import AttendanceRecord, Department, Employee, JobRole, Shift

D = Decimal
SITE_URL = "https://www.torontronics.com/"

# ---------------------------------------------------------------- facts from the website

SITE = {"code": "SCAR", "name": "Scarborough Facility", "entity": "ToronTronics", "city": "Scarborough, ON",
        "country": "Canada", "focus": "110 Ironside Crescent Unit 20, M1X 1M2. PCB, cable and box build assembly"}

# (service name, page, wording of the page; "" where the page has a title only)
SERVICES = [
    ("PCB Assembly & Production", "pcb-assembly-production",
     "Torontronics is equipped to handle all your production needs. We offer both lead and lead-free PCB assembly "
     "services. Our facility operates in an Electrostatic Discharge (ESD) controlled environment."),
    ("SMT & Thru-Hole Assembly", "smt-thru-hole-assembly",
     "Equipped to handle both Surface Mount Technology (SMT) assembly and Thru Hole assembly. We follow a stringent "
     "process from start to finish to provide the highest quality product."),
    ("PCB Repair & Rework", "pcb-repair-rework", ""),
    ("Cable & Wire Harness Assembly", "cable-wire-harness-assembly", ""),
    ("Box Build PCB Assembly Services", "box-build-pcb-assembly-services",
     "Torontronics provides a complete box build service. Cost effective assembly services."),
    ("Prototype, low-medium volume PCB Assembly Services", "prototype-low-medium-volume-pcb-assembly-services",
     "We provide quick-turn prototyping services. We provide 24 hours product delivery. Flexible options for parts "
     "procurement."),
    ("Testing", "testing", "Customer specific testing upon request."),
]

# ---------------------------------------------------------------- sample data

VENDORS = {  # key: (name, email, terms)
    "boards": ("Maple Circuit Boards (sample)", "orders@maplecircuit.example", "Net 30"),
    "parts": ("Component Depot (sample)", "sales@componentdepot.example", "Net 45"),
    "solder": ("Solder & Flux Supply (sample)", "orders@solderflux.example", "Net 30"),
    "cable": ("Ontario Wire & Connector (sample)", "orders@ontariowire.example", "Net 30"),
    "metal": ("Precision Enclosures (sample)", "ar@precisionencl.example", "Net 30"),
    "pack": ("ESD Packaging (sample)", "orders@esdpack.example", "Net 15"),
}

# key: (sku, name, unit, uom, cost, lead days, vendor, reorder point, received quantity)
MATERIALS = {
    "pcb": ("RM-PCB-FR4", "Bare Printed Circuit Board (FR-4)", "each", "each", "4.50", 10, "boards", 250, 900),
    "smd": ("RM-SMT-KIT", "SMT Component Kit (per board)", "each", "each", "11.00", 21, "parts", 300, 800),
    "tht": ("RM-THT-KIT", "Thru-Hole Component Kit (per board)", "each", "each", "6.00", 21, "parts", 150, 400),
    "spare": ("RM-RWK-KIT", "Rework Replacement Component Kit", "each", "each", "9.00", 14, "parts", 40, 120),
    "paste_lf": ("RM-PASTE-LF", "Solder Paste, Lead-Free", "g", "g", "0.12", 7, "solder", 1500, 6000),
    "paste_pb": ("RM-PASTE-PB", "Solder Paste, Leaded", "g", "g", "0.09", 7, "solder", 500, 2000),
    "wire_s": ("RM-SOLDER-W", "Solder Wire and Flux", "g", "g", "0.07", 7, "solder", 1500, 6000),
    "wire": ("RM-WIRE-22", "Hook-Up Wire 22 AWG", "m", "m", "0.35", 7, "cable", 500, 2000),
    "conn": ("RM-CONN-SET", "Connector and Terminal Set", "each", "each", "2.10", 14, "cable", 250, 1000),
    "encl": ("RM-ENCL-KIT", "Enclosure and Hardware Kit", "each", "each", "46.00", 28, "metal", 60, 80),
    "cons": ("RM-TEST-CON", "Test Labels and Consumables", "each", "each", "0.80", 7, "pack", 100, 300),
    "esd": ("RM-PKG-ESD", "ESD Shielding Bag and Carton", "each", "each", "0.95", 5, "pack", 300, 1500),
}

LINES = {  # key: (name, units per hour)
    "smt": ("SCAR SMT Line", 40), "tht": ("SCAR Thru-Hole & Mixed Assembly", 25),
    "proto": ("SCAR Prototype Cell", 6), "cable": ("SCAR Cable & Harness Bench", 30),
    "box": ("SCAR Box Build", 5), "test": ("SCAR Test, Repair & Rework", 20),
}

BOARD_QC = ("Visual inspection and functional test", "Solder joints, polarity, power-up", "Within limits",
            "Customer drawing", "Released for shipment")

# key: (sku, name, price, line, recipe). Names follow the seven services on the website.
PRODUCTS = {
    "lf": ("TT-PCBA-LF", "PCB Assembly & Production - Lead-Free", "48.00", "smt",
           [("pcb", 1), ("smd", 1), ("paste_lf", 5), ("esd", 1)]),
    "pb": ("TT-PCBA-PB", "PCB Assembly & Production - Leaded", "44.00", "smt",
           [("pcb", 1), ("smd", 1), ("paste_pb", 5), ("esd", 1)]),
    "mix": ("TT-SMT-THT", "SMT & Thru-Hole Assembly", "62.00", "tht",
            [("pcb", 1), ("smd", 1), ("tht", 1), ("paste_lf", 5), ("wire_s", 8), ("esd", 1)]),
    "rep": ("TT-REPAIR", "PCB Repair & Rework", "85.00", "test", [("spare", 1), ("wire_s", 10), ("esd", 1)]),
    "cab": ("TT-HARNESS", "Cable & Wire Harness Assembly", "28.00", "cable",
            [("wire", 3), ("conn", 2), ("wire_s", 2), ("esd", 1)]),
    "box": ("TT-BOXBUILD", "Box Build PCB Assembly Services", "240.00", "box",
            [("board", 1), ("encl", 1), ("wire", 2), ("conn", 2), ("wire_s", 5), ("esd", 1)]),
    "proto": ("TT-PROTO", "Prototype, low-medium volume PCB Assembly Services", "135.00", "proto",
              [("pcb", 1), ("smd", 1), ("paste_lf", 5), ("esd", 1)]),
    "test": ("TT-TESTING", "Testing", "35.00", "test", [("cons", 1)]),
}
# Made in-house, then consumed by the box build.
BOARD = ("SA-BOX-BOARD", "Box Build Main Board", "tht",
         [("pcb", 1), ("smd", 1), ("tht", 1), ("paste_lf", 5), ("wire_s", 8)])

CUSTOMERS = {  # key: (name, email, terms, region)
    "med": ("Lakeshore Medical Devices (sample)", "buying@lakeshoremed.example", "Net 30", "Ontario"),
    "auto": ("Don Valley Automation (sample)", "purchasing@dvautomation.example", "Net 30", "Ontario"),
    "tele": ("Rouge River Telecom (sample)", "orders@rougetelecom.example", "Net 45", "Ontario"),
    "start": ("Bluffs Robotics Startup (sample)", "founders@bluffsrobotics.example", "Due on receipt", "Ontario"),
    "light": ("Laurentian Lighting Controls (sample)", "achats@laurentianlight.example", "Net 30", "Quebec"),
}

PEOPLE = [("Ava", "Tremblay", "Production Supervisor"), ("Arjun", "Nair", "SMT Operator"),
          ("Mei", "Wong", "Thru-Hole Assembler"), ("Lucas", "Reyes", "Cable Assembler"),
          ("Nora", "Haddad", "Rework Technician"), ("Kofi", "Mensah", "Test Technician"),
          ("Elena", "Petrova", "Quality Inspector"), ("Sam", "Okafor", "Stores Clerk")]


class Command(DemoCommand):
    help = "Seed the ToronTronics contract electronics manufacturing demo company."

    def add_arguments(self, parser):
        super().add_arguments(parser)
        for action in parser._actions:
            if action.dest == "company":
                action.required, action.default = False, "ToronTronics Demo"
            elif action.dest == "slug":
                action.default = "torontronicsdemo"

    def _teardown(self, old):
        Instrument.objects.filter(company=old).delete()  # they protect their site from deletion
        super()._teardown(old)

    def build_history(self):
        company, users = self.company, self.users
        site = self.site = Site.objects.create(company=company, **SITE)
        comp = Warehouse.objects.create(company=company, name="SCAR Components", location=site.city,
                                        warehouse_type="raw_material")
        fg = Warehouse.objects.create(company=company, name="SCAR Finished Goods", location=site.city,
                                      warehouse_type="finished_goods")
        site.warehouses.add(comp, fg)
        lines = self.lines = {k: ProductionLine.objects.create(company=company, name=n, capacity=c)
                              for k, (n, c) in LINES.items()}
        site.lines.add(*lines.values())
        ExchangeRate.objects.create(company=company, currency="CAD", usd_per_unit=D("0.730000"))

        vendors = {k: Vendor.objects.create(company=company, name=n, email=e, payment_terms=t)
                   for k, (n, e, t) in VENDORS.items()}
        rm = self._materials(vendors)
        products, recipes = self._catalogue(rm)
        self._routings(recipes)
        customers = {k: Customer.objects.create(company=company, name=n, email=e, payment_terms=t)
                     for k, (n, e, t, _) in CUSTOMERS.items()}

        # --- Purchasing: everything received, then one order open for the kit that runs low ------
        for n, key in enumerate(VENDORS):
            rows = [(rm[k], m[8], m[4]) for k, m in MATERIALS.items() if m[6] == key]
            bill = self._receive(self._po(vendors[key], rows, "ordered", 40), comp, 32)
            if n < 3:
                self._pay_bill(bill, bill.total_amount, 9 - n, f"EFT-{4100 + n}")
        self._po(vendors["parts"], [(rm["smd"], 500, "11.00")], "ordered", 4)

        # --- Production ----------------------------------------------------------------
        self._produce(recipes["board"], 30, lines["tht"], comp, comp, 24, BOARD_QC)
        for key, quantity, days in (("lf", 300, 22), ("pb", 120, 20), ("mix", 150, 19), ("cab", 200, 18),
                                    ("box", 30, 16), ("proto", 25, 12), ("rep", 40, 9), ("test", 100, 8)):
            self._produce(recipes[key], quantity, lines[PRODUCTS[key][3]], comp, fg, days, BOARD_QC)
        # A 24-hour prototype job, and a board run too big for its due date (the capacity check flags it).
        self._scheduled(recipes["proto"], 10, lines["proto"], fg, 1, "Quick-turn job: 24-hour delivery.")
        self._scheduled(recipes["lf"], 2400, lines["smt"], fg, 5, "Large run: needs a second shift to meet the date.")

        # --- Sales: invoiced, part-paid, shipped through Fulfilment, waiting and planned ------------
        first = self._invoice(self._sell(customers["med"], [(products["lf"], 120), (products["test"], 60)], fg, 14), 14)
        second = self._invoice(self._sell(customers["auto"], [(products["mix"], 80), (products["cab"], 90)], fg, 11), 11)
        proto = self._invoice(self._sell(customers["start"], [(products["proto"], 12)], fg, 7), 7)
        self._invoice(self._sell(customers["tele"], [(products["rep"], 18), (products["pb"], 60)], fg, 5), 5)
        self._customer_payment(first, first.total_amount, 3, "EFT-88213")
        self._customer_payment(second, D("3000.00"), 2, "CHQ-40117")
        self._customer_payment(proto, proto.total_amount, 6, "CARD-10482")
        self._ship(customers["auto"], [(products["box"], 8)])
        self._order(customers["light"], [(products["cab"], 60), (products["mix"], 20)], "pending_approval", 1)
        self._make_to_order_chain(customers["med"], products["lf"], 500, comp)
        order = self.plan.sales_order
        SalesOrder.objects.filter(pk=order.pk).update(customer_order_reference="SAMPLE-PO-2107")
        ProductionPlan.objects.filter(pk=self.plan.pk).update(
            notes=f"Customer order SAMPLE-PO-2107: 500 x {products['lf'].name}.")

        for sender, subject, body in (
                ("buying@lakeshoremed.example", "RFQ: controller boards",
                 "Please quote:\n250 x PCB Assembly & Production - Lead-Free\n250 x Testing\n"),
                ("founders@bluffsrobotics.example", "Quick-turn prototype and harness",
                 "Please quote:\n10 x Prototype PCB Assembly Services\n10 x Cable & Wire Harness Assembly")):
            InboundOrderEmail.objects.create(company=company, sender=sender, subject=subject, raw_body=body,
                                             status="received")

        self._demand(products)
        people = self._people()
        self._equipment()
        self._registers(people)

        # --- ERP-only accounting ----------------------------------------------------------
        self._journal(42, "Owner capital contribution", [("1010", "150000.00", "0"), ("3010", "0", "150000.00")])
        self._journal(25, "Facility rent", [("6050", "7200.00", "0"), ("1010", "0", "7200.00")])
        self._journal(1, "Payroll", [("6010", "31000.00", "0"), ("1010", "0", "31000.00")])

    # ------------------------------------------------------------------ catalogue

    def _materials(self, vendors):
        rm = {}
        for key, (sku, name, unit, uom, cost, lead, vendor, reorder, _) in MATERIALS.items():
            item = self._item(name, "packaging" if key == "esd" else "raw_material", unit, uom, cost, sku=sku)
            item.lead_time_days, item.reorder_point = lead, reorder
            item.safety_stock, item.minimum_order_quantity = reorder / 2, 50
            item.save(update_fields=["lead_time_days", "reorder_point", "safety_stock", "minimum_order_quantity"])
            VendorPriceList.objects.create(vendor=vendors[vendor], item=item, unit_price=D(cost),
                                           min_order_qty=50, lead_time_days=lead)
            rm[key] = item
        return rm

    def _catalogue(self, rm):
        def cost(recipe):
            return sum(((cost(BOARD[3]) if k == "board" else D(MATERIALS[k][4])) * q for k, q in recipe), D("0"))

        parts, products, recipes = dict(rm), {}, {}
        parts["board"] = self._item(BOARD[1], "intermediate", "each", "each", str(cost(BOARD[3])), sku=BOARD[0])
        rows = [("board", parts["board"], BOARD[2], BOARD[3])]
        for key, (sku, name, price, line, recipe) in PRODUCTS.items():
            products[key] = self._item(name, "finished_good", "each", "each", str(cost(recipe)), price, sku)
            rows.append((key, products[key], line, recipe))
        for key, code in (("box", "BOX"), ("mix", "MIX")):  # one serial per finished unit
            SerialRule.objects.create(company=self.company, item=products[key], prefix=f"TT-{{year}}-{code}-",
                                      warranty_months=12)
        for key, product, line, recipe_lines in rows:
            recipe = recipes[key] = Recipe.objects.create(product=product, batch_size=1, default_line=self.lines[line])
            bom = BOM.objects.create(finished_good=product, version="1.0", status="active", is_active=True)
            for part, quantity in recipe_lines:
                item = parts[part]
                RecipeIngredient.objects.create(recipe=recipe, item=item, quantity=quantity)
                BOMLine.objects.create(bom=bom, raw_material=item, quantity=quantity, unit=item.unit,
                                       unit_of_measure=item.base_unit)
        return products, recipes

    def _routings(self, recipes):
        def resource(name, kind, category, line, cost):
            return Resource.objects.create(company=self.company, name=name, resource_type=kind, category=category,
                                           line=self.lines[line], cost_per_hour=D(cost), status="available")

        printer = resource("Solder Paste Printer", "machine", "Printing", "smt", "40")
        placer = resource("Pick-and-Place Machine", "machine", "Placement", "smt", "85")
        oven = resource("Reflow Oven", "machine", "Reflow", "smt", "55")
        bench = resource("ESD Test Bench", "machine", "Test", "test", "35")
        smt_op = resource("SMT Operator", "manpower", "SMT operator", "smt", "28")
        hand = resource("Hand Assembler", "manpower", "Assembler", "tht", "26")
        tech = resource("Test & Rework Technician", "manpower", "Technician", "test", "34")

        smt = [("Print solder paste", printer, smt_op, 20, 0.2), ("Place SMT components", placer, smt_op, 45, 0.6),
               ("Reflow", oven, smt_op, 15, 0.3)]
        inspect = ("Inspect and pack", bench, tech, 5, 0.5)
        thru = ("Insert and solder thru-hole parts", None, hand, 10, 3)
        steps = {
            "board": smt + [thru], "lf": smt + [inspect], "pb": smt + [inspect], "mix": smt + [thru, inspect],
            "proto": smt + [inspect],
            "rep": [("Diagnose fault", bench, tech, 5, 10), ("Rework and retest", bench, tech, 5, 15)],
            "cab": [("Cut, strip and crimp", None, hand, 10, 3), ("Continuity test", bench, tech, 5, 0.5)],
            "box": [("Mount board and wire enclosure", None, hand, 15, 25), ("Final functional test", bench, tech, 10, 6)],
            "test": [("Customer-specific test", bench, tech, 20, 4)],
        }
        for key, rows in steps.items():
            for n, (name, machine, manpower, setup, run) in enumerate(rows, start=1):
                RoutingStep.objects.create(recipe=recipes[key], sequence=n, name=name, machine=machine,
                                           manpower=manpower, setup_minutes=setup, run_minutes_per_unit=run)

    # ------------------------------------------------------------------ activity

    def _scheduled(self, recipe, quantity, line, warehouse, due_in, notes):
        return ProductionOrder.objects.create(
            recipe=recipe, quantity=quantity, warehouse=warehouse, line=line, status="scheduled",
            planned_start=self._at(0, 7), planned_end=self._at(0, 17) + timedelta(days=due_in), notes=notes)

    def _ship(self, customer, rows):
        """Allocate, pick, pack, dispatch and invoice through the same steps as the Fulfilment page."""
        store, sales = self.users["store"], self.users["sales"]
        order = self._order(customer, rows, "confirmed", 3)
        fulfilment.allocate(order, user=sales)
        dispatch = fulfilment.create_dispatch(order, user=store)
        fulfilment.pick(dispatch, user=store)
        fulfilment.pack(dispatch, packages=2, gross_weight="22 kg", user=store)
        fulfilment.stage(dispatch, user=store)
        fulfilment.prepare_shipment(dispatch, {
            "shipment_mode": "road", "carrier": "Local Courier (sample)", "shipment_reference": "WB-77219",
            "expected_delivery": self.today + timedelta(days=1)}, user=store)
        fulfilment.verify(dispatch, user=store)
        fulfilment.confirm_dispatch(dispatch, user=store, auto_invoice=True)
        dispatch.refresh_from_db()
        if not dispatch.invoice_id:
            raise RuntimeError(f"Order {order.id} was not invoiced: {dispatch.invoice_error}")
        self._post("dispatch_shipment", dispatch.id, store)
        self._post("sales_invoice", dispatch.invoice_id, sales)
        self.dispatch = dispatch

    def _demand(self, products):
        """24 months of units per customer: the signal behind the forecast."""
        rng, this_month = random.Random(110), self.today.replace(day=1)
        rows = []
        for key, base, buyers in (("lf", 90, ("med", "light")), ("mix", 45, ("auto", "tele")),
                                  ("cab", 60, ("auto", "light")), ("proto", 10, ("start",)), ("box", 7, ("auto",))):
            for back in range(24, 0, -1):
                index = this_month.year * 12 + this_month.month - 1 - back
                for buyer in buyers:
                    name, _, _, region = CUSTOMERS[buyer]
                    rows.append(SellThrough(
                        company=self.company, distributor=name, region=region, item=products[key],
                        month=date(index // 12, index % 12 + 1, 1),
                        units=max(1, round(base / len(buyers) * rng.uniform(.8, 1.2)))))
        SellThrough.objects.bulk_create(rows)

    def _people(self):
        dept = Department.objects.create(company=self.company, name=SITE["name"], code=SITE["code"])
        Shift.objects.create(company=self.company, name="Day shift", shift_type="morning", start_time=time(8),
                             end_time=time(16), status="active")
        people = []
        for n, (first, last, role) in enumerate(PEOPLE):
            person = Employee.objects.create(
                company=self.company, first_name=first, last_name=last, department=dept, shift="morning",
                job_role=JobRole.objects.create(name=role, department=dept, erp_role="production"),
                email=f"{first}.{last}@{self.slug}.example".lower(), date_joined=self.today - timedelta(days=300 + 90 * n))
            AttendanceRecord.objects.create(employee=person, date=self.today, status="late" if n == 3 else "present",
                                            working_hours=8)
            people.append(person)
        dept.manager = people[0]
        dept.save(update_fields=["manager"])
        return people

    def _equipment(self):
        """The shop's own test equipment, with calibration certificates, and line maintenance."""
        kind = Item.objects.create(company=self.company, name="In-house Test Equipment", category="packaging",
                                   unit="each", sku="EQ-TEST", erp_classification="out_of_scope")
        for serial, place, due_in, result in (
                ("EQ-DMM-01", "Bench multimeter, test bench 1", 210, "pass"),
                ("EQ-OSC-01", "Oscilloscope, test bench 1", 18, "pass"),
                ("EQ-PSU-01", "Programmable power supply, test bench 2", 120, "pass"),
                ("EQ-ESD-01", "ESD wrist-strap tester, entrance", -6, "pass"),
                ("EQ-PRO-01", "Reflow oven temperature profiler", 300, "pass"),
                ("EQ-TRQ-01", "Torque driver, box build", 340, "fail")):
            unit = Instrument.objects.create(company=self.company, serial=serial, item=kind, site=self.site,
                                             built_on=self.today - timedelta(days=900), status="deployed",
                                             location=place)
            due = self.today + timedelta(days=due_in)
            CalibrationCert.objects.create(instrument=unit, cert_number=f"CAL-{serial}", due_on=due, result=result,
                                           calibrated_on=due - timedelta(days=365), technician="Sample technician")
        for n, (name, line, health) in enumerate((("Pick-and-Place Machine", "smt", 91), ("Reflow Oven", "smt", 66),
                                                  ("ESD Test Bench", "test", 96))):
            machine = Equipment.objects.create(name=name, line=self.lines[line], health=health,
                                               last_maintenance=self.today - timedelta(days=60),
                                               next_maintenance=self.today + timedelta(days=5 + 7 * n))
            MaintenanceTask.objects.create(equipment=machine, task_type="preventive", status="scheduled",
                                           priority="high" if health < 70 else "medium",
                                           scheduled_date=self._at(0, 9) + timedelta(days=5 + 7 * n),
                                           description="Preventive check")

    def _registers(self, people):
        def add(kind, status=None, **values):
            payload = {k: (v.pk if hasattr(v, "pk") else str(v)) for k, v in values.items()}
            return create_record(kind, self.admin, payload, status=status)

        def day(n):
            return self.today + timedelta(days=n)

        site, name = self.site, {k: v[0] for k, v in CUSTOMERS.items()}
        for title, customer, value, status in (
                ("Annual lead-free board programme", "med", 96000, "quoted"),
                ("Controller box build", "auto", 58000, "qualified"),
                ("Prototype to production move", "start", 21000, "lead")):
            add("opportunity", status=status, title=title, customer=name[customer], amount=value, due=day(35))
        add("project", status="active", title="New controller introduction: prototype to box build", site=site,
            customer=name["auto"], amount=18000, spent=7400, due=day(60))
        ncr = add("ncr", title="Solder bridging on fine-pitch parts", site=site, product=PRODUCTS["lf"][1],
                  batch="Sample lot", severity="Major", due=day(4))
        add("capa", title="Shorten stencil cleaning interval", site=site, ncr=getattr(ncr, "number", "NCR-0001"),
            root_cause="Paste build-up under the stencil", due=day(14))
        add("engineering_change", status="review", title="Revised connector on controller board",
            product=PRODUCTS["mix"][1], reason="Customer drawing revision", due=day(21))
        add("service_order", title="Intermittent connection on returned harness", failure_mode="Cable / connector",
            site=site, due=day(3))
        for title, cost, years, life in (("Pick-and-place machine", 180000, 4, 10), ("Reflow oven", 65000, 4, 10)):
            add("fixed_asset", title=title, site=site, amount=cost, life_years=life,
                in_service_on=self.today - timedelta(days=int(365.25 * years)))
        add("job_opening", title="SMT Operator", site=site, headcount=1, amount=48000, due=day(45))
        add("candidate", status="interview", title="Maya Chen", position="SMT Operator", site=site, source="Website")
        add("review", title="Annual review", employee=people[1], rating="4", goals="Cross-train on thru-hole", due=day(10))

        # Website wording, each with a link to its page. Pages with only a title say so.
        for title, slug, text in SERVICES:
            add("article", title=title, product=title, source_url=f"{SITE_URL}service/{slug}/",
                source_section="Services",
                body=text or f"ToronTronics lists {title} as a service. The website gives no further detail.")
        add("article", title="Contact and address", product="ToronTronics", source_url=f"{SITE_URL}contacts/",
            source_section="Contact Us",
            body="110 Ironside Crescent Unit 20, Scarborough, ON M1X 1M2, Canada. Phone 416 414 6204 or 416 291 1117.")
        add("article", title="Company approach", product="ToronTronics", source_url=SITE_URL, source_section="Home",
            body="Our mandate is to deliver what our clients need, when they need it, and at a price that allows them "
                 "to be competitive and profitable. Production runs from low to high volume.")

    def _report(self, password):
        super()._report(password)
        c = self.company
        self.stdout.write(f"Serial numbers: {SerialNumber.objects.filter(company=c).count()}  "
                          f"Register records: {Record.objects.filter(company=c).count()}")
        self.stdout.write("NOTE: services, address and article wording come from torontronics.com. Customers, suppliers, "
                          "people, prices and transactions are sample data.")

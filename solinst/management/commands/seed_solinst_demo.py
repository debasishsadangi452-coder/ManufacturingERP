"""Seed a multi-factory instrumentation manufacturer: ONE company, SIX factories,
ONE admin who controls them all. Modelled on the Solinst x Venus Global
Technology proposal (water-monitoring instruments, Eureka sondes, FLUTe liners).

    python manage.py seed_solinst_demo
    python manage.py seed_solinst_demo --password "..." [--replace]

Product names, SKUs, prices, vendors and factory sites are ILLUSTRATIVE demo
data, not Solinst's real catalogue or footprint. Safety is that of
seed_welding_wire_demo: stops if the company exists unless --replace.
"""
import math
import random
from datetime import date, timedelta
from decimal import Decimal

from django.core.management import call_command
from django.utils import timezone

from inventory.management.commands.seed_welding_wire_demo import Command as DemoCommand
from inventory.models import BOM, BOMLine, Item, Warehouse
from inventory.services import increase_stock
from procurement.models import Vendor, VendorPriceList
from production.models import ProductionLine, Recipe, RecipeIngredient
from sales.models import Customer
from solinst import services
from solinst.models import CalibrationCert, Instrument, Reading, SellThrough, Site, SiteAccess

D = Decimal

# code: (name, entity, city, country, focus)
SITES = {
    "GTN-LL": ("Georgetown Levelogger Plant", "Solinst Canada Ltd.", "Georgetown, ON", "Canada",
               "Leveloggers, Barologgers, LevelSenders"),
    "GTN-MT": ("Georgetown Meter & Cable Plant", "Solinst Canada Ltd.", "Georgetown, ON", "Canada",
               "Water level meters, tapes and cable"),
    "HAL-EL": ("Halton Hills Electronics", "Solinst Canada Ltd.", "Halton Hills, ON", "Canada",
               "PCB assembly and firmware loading"),
    "AUS-EU": ("Austin Eureka Sonde Plant", "Solinst Eureka", "Austin, TX", "United States",
               "Manta+ multiparameter sondes and sensors"),
    "SFE-FL": ("Santa Fe FLUTe Liner Plant", "Solinst FLUTe", "Santa Fe, NM", "United States",
               "Flexible liner and sampling systems"),
    "KIT-SV": ("Kitchener Distribution & Service", "Solinst Canada Ltd.", "Kitchener, ON", "Canada",
               "Finished-goods distribution, repairs and calibration"),
}

# vendor: (name, email, terms)
VENDORS = {
    "elec": ("Northern Electronics Supply", "orders@northernelec.example", "Net 30"),
    "sens": ("Aquatic Sensor Components", "sales@aquaticsensor.example", "Net 45"),
    "metal": ("Precision Titanium Works", "ar@precisionti.example", "Net 30"),
    "pow": ("LongLife Cells", "orders@longlife.example", "Net 30"),
    "cable": ("Ontario Cable & Tape", "orders@ontariocable.example", "Net 30"),
    "plastic": ("Delrin Moulders Inc.", "sales@delrinmould.example", "Net 30"),
    "fabric": ("Coated Textile Corp.", "orders@coatedtextile.example", "Net 30"),
    "pack": ("Hard Case Packaging", "orders@hardcase.example", "Net 15"),
}

# key: (sku, name, unit, cost, lead_days, vendor, reorder, {site: received quantity})
MATERIALS = {
    "pcb": ("RM-PCB-01", "Bare Logger PCB", "each", "6.50", 21, "elec", 800, {"HAL-EL": 3000, "AUS-EU": 500}),
    "mcu": ("RM-MCU-02", "Low-Power Microcontroller", "each", "3.20", 30, "elec", 800, {"HAL-EL": 3000, "AUS-EU": 500}),
    "trd": ("RM-TRD-03", "Ceramic Pressure Transducer", "each", "38.00", 28, "sens", 400, {"GTN-LL": 1500}),
    "ti": ("RM-TI-04", "Titanium Housing Tube", "each", "22.00", 35, "metal", 300, {"GTN-LL": 1200}),
    "bat": ("RM-BAT-05", "10-Year Lithium Battery", "each", "9.00", 14, "pow", 400, {"GTN-LL": 2000, "GTN-MT": 600}),
    "mdm": ("RM-MDM-06", "Cellular Telemetry Modem", "each", "41.00", 42, "elec", 150, {"GTN-LL": 500}),
    "tape": ("RM-TAPE-08", "Flat Polyethylene Measuring Tape", "m", "0.90", 14, "cable", 3000, {"GTN-MT": 30000}),
    "reel": ("RM-REEL-09", "Meter Reel and Probe Housing", "each", "14.00", 21, "plastic", 150, {"GTN-MT": 600}),
    "hsg": ("RM-HSG-10", "Sonde Housing (Acetal)", "each", "55.00", 35, "plastic", 80, {"AUS-EU": 300}),
    "phs": ("RM-PH-11", "pH Electrode Element", "each", "90.00", 28, "sens", 60, {"AUS-EU": 200}),
    "dox": ("RM-DO-12", "Optical Dissolved-Oxygen Cap", "each", "210.00", 42, "sens", 80, {"AUS-EU": 70}),
    "trb": ("RM-TRB-13", "Turbidity Optics Module", "each", "160.00", 42, "sens", 40, {"AUS-EU": 150}),
    "flf": ("RM-FLF-14", "Coated Nylon Liner Fabric", "m", "12.00", 21, "fabric", 400, {"SFE-FL": 1000}),
    "res": ("RM-RES-15", "Urethane Resin", "kg", "18.00", 14, "fabric", 100, {"SFE-FL": 600}),
    "pkg": ("RM-PKG-16", "Instrument Case and Packaging", "each", "4.00", 7, "pack", 300, {"GTN-LL": 3000, "GTN-MT": 800, "SFE-FL": 200}),
}
PCBA = ("SA-PCBA-01", "Logger PCB Assembly (programmed)", [("pcb", 1), ("mcu", 1)])

# key: (sku, name, price, site, line, recipe)
PRODUCTS = {
    "ll10": ("LL5-M10", "Levelogger 5 M10", "590.00", "GTN-LL", "Levelogger Assembly",
             [("PCBA", 1), ("trd", 1), ("ti", 1), ("bat", 1), ("pkg", 1)]),
    "ll30": ("LL5-M30", "Levelogger 5 M30", "695.00", "GTN-LL", "Levelogger Assembly",
             [("PCBA", 1), ("trd", 1), ("ti", 1), ("bat", 1), ("pkg", 1)]),
    "baro": ("BL5", "Barologger 5", "395.00", "GTN-LL", "Levelogger Assembly",
             [("PCBA", 1), ("trd", 1), ("ti", 1), ("bat", 1), ("pkg", 1)]),
    "lsend": ("LS5", "LevelSender 5", "1850.00", "GTN-LL", "Telemetry Assembly",
              [("PCBA", 1), ("trd", 1), ("ti", 1), ("bat", 2), ("mdm", 1), ("pkg", 1)]),
    "m101a": ("M101-30", "Model 101 Water Level Meter 30 m", "520.00", "GTN-MT", "Meter Assembly",
              [("tape", 30), ("reel", 1), ("bat", 1), ("pkg", 1)]),
    "m101b": ("M101-100", "Model 101 Water Level Meter 100 m", "890.00", "GTN-MT", "Meter Assembly",
              [("tape", 100), ("reel", 1), ("bat", 1), ("pkg", 1)]),
    "mnt20": ("MANTA20", "Eureka Manta+ 20 Sonde", "2950.00", "AUS-EU", "Sonde Assembly",
              [("hsg", 1), ("pcb", 1), ("mcu", 1), ("phs", 1), ("dox", 1)]),
    "mnt35": ("MANTA35", "Eureka Manta+ 35 Sonde", "5900.00", "AUS-EU", "Sonde Assembly",
              [("hsg", 1), ("pcb", 1), ("mcu", 1), ("phs", 2), ("dox", 1), ("trb", 1)]),
    "flute": ("FLUTE-WTR", "Water FLUTe Liner System", "7800.00", "SFE-FL", "Liner Fabrication",
              [("flf", 60), ("res", 8), ("pkg", 1)]),
}
# Distributors who report sell-through: (name, region, share of volume)
DISTRIBUTORS = [("Great Lakes Hydro Supply", "North America", 0.4), ("EuroGeo Instruments", "Europe", 0.3),
                ("Pacific Water Monitoring", "Asia-Pacific", 0.3)]
CUSTOMERS = ["Ministry of Environment Lab", "Boreal Environmental Consulting", "Granite State Geotechnical",
             "Hydro Prairie Services", "Coastal Remediation Group", "Northern Mining Co."]


class Command(DemoCommand):
    help = "Seed the multi-factory (6 sites) instrumentation demo company."

    def add_arguments(self, parser):
        super().add_arguments(parser)
        for action in parser._actions:
            if action.dest == "company":
                action.required, action.default = False, "Solinst Multi-Factory Demo"
            elif action.dest == "slug":
                action.default = "solinstdemo"

    def _users(self, password):
        users = super()._users(password)
        # Administrator controls every factory; the production user is limited to one.
        return users

    def build_history(self):
        company = self.company
        rng = random.Random(2026)
        users = self.users

        # --- Six factories, each with its own warehouses and lines --------------
        sites, comp, fgw, lines = {}, {}, {}, {}
        for code, (name, entity, city, country, focus) in SITES.items():
            site = sites[code] = Site.objects.create(company=company, code=code, name=name, entity=entity,
                                                     city=city, country=country, focus=focus)
            comp[code] = Warehouse.objects.create(company=company, name=f"{code} Components", location=city,
                                                  warehouse_type="raw_material")
            fgw[code] = Warehouse.objects.create(company=company, name=f"{code} Finished Goods", location=city,
                                                 warehouse_type="finished_goods")
            site.warehouses.add(comp[code], fgw[code])
        for key, (_, _, _, code, line_name, _) in PRODUCTS.items():
            if (code, line_name) not in lines:
                lines[(code, line_name)] = ProductionLine.objects.create(company=company, name=f"{code} {line_name}",
                                                                          capacity=100)
                sites[code].lines.add(lines[(code, line_name)])
        lines["HAL-EL"] = ProductionLine.objects.create(company=company, name="HAL-EL SMT Line", capacity=400)
        sites["HAL-EL"].lines.add(lines["HAL-EL"])
        lines["KIT-SV"] = ProductionLine.objects.create(company=company, name="KIT-SV Calibration & Repair", capacity=60)
        sites["KIT-SV"].lines.add(lines["KIT-SV"])
        SiteAccess.objects.create(user=users["production"], site=sites["GTN-LL"])

        # --- Catalogue: vendors, raw materials, sub-assembly, products -----------
        vendors = {k: Vendor.objects.create(company=company, name=n, email=e, payment_terms=t)
                   if hasattr(Vendor, "payment_terms") else Vendor.objects.create(company=company, name=n, email=e)
                   for k, (n, e, t) in VENDORS.items()}
        rm = {}
        for key, (sku, name, unit, cost, lead, vendor, reorder, _) in MATERIALS.items():
            cat = "packaging" if sku.startswith("RM-PKG") else "raw_material"
            item = self._item(name, cat, unit, None, cost, sku=sku)
            item.lead_time_days, item.reorder_point = lead, reorder
            item.safety_stock, item.minimum_order_quantity = reorder / 2, 50
            item.save(update_fields=["lead_time_days", "reorder_point", "safety_stock", "minimum_order_quantity"])
            VendorPriceList.objects.create(vendor=vendors[vendor], item=item, unit_price=D(cost),
                                           min_order_qty=50, lead_time_days=lead)
            rm[key] = item

        def cost_of(lines_):
            return sum((D(MATERIALS[k][3]) if k in MATERIALS else D("9.70")) * q for k, q in lines_)

        sku, name, parts = PCBA
        pcba = self._item(name, "intermediate", "each", None, str(cost_of(parts)), sku=sku)
        rm["PCBA"] = pcba
        products, recipes = {}, {}
        for key, (sku, name, price, code, line_name, recipe_lines) in PRODUCTS.items():
            products[key] = self._item(name, "finished_good", "each", None, str(cost_of(recipe_lines)), price, sku)

        def make_recipe(product, lines_, default_line):
            recipe = Recipe.objects.create(product=product, batch_size=1, default_line=default_line)
            bom = BOM.objects.create(finished_good=product, version="1.0", status="active", is_active=True)
            for part, qty in lines_:
                RecipeIngredient.objects.create(recipe=recipe, item=rm[part], quantity=qty)
                BOMLine.objects.create(bom=bom, raw_material=rm[part], quantity=qty, unit=rm[part].unit,
                                       unit_of_measure=rm[part].base_unit)
            return recipe

        recipes["PCBA"] = make_recipe(pcba, PCBA[2], lines["HAL-EL"])
        for key, (_, _, _, code, line_name, recipe_lines) in PRODUCTS.items():
            recipes[key] = make_recipe(products[key], recipe_lines, lines[(code, line_name)])

        # --- Purchasing: each factory receives the materials its products need ---
        n = 0
        for vkey in VENDORS:
            for code in SITES:
                rows = [(rm[k], m[7][code], m[3]) for k, m in MATERIALS.items() if m[5] == vkey and code in m[7]]
                if rows:
                    po = self._po(vendors[vkey], rows, "ordered", 40 - n)
                    bill = self._receive(po, comp[code], 34 - n)
                    if n % 3 == 0:
                        self._pay_bill(bill, bill.total_amount, 10, f"WIRE-{82000 + n}")
                    n += 1

        # --- Production at each factory ---------------------------------------------
        self._produce(recipes["PCBA"], 1800, lines["HAL-EL"], comp["HAL-EL"], fgw["HAL-EL"], 28)
        # PCBs are made in Halton Hills; Georgetown draws them through a transfer.
        t = services.request_transfer(self.admin, pcba, 1400, sites["HAL-EL"], sites["GTN-LL"], "Programmed PCBs for Q1 builds")
        services.advance_transfer(self.admin, t, "send")
        services.advance_transfer(self.admin, t, "receive")
        built = {}
        plan = [("ll10", 400, 20), ("ll30", 300, 19), ("baro", 150, 18), ("lsend", 80, 17),
                ("m101a", 150, 16), ("m101b", 60, 15), ("mnt20", 40, 14), ("mnt35", 20, 13), ("flute", 6, 12)]
        for key, qty, days in plan:
            code = PRODUCTS[key][3]
            built[key] = self._produce(recipes[key], qty, lines[(code, PRODUCTS[key][4])], comp[code], fgw[code], days)
        self.completed = built["ll10"]

        # Finished goods flow to the distribution centre (one received, one on the road, one waiting).
        done = services.request_transfer(self.admin, products["ll10"], 200, sites["GTN-LL"], sites["KIT-SV"], "Stock for distributors")
        services.advance_transfer(self.admin, done, "send")
        services.advance_transfer(self.admin, done, "receive")
        road = services.request_transfer(self.admin, products["m101a"], 60, sites["GTN-MT"], sites["KIT-SV"], "Replenish service centre")
        services.advance_transfer(self.admin, road, "send")
        services.request_transfer(self.admin, products["baro"], 40, sites["GTN-LL"], sites["KIT-SV"], "Pending dock slot")

        # --- Customers and sales -----------------------------------------------------
        customers = [Customer.objects.create(company=company, name=n_, email=f"buyer{i}@example.com",
                                             payment_terms="Net 30") for i, n_ in enumerate(CUSTOMERS)]
        self._sell(customers[0], [(products["ll10"], 40), (products["baro"], 10)], fgw["GTN-LL"], 9)
        self._sell(customers[1], [(products["mnt20"], 3)], fgw["AUS-EU"], 6)
        self._sell(customers[4], [(products["flute"], 1)], fgw["SFE-FL"], 4)
        self.open_order = self._order(customers[2], [(products["lsend"], 12), (products["ll30"], 25)], "confirmed", 1)

        # --- Serialised instruments, calibration and field readings --------------------
        self._instruments(rng, sites, products, customers)

        # --- Distributor sell-through: 36 months with a spring-to-autumn field season ------
        self._sell_through(rng, products)

        # --- ERP-only accounting ----------------------------------------------------------
        self._journal(32, "Shareholder capital contribution", [("1010", "900000.00", "0"), ("3010", "0", "900000.00")])
        self._journal(20, "Plant rent, six sites", [("6050", "46000.00", "0"), ("1010", "0", "46000.00")])
        self._journal(1, "Payroll, all sites", [("6010", "118000.00", "0"), ("1010", "0", "118000.00")])

    # ------------------------------------------------------------------ helpers

    def _instruments(self, rng, sites, products, customers):
        today = timezone.localdate()
        kinds = [("ll10", "GTN-LL", 30), ("ll30", "GTN-LL", 24), ("baro", "GTN-LL", 8), ("mnt20", "AUS-EU", 10)]
        made = []
        for key, code, count in kinds:
            for i in range(1, count + 1):
                age = rng.randint(20, 700)
                serial = f"{PRODUCTS[key][0]}-{today.year % 100}{i:04d}"
                ins = Instrument.objects.create(
                    company=self.company, serial=serial, item=products[key], site=sites[code],
                    firmware="3.4.2" if age < 300 else "3.2.9", built_on=today - timedelta(days=age),
                    status=rng.choice(["deployed", "deployed", "deployed", "in_stock", "service"]),
                    customer=rng.choice(CUSTOMERS), location=f"MW-{rng.randint(1, 40):02d}",
                    batch=f"TRD-{(i // 6) + 1:02d}" if key.startswith("ll") else "")
                cal = today - timedelta(days=rng.randint(10, 480))
                CalibrationCert.objects.create(instrument=ins, cert_number=f"CAL-{ins.pk:05d}", calibrated_on=cal,
                                               due_on=cal + timedelta(days=365), result="pass",
                                               technician=rng.choice(["R. Singh", "M. Tremblay", "A. Okafor"]))
                made.append(ins)
        # A recall scenario: one failed certificate in a component batch.
        bad = next(i for i in made if i.batch == "TRD-02")
        CalibrationCert.objects.create(instrument=bad, cert_number=f"CAL-{bad.pk:05d}F", result="fail",
                                       calibrated_on=today - timedelta(days=3), due_on=today + timedelta(days=362),
                                       technician="A. Okafor")
        Instrument.objects.filter(pk=bad.pk).update(status="service")
        self.recall_serial = bad.serial

        now = timezone.now().replace(minute=0, second=0, microsecond=0)

        def series(ins, kind):
            rows = []
            for h in range(14 * 24):
                t = now - timedelta(hours=14 * 24 - h)
                level = 3.20 - 0.012 * (h / 24) + 0.08 * math.sin(h / 24 * 2 * math.pi) + rng.gauss(0, 0.01)
                temp = 9.5 + 1.5 * math.sin(h / 24 * 2 * math.pi) + rng.gauss(0, 0.1)
                if kind == "spike" and h in (200, 201):
                    level += 0.9
                if kind == "stuck" and h >= 14 * 24 - 20:
                    level, temp = 2.95, 9.4
                rows.append(Reading(instrument=ins, taken_at=t, level_m=round(level, 3), temperature_c=round(temp, 2)))
            Reading.objects.bulk_create(rows)

        deployed = [i for i in made if i.item_id == products["ll10"].id][:3]
        for ins, kind in zip(deployed, ("normal", "spike", "stuck")):
            Instrument.objects.filter(pk=ins.pk).update(status="deployed")
            series(ins, kind)
        self.monitored = [i.serial for i in deployed]

    def _sell_through(self, rng, products):
        today = timezone.localdate().replace(day=1)
        season = {1: .45, 2: .5, 3: .8, 4: 1.2, 5: 1.5, 6: 1.6, 7: 1.5, 8: 1.4, 9: 1.2, 10: .8, 11: .55, 12: .4}
        rows = []
        for key, base in (("ll10", 120), ("ll30", 90), ("baro", 45), ("mnt20", 12), ("m101a", 60)):
            for back in range(36, 0, -1):
                y, m = today.year, today.month - back
                while m <= 0:
                    y, m = y - 1, m + 12
                growth = 1 + 0.12 * (36 - back) / 12
                for dist, region, share in DISTRIBUTORS:
                    units = max(1, round(base * share * season[m] * growth * rng.uniform(.9, 1.1)))
                    rows.append(SellThrough(company=self.company, distributor=dist, region=region,
                                            item=products[key], month=date(y, m, 1), units=units))
        SellThrough.objects.bulk_create(rows)

    def handle(self, *args, **options):
        super().handle(*args, **options)
        call_command("seed_solinst_suite", slug=self.slug, password=options["password"], stdout=self.stdout)

    def _report(self, password):
        super()._report(password)
        out = self.stdout
        out.write(self.style.SUCCESS(f"Factories: {Site.objects.filter(company=self.company).count()} (one admin controls all)"))
        out.write(f"Instruments: {Instrument.objects.filter(company=self.company).count()}, "
                  f"recall demo serial {self.recall_serial}, monitored loggers {', '.join(self.monitored)}")
        out.write(f"Sell-through rows: {SellThrough.objects.filter(company=self.company).count()}")
        out.write("NOTE: product names, prices and factory sites are illustrative demo data.")

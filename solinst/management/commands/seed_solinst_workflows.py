"""Add fictional records for the extended Solinst walkthrough."""
from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounting.models import TaxCode
from accounting.sales_accounting import get_tax_payable_account
from accounting.seeds import seed_standard_chart_of_accounts, seed_standard_fiscal_year
from accounts.models import Company
from hardware.models import ExchangeRate, SerialNumber
from inventory.models import BOM, BOMLine, Batch, Item, LotConsumption, Stock
from production.models import ProductionOrder, Recipe
from sales.models import Customer, SalesOrder, SalesOrderItem
from solinst import services
from solinst.models import CalibrationCert, CloudSubscription, Instrument, Site
from suite.models import Record
from suite.services import create_record


GUIDE = ("https://www.solinst.com/instruments/dataloggers-and-telemetry-systems/3001-levelogger/"
         "operating-instructions/quick-start-guide/")


class Command(BaseCommand):
    help = "Add the UK hub, routing order, mock build and Cloud plan to the seeded Solinst demo."

    def add_arguments(self, parser):
        parser.add_argument("--slug", default="solinstdemo")

    @transaction.atomic
    def handle(self, *args, **options):
        company = Company.objects.select_for_update().filter(slug=options["slug"]).first()
        if not company:
            raise CommandError("Run seed_solinst_demo first.")
        admin = company.users.filter(role="admin", is_active=True).first()
        sites = {site.code: site for site in Site.objects.filter(company=company)}
        if not admin or not {"GTN-LL", "AUS-EU"} <= sites.keys():
            raise CommandError("This command needs the seeded Solinst sites.")
        today = timezone.localdate()
        for code, rate in (("CAD", "0.74"), ("GBP", "1.28")):
            ExchangeRate.objects.get_or_create(company=company, currency=code, defaults={"usd_per_unit": Decimal(rate)})

        canada, austin = sites["GTN-LL"], sites["AUS-EU"]
        uk = sites.get("UK-DI") or services.create_site(company, {
            "code": "UK-DI", "name": "Solinst UK Distribution", "entity": "Solinst UK",
            "city": "London", "country": "United Kingdom", "focus": "Distribution and field service",
        })
        shelves = {site.code: site.warehouses.filter(warehouse_type="finished_goods").first()
                   for site in (canada, austin, uk)}
        item, _ = Item.objects.get_or_create(company=company, sku="LL6-M10", defaults={
            "name": "Levelogger 6 M10", "category": "finished_good", "unit": "each", "selling_price": 680,
            "purchase_cost": 280, "reorder_point": 12, "safety_stock": 4, "default_warehouse": shelves["GTN-LL"],
        })
        sonde = Item.objects.get(company=company, sku="MANTA20")
        for warehouse, product, qty in ((shelves["GTN-LL"], item, 40), (shelves["UK-DI"], item, 12),
                                        (shelves["UK-DI"], sonde, 6)):
            Stock.objects.get_or_create(warehouse=warehouse, item=product, defaults={"quantity": qty})

        customer, _ = Customer.objects.get_or_create(company=company, name="Pacific Basin Monitoring Demo", defaults={
            "address": "Sacramento, CA, United States",
        })
        self._sales_order(customer, "SOLINST-ROUTING-DEMO", "confirmed", [(sonde, 2), (item, 3)])
        delivered = self._sales_order(customer, "SOLINST-CLOUD-HARDWARE", "delivered", [(item, 1)])
        customer_ca, _ = Customer.objects.get_or_create(company=company, name="Grand River Monitoring Demo",
                                                        defaults={"address": "Georgetown, ON, Canada"})

        seed_standard_chart_of_accounts(company)
        seed_standard_fiscal_year(company, today.year)
        tax_account = get_tax_payable_account(company)
        tax, _ = TaxCode.objects.get_or_create(company=company, code="DEMO-ON-HST", defaults={
            "name": "Demo Ontario HST", "rate": Decimal("13"), "tax_type": "sales", "tax_account": tax_account,
        })
        demo_us_tax, _ = TaxCode.objects.get_or_create(company=company, code="DEMO-US", defaults={
            "name": "Illustrative US sales tax", "rate": Decimal("7.25"), "tax_type": "sales", "tax_account": tax_account,
        })

        line = canada.lines.order_by("pk").first()
        recipe, _ = Recipe.objects.get_or_create(product=item, defaults={"default_line": line})
        work, _ = ProductionOrder.objects.get_or_create(recipe=recipe, line=line, sales_order=delivered, defaults={
            "warehouse": shelves["GTN-LL"], "quantity": 3, "status": "completed",
            "planned_end": timezone.now() + timedelta(days=2),
        })
        bom, _ = BOM.objects.get_or_create(finished_good=item)
        components = BOMLine.objects.filter(bom__finished_good__company=company, bom__finished_good__sku="LL5-M10")
        for component in components.select_related("raw_material"):
            material = component.raw_material
            BOMLine.objects.get_or_create(bom=bom, raw_material=material,
                                          defaults={"quantity": component.quantity, "unit": component.unit})
            lot, _ = Batch.objects.get_or_create(company=company, item=material, batch_number=f"DEMO-IN-{material.pk}",
                                                  defaults={"quantity": component.quantity * 3, "remaining_quantity": 0})
            LotConsumption.objects.get_or_create(production_order=work, lot=lot, defaults={"quantity": component.quantity * 3})
        ready_lot, _ = Batch.objects.get_or_create(
            company=company, item=item, production_order=work, batch_number="DEMO-LL6-CAL",
            defaults={"warehouse": shelves["GTN-LL"], "quantity": 2, "remaining_quantity": 2,
                      "source": "produced", "qa_status": "approved"},
        )
        history_lot, _ = Batch.objects.get_or_create(
            company=company, item=item, production_order=work, batch_number="DEMO-LL6-SHIP",
            defaults={"warehouse": shelves["GTN-LL"], "quantity": 1, "remaining_quantity": 0,
                      "source": "produced", "qa_status": "approved"},
        )
        serial, _ = SerialNumber.objects.get_or_create(company=company, serial=f"LL6-{today.year}-8841", defaults={
            "item": item, "lot": history_lot, "production_order": work, "customer": customer, "sales_order": delivered,
            "status": "shipped", "shipped_on": today - timedelta(days=4), "warranty_expires": today + timedelta(days=361),
        })
        instrument, _ = Instrument.objects.get_or_create(company=company, serial=serial.serial, defaults={
            "hardware_serial": serial, "item": item, "site": canada, "built_on": today - timedelta(days=7),
            "batch": history_lot.batch_number, "firmware": "3.14", "status": "deployed", "customer": customer.name,
        })
        CalibrationCert.objects.get_or_create(instrument=instrument, cert_number="DEMO-CAL-00992", defaults={
            "calibrated_on": today - timedelta(days=6), "due_on": today + timedelta(days=359), "technician": "Demo QA technician",
            "measurements": [{"reference": "25.000", "measured": "25.015"}, {"reference": "85.000", "measured": "84.999"}],
        })
        CloudSubscription.objects.get_or_create(company=company, sim_id="DEMO-SIM-8841", defaults={
            "instrument": instrument, "customer": customer, "plan": "Cloud and SIM Annual",
            "interval": "annual", "charge": Decimal("360"), "starts_on": today - timedelta(days=3),
            "renews_on": today, "tax_code": demo_us_tax,
        })
        ca_instrument = Instrument.objects.filter(company=company, site=canada, hardware_serial__isnull=True).first()
        if ca_instrument:
            CloudSubscription.objects.get_or_create(company=company, sim_id="DEMO-SIM-ONTARIO", defaults={
                "instrument": ca_instrument, "customer": customer_ca, "plan": "Cloud and SIM Monthly",
                "interval": "monthly", "charge": Decimal("34"), "starts_on": today, "renews_on": today + timedelta(days=10),
                "tax_code": tax,
            })
        transition = Record.objects.filter(company=company, kind="transition", data__old_sku="LL5-M10").first()
        if transition:
            updated = {"reserved_spares": "24", "starting_stock": "3400", **transition.data}
            if transition.data != updated:
                transition.data = updated
                transition.save(update_fields=["data"])
        topic = "Barometric compensation in Levelogger 6"
        if not Record.objects.filter(company=company, kind="article", title=topic).exists():
            create_record("article", admin, {
                "title": topic, "product": "Levelogger 6", "source_url": GUIDE, "source_section": "Levelogger 6 Quick Start · Data compensation",
                "body": ("Download the water-level log and the matching barometric log. In Levelogger Software, "
                         "open the data compensation wizard and choose barometric compensation. Select your logger file "
                         "and the barometric reference for the same time span. Check the resulting water level against a "
                         "manual measurement from the site before using it."),
            })
        self.stdout.write(self.style.SUCCESS(f"Extended workflows ready in {company.slug}; build lot {ready_lot.batch_number}."))

    def _sales_order(self, customer, reference, status, goods):
        order, created = SalesOrder.objects.get_or_create(customer=customer, customer_order_reference=reference,
                                                          defaults={"status": status})
        if created:
            total = Decimal(0)
            for item, qty in goods:
                SalesOrderItem.objects.create(sales_order=order, item=item, quantity=qty, unit_price=item.selling_price,
                                              shipped_quantity=qty if status == "delivered" else 0)
                total += item.selling_price * qty
            order.subtotal = order.total_amount = total
            order.save(update_fields=["subtotal", "total_amount"])
        return order

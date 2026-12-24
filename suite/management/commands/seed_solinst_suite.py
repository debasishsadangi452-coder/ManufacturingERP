"""Add HR and business-suite demo data to an existing multi-factory demo company.

Safe to run again: it does nothing once the company has suite records. All
people, customers, notes and figures are invented demo data.

    python manage.py seed_solinst_suite [--slug solinstdemo] [--password ...]
"""
import random
from datetime import time, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from accounts.models import Company, User, generate_username
from inventory.models import Item
from maintenance.models import Equipment, MaintenanceTask
from sales.models import Customer, Invoice, SalesOrder, SalesOrderItem
from solinst.models import Instrument, Site
from suite.models import Record
from suite.services import create_record
from workforce.models import (
    AttendanceRecord, Department, Employee, JobRole, LeaveRequest, LeaveType, PayrollRecord, SafetyIncident, Shift,
    TrainingProgram,
)

FIRST = ["Ava", "Liam", "Noah", "Mia", "Ethan", "Zoe", "Owen", "Isla", "Lucas", "Nora", "Arjun", "Chloe",
         "Mateo", "Priya", "Jonas", "Elena", "Omar", "Grace", "Kofi", "Hana", "Ravi", "Sofia", "Theo", "Amara"]
LAST = ["Tremblay", "Singh", "Martin", "Okafor", "Nguyen", "Roy", "Garcia", "Wilson", "Khan", "Gagnon", "Reyes"]


class Command(BaseCommand):
    help = "Add HR and business-suite demo data to the multi-factory demo company."

    def add_arguments(self, parser):
        parser.add_argument("--slug", default="solinstdemo")
        parser.add_argument("--password", default="", help="If given, also create an HR login with it.")

    @transaction.atomic
    def handle(self, *args, **options):
        company = Company.objects.filter(slug=options["slug"]).first()
        if not company or not Site.objects.filter(company=company).exists():
            raise CommandError("Seed the factory demo first: python manage.py seed_solinst_demo")
        self.company = company
        self.admin = User.objects.filter(company=company, role="admin").order_by("id").first()
        self.rng = random.Random(7)
        self.today = timezone.localdate()
        self.sites = list(Site.objects.filter(company=company).order_by("code"))
        already = Record.objects.filter(company=company).exists()
        self._planning_extras()  # guarded, so existing deployments pick these up too
        if already:
            self._assets_and_quality()
            self.stdout.write("HR and business-suite data already present. Nothing changed.")
            return
        if options["password"] and not User.objects.filter(company=company, role="hr").exists():
            User.objects.create_user(username=generate_username("Hana", "hr", company), password=options["password"],
                                     role="hr", company=company, first_name="Hana")
        people = self._people()
        self._time_and_safety(people)
        self._maintenance()
        self._sales_and_cash()
        self._registers(people)
        self._assets_and_quality()
        self.stdout.write(self.style.SUCCESS(
            f"Added {len(people)} employees and {Record.objects.filter(company=company).count()} HR/business records."))

    def _assets_and_quality(self):
        company, by_code = self.company, {s.code: s for s in self.sites}
        if not Record.objects.filter(company=company, kind="fixed_asset").exists():
            def day_(n):
                return self.today + timedelta(days=n)
            for title_, code, cost, years_ago, life in (
                    ("SMT pick-and-place line", "HAL-EL", 420000, 3, 10), ("Sonde calibration bath", "AUS-EU", 85000, 2, 8),
                    ("Cable extrusion line", "GTN-MT", 310000, 5, 12), ("Liner welding station", "SFE-FL", 96000, 1, 7)):
                self._add("fixed_asset", title=title_, site=by_code.get(code), amount=cost,
                          in_service_on=self.today - timedelta(days=int(365.25 * years_ago)), life_years=life)
            self._add("ncr", title="Pressure transducer drift above tolerance", site=by_code.get("GTN-LL"),
                      product="Levelogger 5", batch="TRD-02", severity="Major", due=day_(-3))
            self._add("ncr", status="contained", title="Label misprint on sonde cases", site=by_code.get("AUS-EU"),
                      severity="Minor", due=day_(10))
            self._add("capa", title="Add drift screening to final test", site=by_code.get("GTN-LL"),
                      ncr="NCR-0001", root_cause="Supplier lot outside spec", due=day_(14))

    def _planning_extras(self):
        """Intercompany transfer, a loaded line, RFQ emails and subscription tiers. Each step runs once."""
        from datetime import datetime

        from production.models import ProductionLine, ProductionOrder
        from sales.models import InboundOrderEmail
        from solinst import services as site_services
        from solinst.models import StockTransfer

        company, by_code = self.company, {s.code: s for s in self.sites}
        if "AUS-EU" in by_code and "KIT-SV" in by_code and not StockTransfer.objects.filter(
                company=company, transfer_price__isnull=False).exists():
            aus_stock = site_services.site_stock(by_code["AUS-EU"])
            for item in Item.objects.filter(company=company, category="finished_good").order_by("id"):
                if aus_stock.get(item.id, 0) < 2:
                    continue
                try:
                    t = site_services.request_transfer(self.admin, item, 2, by_code["AUS-EU"], by_code["KIT-SV"],
                                                       "Stock for distributors (intercompany)")
                    site_services.advance_transfer(self.admin, t, "send")
                    site_services.advance_transfer(self.admin, t, "receive")
                    break
                except Exception:  # noqa: BLE001  (demo data only: try the next item)
                    continue
        line = ProductionLine.objects.filter(company=company, name__startswith="AUS-EU").order_by("id").first()
        template = ProductionOrder.objects.filter(line__company=company).order_by("id").first()
        if line and template and not ProductionOrder.objects.filter(line=line, status="scheduled").exists():
            line.capacity = 20
            line.save(update_fields=["capacity"])
            template.pk = template.id = None
            template.line, template.status, template.quantity = line, "scheduled", 900
            template.order_number = ""
            template.planned_end = timezone.now() + timedelta(days=6)
            template.save()
        if not InboundOrderEmail.objects.filter(company=company, sender="buyer@boreal-consulting.example").exists():
            for sender, subject, body in (
                    ("buyer@boreal-consulting.example", "RFQ: loggers for the spring programme",
                     "Hello,\nPlease quote:\n10 x Levelogger 5 M10\n4 x Barologger 5\nThanks, Boreal Environmental"),
                    ("procurement@hydro-prairie.example", "Quote request",
                     "Please quote:\n3 x Eureka Manta+ 20 Sonde\n2 x Model 101 Water Level Meter 30 m")):
                InboundOrderEmail.objects.create(company=company, sender=sender, subject=subject, raw_body=body,
                                                 status="received")
        for r in Record.objects.filter(company=company, kind="subscription"):
            if not r.data.get("tier"):
                r.data = {**r.data, "tier": "Premium analytics" if int(r.data.get("devices") or 0) >= 20 else "Standard"}
                r.save(update_fields=["data"])

    def _day(self, offset):
        return self.today + timedelta(days=offset)

    def _add(self, kind, status=None, **values):
        payload = {k: (v.pk if hasattr(v, "pk") else str(v)) for k, v in values.items() if v is not None}
        return create_record(kind, self.admin, payload, status=status)

    def _people(self):
        people = []
        for s, site in enumerate(self.sites):
            dept = Department.objects.create(company=self.company, name=site.name, code=site.code)
            roles = [JobRole.objects.create(name=n, department=dept, erp_role="production")
                     for n in ("Plant Supervisor", "Assembler", "Technician")]
            for i in range(6):
                n = s * 6 + i
                first, last = FIRST[n % len(FIRST)], LAST[(n * 3) % len(LAST)]
                person = Employee.objects.create(
                    company=self.company, first_name=first, last_name=last, department=dept,
                    job_role=roles[0 if i == 0 else 1 + i % 2],
                    email=f"{first}.{last}.{n}@{self.company.slug}.example".lower(),
                    shift=("morning", "afternoon", "night")[i % 3],
                    date_joined=self._day(-self.rng.randint(60, 2500)))
                if i == 0:
                    dept.manager = person
                    dept.save(update_fields=["manager"])
                people.append(person)
        # Link the production login to a person so self-service screens have a profile.
        worker = User.objects.filter(company=self.company, role="production").first()
        if worker:
            Employee.objects.filter(pk=people[1].pk).update(user=worker)
        return people

    def _time_and_safety(self, people):
        for kind, start, end in (("morning", 6, 14), ("afternoon", 14, 22), ("night", 22, 6)):
            Shift.objects.create(company=self.company, name=f"{kind.title()} shift", shift_type=kind,
                                 start_time=time(start), end_time=time(end), status="active")
        month_end = self.today.replace(day=1) - timedelta(days=1)
        for i, p in enumerate(people):
            status = "late" if i % 11 == 0 else "absent" if i % 17 == 0 else "present"
            AttendanceRecord.objects.create(employee=p, date=self.today, status=status,
                                            working_hours=0 if status == "absent" else 8)
            basic = Decimal(self.rng.randrange(3800, 6800, 50))
            PayrollRecord.objects.create(employee=p, month=month_end.month, year=month_end.year, basic_salary=basic,
                                         deductions=basic / 5, net_pay=basic - basic / 5, total_working_hours=168)
        annual, _ = LeaveType.objects.get_or_create(code="AL", defaults={"name": "Annual leave", "annual_quota": 20})
        for p in (people[3], people[14], people[27]):
            LeaveRequest.objects.create(employee=p, leave_type=annual, start_date=self._day(14),
                                        end_date=self._day(18), reason="Family holiday")
        course = TrainingProgram.objects.create(name="Chemical handling refresher", program_type="safety",
                                                due_date=self._day(30), mandatory=True, status="ongoing")
        course.enrolled_employees.set(people[:12])
        SafetyIncident.objects.create(title="Solvent splash at liner bench", description="Minor; eyewash used.",
                                      employee=people[25], department=people[25].department, severity="medium",
                                      status="investigating", incident_date=timezone.now() - timedelta(days=4),
                                      reported_by=self.admin)

    def _maintenance(self):
        for n, site in enumerate(self.sites):
            line = site.lines.order_by("id").first()
            if not line:
                continue
            health = 62 if site.code == "AUS-EU" else 94
            machine = Equipment.objects.create(name=f"{site.code} test bench", line=line, health=health,
                                               last_maintenance=self._day(-60), next_maintenance=self._day(5 + n * 7))
            MaintenanceTask.objects.create(equipment=machine, task_type="preventive", status="scheduled",
                                           priority="high" if health < 70 else "medium",
                                           scheduled_date=timezone.now() + timedelta(days=5 + n * 7),
                                           description="Calibrate reference standards and inspect seals")

    def _sales_and_cash(self):
        customers = list(Customer.objects.filter(company=self.company).order_by("id"))
        flute = Item.objects.filter(company=self.company, sku="FLUTE-WTR").first()
        if flute and customers:
            order = SalesOrder.objects.create(customer=customers[-1], status="confirmed")
            SalesOrderItem.objects.create(sales_order=order, item=flute, quantity=9)
            SalesOrder.objects.filter(pk=order.pk).update(total_amount=flute.selling_price * 9)
        delivered = SalesOrder.objects.filter(customer__company=self.company, status="delivered").order_by("id")[:3]
        for i, order in enumerate(delivered):
            Invoice.objects.create(company=self.company, sales_order=order, customer=order.customer,
                                   invoice_date=self._day(-35 + i * 10), due_date=self._day(-5 + i * 10),
                                   subtotal=order.total_amount, total_amount=order.total_amount)

    def _registers(self, people):
        site = {s.code: s for s in self.sites}
        add, day = self._add, self._day
        add("job_opening", title="Electronics Assembler", site=site.get("HAL-EL"), headcount=2, amount=52000,
            due=day(45))
        add("job_opening", title="Sonde Calibration Technician", site=site.get("AUS-EU"), headcount=1, amount=68000,
            due=day(30))
        for name, position, code, status in (
                ("Maya Chen", "Electronics Assembler", "HAL-EL", "interview"),
                ("Daniel Brooks", "Sonde Calibration Technician", "AUS-EU", "offer"),
                ("Farah Aziz", "Electronics Assembler", "HAL-EL", "applied")):
            add("candidate", status=status, title=name, position=position, site=site.get(code), source="Website")
        add("review", title="2026 annual review", employee=people[1], rating="4",
            goals="Cross-train on sonde assembly", due=day(10))
        add("review", status="submitted", title="2026 annual review", employee=people[7], rating="3", due=day(3))
        add("succession", status="developing", title="Georgetown Plant Supervisor", employee=people[2],
            site=site.get("GTN-LL"), readiness="1 year")
        add("compensation", title="Promotion to lead technician", employee=people[8], amount=71000, due=day(30))
        for person in people[:4]:
            add("benefit", title="Health and dental", employee=person, amount=240)
        add("hr_case", title="Overtime missing from last pay", category="Payroll", details="4 hours on the 3rd.")
        for name, customer, value, status in (
                ("Provincial groundwater network refresh", "Ministry of Environment Lab", 185000, "quoted"),
                ("Mine dewatering monitoring", "Northern Mining Co.", 96000, "qualified"),
                ("Landfill sonde replacement", "Coastal Remediation Group", 24000, "lead")):
            add("opportunity", status=status, title=name, customer=customer, amount=value, due=day(40))
        add("project", status="active", title="Contaminated-site liner programme", site=site.get("SFE-FL"),
            customer="Granite State Geotechnical", amount=140000, spent=83000, due=day(75))
        add("project", title="Levelogger production cell upgrade", site=site.get("GTN-LL"), amount=60000,
            due=day(120))
        serials = list(Instrument.objects.filter(company=self.company, batch="TRD-02").order_by("serial")
                       .values_list("serial", flat=True))
        for i, serial in enumerate(serials[:3]):
            add("service_order", title="Readings drift against manual dips", serial=serial,
                failure_mode="Pressure sensor drift", site=site.get("KIT-SV"), due=day(i + 2))
        add("service_order", title="Logger will not wake", failure_mode="Battery", site=site.get("KIT-SV"))
        add("engineering_change", status="review", title="Revised transducer seal", product="Levelogger 5",
            reason="Drift seen in batch TRD-02", due=day(21))
        add("transition", title="Levelogger 6 M10", old_sku="LL5-M10", due=day(120))
        for customer, devices, value, offset, status in (
                ("Boreal Environmental Consulting", 12, 4320, 20, "renewal_due"),
                ("Hydro Prairie Services", 30, 9900, 200, "active")):
            add("subscription", status=status, title="Cloud data plan", customer=customer, devices=devices,
                amount=value, due=day(offset))
        period = (self.today.replace(day=1) - timedelta(days=1)).strftime("%B %Y")
        for s in self.sites:
            add("sustainability", title=period, site=s, energy_kwh=self.rng.randrange(18000, 52000, 100),
                water_m3=self.rng.randrange(80, 400), waste_kg=self.rng.randrange(300, 1500, 10))
        # Illustrative notes only: replace with the manufacturer's own manuals before real use.
        for topic, product, body in (
                ("Logger readings drift from manual dips", "Levelogger",
                 "Compare with a manual dip, check barometric compensation and the cable length, then send the unit "
                 "for calibration if the offset persists."),
                ("Logger not detected by the PC interface", "Levelogger",
                 "Clean the optical window, reseat the reader, update the software and try another USB port."),
                ("Dissolved oxygen reading is unstable", "Manta+",
                 "Inspect the optical cap for fouling, rinse with clean water and recalibrate in air-saturated water."),
                ("Battery life is short", "LevelSender",
                 "Lengthen the transmit interval, check signal strength at the well and replace the battery pack.")):
            add("article", title=topic, product=product, body=body)

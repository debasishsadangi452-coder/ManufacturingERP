"""Multi-factory operations for an instrumentation manufacturer.

One company (tenant), many factories. A Site groups the existing warehouses and
production lines of one plant; everything transactional (stock, work orders,
sales) stays in the core tables, so every standard ERP screen keeps working.
These tables add what the core lacks: the site layer, inter-site transfers,
serialised instruments with calibration history and field readings, and
distributor sell-through for forecasting.
"""
from django.conf import settings
from django.db import models


def _company_fk():
    return models.ForeignKey("accounts.Company", on_delete=models.CASCADE, related_name="+")


class Site(models.Model):
    company = _company_fk()
    code = models.CharField(max_length=12)
    name = models.CharField(max_length=120)
    entity = models.CharField(max_length=80, help_text="Legal entity / brand that operates the plant.")
    city = models.CharField(max_length=80)
    country = models.CharField(max_length=60)
    focus = models.CharField(max_length=160, blank=True, default="")
    is_active = models.BooleanField(default=True)
    warehouses = models.ManyToManyField("inventory.Warehouse", blank=True, related_name="sites")
    lines = models.ManyToManyField("production.ProductionLine", blank=True, related_name="sites")

    class Meta:
        unique_together = ("company", "code")
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} {self.name}"


class SiteAccess(models.Model):
    """Restricts a non-admin user to specific factories. Users with no rows see
    every site of the company; admins always see every site."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="site_access")
    site = models.ForeignKey(Site, on_delete=models.CASCADE, related_name="access")

    class Meta:
        unique_together = ("user", "site")


class StockTransfer(models.Model):
    STATUS = [("requested", "Requested"), ("in_transit", "In transit"),
              ("received", "Received"), ("cancelled", "Cancelled")]

    company = _company_fk()
    number = models.CharField(max_length=20)
    item = models.ForeignKey("inventory.Item", on_delete=models.CASCADE, related_name="+")
    quantity = models.FloatField()
    from_site = models.ForeignKey(Site, on_delete=models.PROTECT, related_name="transfers_out")
    to_site = models.ForeignKey(Site, on_delete=models.PROTECT, related_name="transfers_in")
    from_warehouse = models.ForeignKey("inventory.Warehouse", on_delete=models.PROTECT, related_name="+")
    to_warehouse = models.ForeignKey("inventory.Warehouse", on_delete=models.PROTECT, related_name="+")
    status = models.CharField(max_length=12, choices=STATUS, default="requested")
    transfer_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True,
                                         help_text="Unit price when the sites belong to different entities.")
    note = models.CharField(max_length=200, blank=True, default="")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)
    shipped_at = models.DateTimeField(null=True, blank=True)
    received_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("company", "number")
        ordering = ["-id"]


class Instrument(models.Model):
    """One serialised unit (a Levelogger, a sonde...) with its build record."""

    STATUS = [("in_stock", "In stock"), ("deployed", "Deployed"), ("service", "In service"),
              ("retired", "Retired")]

    company = _company_fk()
    serial = models.CharField(max_length=40)
    item = models.ForeignKey("inventory.Item", on_delete=models.CASCADE, related_name="+")
    site = models.ForeignKey(Site, on_delete=models.PROTECT, related_name="instruments", help_text="Built at.")
    firmware = models.CharField(max_length=20, blank=True, default="")
    built_on = models.DateField()
    status = models.CharField(max_length=10, choices=STATUS, default="in_stock")
    customer = models.CharField(max_length=160, blank=True, default="")
    location = models.CharField(max_length=160, blank=True, default="", help_text="Monitoring well / station.")
    batch = models.CharField(max_length=40, blank=True, default="", help_text="Component batch used in the build.")
    hardware_serial = models.OneToOneField("hardware.SerialNumber", null=True, blank=True, on_delete=models.SET_NULL,
                                           related_name="instrument")

    class Meta:
        unique_together = ("company", "serial")
        ordering = ["serial"]


class CalibrationCert(models.Model):
    instrument = models.ForeignKey(Instrument, on_delete=models.CASCADE, related_name="certs")
    cert_number = models.CharField(max_length=30)
    calibrated_on = models.DateField()
    due_on = models.DateField()
    result = models.CharField(max_length=10, choices=[("pass", "Pass"), ("fail", "Fail")], default="pass")
    technician = models.CharField(max_length=80, blank=True, default="")
    measurements = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ["-calibrated_on", "-id"]


class Reading(models.Model):
    """A field measurement uploaded from a logger (Solinst Cloud style)."""

    instrument = models.ForeignKey(Instrument, on_delete=models.CASCADE, related_name="readings")
    taken_at = models.DateTimeField(db_index=True)
    level_m = models.FloatField()
    temperature_c = models.FloatField()

    class Meta:
        ordering = ["taken_at"]


class SellThrough(models.Model):
    """Units a distributor sold in a month: the seasonality signal for forecasts."""

    company = _company_fk()
    distributor = models.CharField(max_length=120)
    region = models.CharField(max_length=60)
    item = models.ForeignKey("inventory.Item", on_delete=models.CASCADE, related_name="+")
    month = models.DateField(help_text="First day of the month.")
    units = models.PositiveIntegerField()

    class Meta:
        ordering = ["month"]


class CloudSubscription(models.Model):
    company = _company_fk()
    instrument = models.ForeignKey(Instrument, on_delete=models.PROTECT, related_name="cloud_plans")
    customer = models.ForeignKey("sales.Customer", on_delete=models.PROTECT, related_name="cloud_plans")
    sim_id = models.CharField(max_length=60)
    plan = models.CharField(max_length=100)
    interval = models.CharField(max_length=8, choices=[("monthly", "Monthly"), ("annual", "Annual")])
    charge = models.DecimalField(max_digits=10, decimal_places=2)
    tax_code = models.ForeignKey("accounting.TaxCode", null=True, blank=True, on_delete=models.PROTECT)
    starts_on = models.DateField()
    renews_on = models.DateField()
    reminder_days = models.PositiveSmallIntegerField(default=14)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["renews_on", "id"]
        constraints = [models.UniqueConstraint(fields=["company", "sim_id"], name="solinst_unique_sim")]


class CloudBill(models.Model):
    subscription = models.ForeignKey(CloudSubscription, on_delete=models.PROTECT, related_name="bills")
    invoice = models.OneToOneField("sales.Invoice", on_delete=models.PROTECT, related_name="cloud_bill")
    period_start = models.DateField()
    period_end = models.DateField()
    deferred_amount = models.DecimalField(max_digits=12, decimal_places=2)
    recognized_entry = models.OneToOneField("accounting.JournalEntry", null=True, blank=True, on_delete=models.PROTECT)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["subscription", "period_start"], name="solinst_unique_cloud_period")]

"""Serialized hardware: unit serial numbers, multi-currency price lists,
document localisation and warranty returns. Everything hangs off the core
inventory / sales tables, so companies that set nothing up here are unaffected.
"""
from django.db import models

CURRENCIES = [("USD", "US Dollar"), ("EUR", "Euro"), ("CAD", "Canadian Dollar"), ("GBP", "British Pound")]
LANGUAGES = [("en", "English"), ("fr", "Français"), ("es", "Español")]
SEGMENTS = [("d2c", "Direct to consumer"), ("b2b", "B2B enterprise / partner")]
PACKAGING = [("retail", "Retail box"), ("bulk", "Bulk polybag")]


def _company_fk():
    return models.ForeignKey("accounts.Company", on_delete=models.CASCADE, related_name="+")


class SerialRule(models.Model):
    """Marks an item as serialised: every produced unit gets a serial number."""

    company = _company_fk()
    item = models.OneToOneField("inventory.Item", on_delete=models.CASCADE, related_name="serial_rule")
    prefix = models.CharField(max_length=40, help_text="e.g. BS-{year}-ENT-")
    digits = models.PositiveSmallIntegerField(default=4)
    warranty_months = models.PositiveSmallIntegerField(default=12)

    def __str__(self):
        return f"{self.item} -> {self.prefix}"


class SerialNumber(models.Model):
    STATUS = [
        ("in_stock", "In stock"),
        ("shipped", "Shipped"),
        ("returned", "Returned"),
        ("scrapped", "Scrapped"),
    ]

    company = _company_fk()
    item = models.ForeignKey("inventory.Item", on_delete=models.CASCADE, related_name="serials")
    serial = models.CharField(max_length=60)
    status = models.CharField(max_length=12, choices=STATUS, default="in_stock")
    lot = models.ForeignKey(
        "inventory.Batch", null=True, blank=True, on_delete=models.SET_NULL, related_name="serials")
    production_order = models.ForeignKey(
        "production.ProductionOrder", null=True, blank=True, on_delete=models.SET_NULL, related_name="serials")
    sales_order = models.ForeignKey(
        "sales.SalesOrder", null=True, blank=True, on_delete=models.SET_NULL, related_name="serials")
    customer = models.ForeignKey(
        "sales.Customer", null=True, blank=True, on_delete=models.SET_NULL, related_name="serials")
    shipped_on = models.DateField(null=True, blank=True)
    warranty_expires = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["serial"]
        constraints = [models.UniqueConstraint(fields=["company", "serial"], name="uniq_serial_per_company")]

    def __str__(self):
        return self.serial


class ExchangeRate(models.Model):
    """US dollars per one unit of `currency` (the books are kept in USD)."""

    company = _company_fk()
    currency = models.CharField(max_length=3, choices=CURRENCIES)
    usd_per_unit = models.DecimalField(max_digits=12, decimal_places=6)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["company", "currency"], name="uniq_fx_per_company")]


class ProductPrice(models.Model):
    company = _company_fk()
    item = models.ForeignKey("inventory.Item", on_delete=models.CASCADE, related_name="currency_prices")
    currency = models.CharField(max_length=3, choices=CURRENCIES)
    segment = models.CharField(max_length=3, choices=SEGMENTS)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["item__name", "segment", "currency"]
        constraints = [models.UniqueConstraint(
            fields=["item", "currency", "segment"], name="uniq_price_item_currency_segment")]


class CustomerProfile(models.Model):
    customer = models.OneToOneField(
        "sales.Customer", on_delete=models.CASCADE, related_name="hardware_profile")
    segment = models.CharField(max_length=3, choices=SEGMENTS, default="b2b")
    currency = models.CharField(max_length=3, choices=CURRENCIES, default="USD")
    language = models.CharField(max_length=2, choices=LANGUAGES, default="en")
    country = models.CharField(max_length=60, blank=True, default="")
    packaging = models.CharField(max_length=6, choices=PACKAGING, default="bulk")


class OrderDocument(models.Model):
    """Currency, language and agreed foreign prices fixed when an order is taken."""

    sales_order = models.OneToOneField(
        "sales.SalesOrder", on_delete=models.CASCADE, related_name="hardware_document")
    currency = models.CharField(max_length=3, choices=CURRENCIES, default="USD")
    language = models.CharField(max_length=2, choices=LANGUAGES, default="en")
    usd_per_unit = models.DecimalField(max_digits=12, decimal_places=6, default=1)
    packaging = models.CharField(max_length=6, choices=PACKAGING, default="bulk")
    # {item_id: unit price in `currency`}
    unit_prices = models.JSONField(default=dict, blank=True)


class ReturnAuthorization(models.Model):
    STATUS = [
        ("requested", "Requested"),
        ("approved", "Approved"),
        ("received", "Received"),
        ("inspected", "Inspected"),
        ("replaced", "Replaced"),
        ("rejected", "Rejected"),
    ]
    FAULTS = [
        ("sensor", "Pressure sensor failure"),
        ("battery", "Battery / charging failure"),
        ("connectivity", "Bluetooth connectivity"),
        ("delamination", "Foam / fabric wear or delamination"),
        ("other", "Other"),
    ]

    company = _company_fk()
    rma_number = models.CharField(max_length=30, blank=True, default="")
    serial = models.ForeignKey(SerialNumber, on_delete=models.CASCADE, related_name="returns")
    customer = models.ForeignKey(
        "sales.Customer", on_delete=models.CASCADE, related_name="hardware_returns")
    fault = models.CharField(max_length=20, choices=FAULTS)
    description = models.TextField(blank=True, default="")
    average_daily_steps = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=STATUS, default="requested")
    under_warranty = models.BooleanField(default=False)
    inspection_notes = models.TextField(blank=True, default="")
    replacement_serial = models.ForeignKey(
        SerialNumber, null=True, blank=True, on_delete=models.SET_NULL, related_name="replaces")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.rma_number:
            self.rma_number = f"RMA-{self.id:05d}"
            type(self).objects.filter(pk=self.pk).update(rma_number=self.rma_number)

    def __str__(self):
        return self.rma_number

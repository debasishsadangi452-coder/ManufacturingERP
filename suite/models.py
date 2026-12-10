"""One table behind the simple HR and business registers (see registry.py).

The core ERP (inventory, production, sales, accounting, workforce...) keeps its
own typed tables; these are the lighter modules where a status list with a few
fields is enough.
"""
from django.conf import settings
from django.db import models


class Record(models.Model):
    company = models.ForeignKey("accounts.Company", on_delete=models.CASCADE, related_name="+")
    kind = models.CharField(max_length=30)
    number = models.CharField(max_length=20)
    title = models.CharField(max_length=200)
    status = models.CharField(max_length=20)
    site = models.ForeignKey("solinst.Site", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    employee = models.ForeignKey("workforce.Employee", null=True, blank=True, on_delete=models.SET_NULL,
                                 related_name="+")
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL,
                              related_name="+")
    amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    due = models.DateField(null=True, blank=True)
    data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("company", "kind", "number")
        indexes = [models.Index(fields=["company", "kind", "status"])]
        ordering = ["-id"]

"""Hooks that keep serial numbers in step with lots, without touching the
production, QA or dispatch code."""
from django.db.models.signals import post_save
from django.dispatch import receiver

from inventory.models import Batch
from sales.models import ShipmentLot

from . import services


@receiver(post_save, sender=Batch, dispatch_uid="hardware_serialise_lot")
def serialise_lot(sender, instance, created, raw=False, **kwargs):
    if raw:
        return
    # A finished lot off the line (not a QA split of an existing lot).
    if created and instance.source == "produced" and instance.parent_id is None:
        services.generate_serials(instance)
    elif not created and instance.qa_status in ("rejected", "scrapped"):
        instance.serials.filter(status="in_stock").update(status="scrapped")


@receiver(post_save, sender=ShipmentLot, dispatch_uid="hardware_ship_serials")
def ship_serials(sender, instance, created, raw=False, **kwargs):
    if created and not raw:
        services.assign_to_shipment(instance)

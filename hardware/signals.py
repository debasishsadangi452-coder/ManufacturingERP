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
    if created and instance.source == "produced":
        order = instance.production_order
        if instance.parent_id:  # QA split part of an existing lot off
            services.split_serials(instance)
        elif order and order.rework_source_lot_id:  # output of a rework order
            services.move_reworked_serials(instance, order.rework_source_lot_id)
        else:  # new units off the line
            services.generate_serials(instance)
    elif not created and instance.qa_status in ("rejected", "scrapped"):
        instance.serials.filter(status="in_stock").update(status="scrapped")


@receiver(post_save, sender=ShipmentLot, dispatch_uid="hardware_ship_serials")
def ship_serials(sender, instance, created, raw=False, **kwargs):
    if created and not raw:
        services.assign_to_shipment(instance)

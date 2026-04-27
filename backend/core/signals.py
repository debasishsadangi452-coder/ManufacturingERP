from django.db.models.signals import post_save
from django.dispatch import receiver
from production.models import ProductionOrder, RecipeIngredient
from quality.models import QualityCheck
from inventory.models import Stock, InventoryRequest, Item
from sales.models import SalesOrder, SalesOrderItem
from core.models import Notification
from django.db.models import F

@receiver(post_save, sender=ProductionOrder)
def handle_production_order_change(sender, instance, created, **kwargs):
    # 1. Trigger Quality Check on Completion
    if instance.status == "completed":
        if not QualityCheck.objects.filter(production_order=instance).exists():
            QualityCheck.objects.create(
                production_order=instance,
                status="pending",
                test_type="Post-Production",
                parameter="Visual & Weight"
            )
            Notification.objects.create(
                recipient_role="quality",
                message=f"New batch #{instance.id} requires inspection.",
                related_id=instance.id,
                related_type="ProductionOrder"
            )

    # 2. Check for material shortage on creation
    if created:
        ingredients = RecipeIngredient.objects.filter(recipe=instance.recipe)
        shortages = []
        for ing in ingredients:
            required = ing.quantity * instance.quantity
            stock = Stock.objects.filter(item=ing.item, warehouse=instance.warehouse).first()
            current_qty = stock.quantity if stock else 0
            
            if current_qty < required:
                shortages.append(ing.item.name)
                # Create Inventory Request
                InventoryRequest.objects.create(
                    item=ing.item,
                    warehouse=instance.warehouse,
                    quantity=required - current_qty,
                    production_order=instance,
                    status="pending"
                )
        
        if shortages:
            Notification.objects.create(
                recipient_role="store",
                message=f"Material shortage for Production #{instance.id}: {', '.join(shortages)}",
                related_id=instance.id,
                related_type="ProductionOrder"
            )

@receiver(post_save, sender=QualityCheck)
def handle_quality_check_change(sender, instance, **kwargs):
    if instance.status == "approved":
        Notification.objects.create(
            recipient_role="store",
            message=f"Batch for Production #{instance.production_order.id} APPROVED and ready for release.",
            related_id=instance.production_order.id,
            related_type="ProductionOrder"
        )
    elif instance.status == "rejected":
        Notification.objects.create(
            recipient_role="production",
            message=f"Batch for Production #{instance.production_order.id} REJECTED.",
            related_id=instance.production_order.id,
            related_type="ProductionOrder"
        )

@receiver(post_save, sender=Stock)
def handle_stock_threshold(sender, instance, **kwargs):
    # Low stock threshold trigger (e.g., < 50 units)
    if instance.quantity < 50 and instance.item.category == "raw_material":
        # Check if already notified or requested
        if not Notification.objects.filter(message__contains=f"Low stock: {instance.item.name}", is_read=False).exists():
            Notification.objects.create(
                recipient_role="store",
                message=f"Low stock: {instance.item.name} ({instance.quantity} {instance.item.unit} left). Consider Procurement.",
                related_id=instance.item.id,
                related_type="Item"
            )

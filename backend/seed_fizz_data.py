import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'freshfizz_erp.settings')
django.setup()

from inventory.models import Warehouse, Item, Stock
from procurement.models import Vendor, VendorPriceList
from production.models import ProductionLine
from decimal import Decimal

def seed_fizz_data():
    print("Seeding FreshFizz Data...")

    # 1. Warehouses
    wh_main, _ = Warehouse.objects.get_or_create(name="Fizz Central Warehouse", location="Chicago, IL")
    wh_raw, _ = Warehouse.objects.get_or_create(name="Fizz Raw Materials Hub", location="Gary, IN")
    wh_dist, _ = Warehouse.objects.get_or_create(name="Fizz Distribution Center", location="Naperville, IL")

    # 2. Items
    items_data = [
        {"name": "Fizz Classic Syrup (20L)", "category": "raw_material", "unit": "drum"},
        {"name": "Fizz Diet Concentrate (10L)", "category": "raw_material", "unit": "drum"},
        {"name": "Carbon Dioxide (CO2)", "category": "raw_material", "unit": "kg"},
        {"name": "Glass Bottles (500ml)", "category": "raw_material", "unit": "crate"},
        {"name": "Aluminum Cans (330ml)", "category": "raw_material", "unit": "pallet"},
        {"name": "Fizz Classic 500ml", "category": "finished_good", "unit": "bottle"},
        {"name": "Fizz Diet 330ml", "category": "finished_good", "unit": "can"},
    ]

    for item_info in items_data:
        item, created = Item.objects.get_or_create(
            name=item_info["name"],
            defaults={"category": item_info["category"], "unit": item_info["unit"]}
        )
        if created:
            # Initial stock
            Stock.objects.get_or_create(item=item, warehouse=wh_raw, defaults={"quantity": 100})

    # 3. Vendors
    vendor_syrup, _ = Vendor.objects.get_or_create(
        name="Global Syrup Corp",
        defaults={"email": "sales@globalsyrup.com", "category": "raw_material", "rating": 4.8}
    )
    vendor_pack, _ = Vendor.objects.get_or_create(
        name="EcoPack Solutions",
        defaults={"email": "orders@ecopack.com", "category": "packaging", "rating": 4.5}
    )

    # 4. Vendor Prices
    syrup_item = Item.objects.get(name="Fizz Classic Syrup (20L)")
    VendorPriceList.objects.get_or_create(
        vendor=vendor_syrup,
        item=syrup_item,
        defaults={"unit_price": Decimal("150.00"), "lead_time_days": 3}
    )

    # 5. Production Lines
    line_a, _ = ProductionLine.objects.get_or_create(name="Fizz Bottling Line A", defaults={"location": "Main Facility", "capacity": 1000})
    line_b, _ = ProductionLine.objects.get_or_create(name="Fizz Canning Line B", defaults={"location": "Main Facility", "capacity": 1500})

    # 6. Recipes
    classic_product = Item.objects.get(name="Fizz Classic 500ml")
    diet_product = Item.objects.get(name="Fizz Diet 330ml")
    
    syrup_item = Item.objects.get(name="Fizz Classic Syrup (20L)")
    diet_concentrate = Item.objects.get(name="Fizz Diet Concentrate (10L)")
    co2_item = Item.objects.get(name="Carbon Dioxide (CO2)")
    bottle_item = Item.objects.get(name="Glass Bottles (500ml)")
    can_item = Item.objects.get(name="Aluminum Cans (330ml)")

    from production.models import Recipe, RecipeIngredient, ProductionOrder

    recipe_classic, _ = Recipe.objects.get_or_create(product=classic_product)
    RecipeIngredient.objects.get_or_create(recipe=recipe_classic, item=syrup_item, defaults={"quantity": 0.05})
    RecipeIngredient.objects.get_or_create(recipe=recipe_classic, item=co2_item, defaults={"quantity": 0.01})
    RecipeIngredient.objects.get_or_create(recipe=recipe_classic, item=bottle_item, defaults={"quantity": 1.0})

    recipe_diet, _ = Recipe.objects.get_or_create(product=diet_product)
    RecipeIngredient.objects.get_or_create(recipe=recipe_diet, item=diet_concentrate, defaults={"quantity": 0.03})
    RecipeIngredient.objects.get_or_create(recipe=recipe_diet, item=co2_item, defaults={"quantity": 0.01})
    RecipeIngredient.objects.get_or_create(recipe=recipe_diet, item=can_item, defaults={"quantity": 1.0})

    # 7. Production Orders (Batches)
    now = timezone.now()
    ProductionOrder.objects.get_or_create(
        recipe=recipe_classic,
        quantity=5000,
        warehouse=wh_dist,
        defaults={
            "line": line_a,
            "status": "running",
            "start_time": now - timedelta(hours=2),
            "end_time": now + timedelta(hours=3)
        }
    )

    ProductionOrder.objects.get_or_create(
        recipe=recipe_diet,
        quantity=8000,
        warehouse=wh_dist,
        defaults={
            "line": line_b,
            "status": "scheduled",
            "start_time": now + timedelta(hours=1),
            "end_time": now + timedelta(hours=6)
        }
    )

    # 8. Equipment & Maintenance
    from maintenance.models import Equipment, MaintenanceTask
    
    # Bottling Line A Equipment
    filler_a, _ = Equipment.objects.get_or_create(
        name="Rotary Filler #1 (Line A)", 
        line=line_a, 
        defaults={"status": "running", "health": 92, "uptime": 98.5}
    )
    capper_a, _ = Equipment.objects.get_or_create(
        name="Automatic Capper #1 (Line A)", 
        line=line_a, 
        defaults={"status": "running", "health": 85, "uptime": 96.2}
    )
    
    # Canning Line B Equipment
    seamer_b, _ = Equipment.objects.get_or_create(
        name="High-Speed Seamer #2 (Line B)", 
        line=line_b, 
        defaults={"status": "running", "health": 68, "uptime": 91.0} # Low health to trigger AI alerts
    )
    labeler_b, _ = Equipment.objects.get_or_create(
        name="Sleeve Labeler #2 (Line B)", 
        line=line_b, 
        defaults={"status": "running", "health": 89, "uptime": 97.8}
    )

    # Maintenance Tasks
    MaintenanceTask.objects.get_or_create(
        equipment=seamer_b,
        task_type="preventive",
        priority="high",
        defaults={
            "status": "scheduled",
            "assignee": "John Tech",
            "scheduled_date": now + timedelta(days=1),
            "estimated_duration": "4 hours",
            "description": "Critical bearing replacement and lubrication."
        }
    )
    
    MaintenanceTask.objects.get_or_create(
        equipment=capper_a,
        task_type="corrective",
        priority="medium",
        defaults={
            "status": "requested",
            "assignee": "Sarah Eng",
            "scheduled_date": now + timedelta(days=2),
            "estimated_duration": "2 hours",
            "description": "Sensory calibration issue reported by line operator."
        }
    )

    print("FreshFizz Seeding Complete!")

if __name__ == "__main__":
    from django.utils import timezone
    from datetime import timedelta
    seed_fizz_data()

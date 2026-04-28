import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'freshfizz_erp.settings')
django.setup()

from inventory.models import Warehouse, Item, Stock
from procurement.models import Vendor, VendorPriceList
from production.models import ProductionLine
from logistics.models import Vehicle, DeliveryRoute, Shipment, ShipmentItem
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
            # Initial stock in both raw hub and distribution for testing
            Stock.objects.get_or_create(item=item, warehouse=wh_raw, defaults={"quantity": 1000})
            Stock.objects.get_or_create(item=item, warehouse=wh_dist, defaults={"quantity": 10000})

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

    # 9. Workforce
    from workforce.models import Department, JobRole, Employee, Shift
    
    dept_prod, _ = Department.objects.get_or_create(name="Core Production", defaults={"code": "PROD"})
    dept_hr, _ = Department.objects.get_or_create(name="Human Capital", defaults={"code": "HR"})
    dept_log, _ = Department.objects.get_or_create(name="Logistics & Fleet", defaults={"code": "LOG"})
    dept_qc, _ = Department.objects.get_or_create(name="Quality Assurance", defaults={"code": "QC"})

    role_mgr, _ = JobRole.objects.get_or_create(name="Production Manager", department=dept_prod, defaults={"erp_role": "production"})
    role_hr, _ = JobRole.objects.get_or_create(name="HR Director", department=dept_hr, defaults={"erp_role": "hr"})
    
    shift_day, _ = Shift.objects.get_or_create(name="Alpha Day Shift", defaults={"start_time": "08:00", "end_time": "16:00", "shift_type": "day", "capacity": 25})
    shift_night, _ = Shift.objects.get_or_create(name="Omega Night Shift", defaults={"start_time": "16:00", "end_time": "00:00", "shift_type": "night", "capacity": 15})

    # Create an employee for the admin user if not exists
    from django.contrib.auth import get_user_model
    User = get_user_model()
    admin_user = User.objects.get(username="admin_user")
    
    Employee.objects.get_or_create(
        user=admin_user,
        defaults={
            "employee_id": "EMP001",
            "first_name": "System",
            "last_name": "Administrator",
            "email": "admin@freshfizz.com",
            "department": dept_hr,
            "job_role": role_hr,
            "role": "admin",
            "status": "active",
            "shift": "day"
        }
    )

    # Add some dummy employees
    for i in range(2, 12):
        Employee.objects.get_or_create(
            employee_id=f"EMP{i:03d}",
            defaults={
                "first_name": f"Worker",
                "last_name": f"Number {i}",
                "email": f"worker{i}@freshfizz.com",
                "department": dept_prod if i % 2 == 0 else dept_qc,
                "job_role": role_mgr,
                "role": "production" if i % 2 == 0 else "quality",
                "status": "active",
                "shift": "day" if i % 3 == 0 else "night"
            }
        )

    # 10. Logistics
    v1, _ = Vehicle.objects.get_or_create(
        name="Fizz-Express Refrigerated Truck #1",
        defaults={
            "vehicle_type": "Refrigerated",
            "status": "available",
            "capacity": 5000,
            "current_location": "Fizz Distribution Center",
            "fuel_level": 85
        }
    )
    v2, _ = Vehicle.objects.get_or_create(
        name="Heavy-Haul Trailer #42",
        defaults={
            "vehicle_type": "Standard",
            "status": "in-use",
            "capacity": 15000,
            "current_location": "En route to St. Louis",
            "fuel_level": 42,
            "current_load": 12000
        }
    )
    v3, _ = Vehicle.objects.get_or_create(
        name="Last-Mile Van #09",
        defaults={
            "vehicle_type": "Standard",
            "status": "maintenance",
            "capacity": 1000,
            "current_location": "Chicago Maintenance Hub",
            "fuel_level": 100,
            "next_maintenance": now.date() + timedelta(days=2)
        }
    )

    DeliveryRoute.objects.get_or_create(
        name="Loop-312: Downtown Chicago Delivery",
        defaults={
            "stops": 12,
            "distance": "45 km",
            "estimated_time": "3.5 hrs",
            "assigned_vehicle": v1,
            "status": "planned",
            "efficiency": 92
        }
    )

    DeliveryRoute.objects.get_or_create(
        name="I-55 South: Springfield Distribution",
        defaults={
            "stops": 4,
            "distance": "320 km",
            "estimated_time": "5.0 hrs",
            "assigned_vehicle": v2,
            "status": "active",
            "efficiency": 88
        }
    )

    # 11. Shipments
    s1, _ = Shipment.objects.get_or_create(
        order_number="SHP-2026-001",
        defaults={
            "customer": "Midwest Retailers Co.",
            "destination": "St. Louis, MO",
            "status": "in-transit",
            "driver": "Michael Scott",
            "vehicle": v2,
            "departure_time": now - timedelta(hours=4),
            "estimated_arrival": now + timedelta(hours=2),
            "progress": 65,
            "temperature": 4.2,
            "priority": "normal"
        }
    )
    ShipmentItem.objects.get_or_create(shipment=s1, name="Fizz Classic 500ml", defaults={"quantity": 2400})
    ShipmentItem.objects.get_or_create(shipment=s1, name="Fizz Diet 330ml", defaults={"quantity": 1200})

    s2, _ = Shipment.objects.get_or_create(
        order_number="SHP-2026-002",
        defaults={
            "customer": "Naperville MegaMart",
            "destination": "Naperville, IL",
            "status": "preparing",
            "driver": "Dwight Schrute",
            "vehicle": v1,
            "priority": "high"
        }
    )
    ShipmentItem.objects.get_or_create(shipment=s2, name="Fizz Classic 500ml", defaults={"quantity": 5000})

    print("FreshFizz Seeding Complete!")

    print("FreshFizz Seeding Complete!")

if __name__ == "__main__":
    from django.utils import timezone
    from datetime import timedelta
    seed_fizz_data()

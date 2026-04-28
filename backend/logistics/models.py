from django.db import models

class Vehicle(models.Model):
    STATUS_CHOICES = [
        ("available", "Available"),
        ("in-use", "In Use"),
        ("maintenance", "Maintenance"),
    ]
    
    name = models.CharField(max_length=200)
    vehicle_type = models.CharField(max_length=100) # e.g. Refrigerated, Standard
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="available")
    driver = models.CharField(max_length=100, blank=True)
    current_location = models.CharField(max_length=200, blank=True)
    fuel_level = models.IntegerField(default=100)
    next_maintenance = models.DateField(null=True, blank=True)
    capacity = models.IntegerField(default=0)
    current_load = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.name} ({self.id})"

class DeliveryRoute(models.Model):
    STATUS_CHOICES = [
        ("planned", "Planned"),
        ("active", "Active"),
        ("completed", "Completed"),
    ]
    
    name = models.CharField(max_length=200)
    stops = models.IntegerField(default=0)
    distance = models.CharField(max_length=50)
    estimated_time = models.CharField(max_length=50)
    assigned_vehicle = models.ForeignKey(Vehicle, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="planned")
    efficiency = models.IntegerField(default=0)

    def __str__(self):
        return self.name

class Shipment(models.Model):
    STATUS_CHOICES = [
        ("preparing", "Preparing"),
        ("loading", "Loading"),
        ("in-transit", "In Transit"),
        ("delivered", "Delivered"),
        ("delayed", "Delayed"),
    ]
    PRIORITY_CHOICES = [
        ("normal", "Normal"),
        ("high", "High"),
        ("urgent", "Urgent"),
    ]

    order_number = models.CharField(max_length=50, unique=True)
    customer = models.CharField(max_length=200)
    destination = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="preparing")
    driver = models.CharField(max_length=100, blank=True)
    vehicle = models.ForeignKey(Vehicle, on_delete=models.SET_NULL, null=True, blank=True)
    departure_time = models.DateTimeField(null=True, blank=True)
    estimated_arrival = models.DateTimeField(null=True, blank=True)
    progress = models.IntegerField(default=0)
    temperature = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default="normal")

    def __str__(self):
        return f"{self.order_number} -> {self.customer}"

class ShipmentItem(models.Model):
    shipment = models.ForeignKey(Shipment, related_name="items", on_delete=models.CASCADE)
    name = models.CharField(max_length=200)
    quantity = models.IntegerField()

    def __str__(self):
        return f"{self.quantity} x {self.name} ({self.shipment.order_number})"

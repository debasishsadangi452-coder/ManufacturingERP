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

from rest_framework import serializers
from .models import Vehicle, DeliveryRoute

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = "__all__"

class DeliveryRouteSerializer(serializers.ModelSerializer):
    vehicle_name = serializers.ReadOnlyField(source='assigned_vehicle.name')
    
    class Meta:
        model = DeliveryRoute
        fields = "__all__"

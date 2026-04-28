from rest_framework import serializers
from .models import Vehicle, DeliveryRoute, Shipment, ShipmentItem

class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = "__all__"

class DeliveryRouteSerializer(serializers.ModelSerializer):
    vehicle_name = serializers.ReadOnlyField(source='assigned_vehicle.name')
    
    class Meta:
        model = DeliveryRoute
        fields = "__all__"

class ShipmentItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShipmentItem
        fields = ["name", "quantity"]

class ShipmentSerializer(serializers.ModelSerializer):
    items = ShipmentItemSerializer(many=True, read_only=True)
    vehicle_name = serializers.ReadOnlyField(source='vehicle.name')
    
    class Meta:
        model = Shipment
        fields = "__all__"

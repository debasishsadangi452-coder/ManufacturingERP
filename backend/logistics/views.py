from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Vehicle, DeliveryRoute
from .serializers import VehicleSerializer, DeliveryRouteSerializer
from accounts.permission import IsAdmin, IsSales, IsStore
from core.utils import log_activity

class VehicleViewSet(viewsets.ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    permission_classes = [IsSales | IsStore | IsAdmin]

    def perform_create(self, serializer):
        vehicle = serializer.save()
        log_activity(self.request.user, "Logistics", "Add Vehicle", f"Added vehicle '{vehicle.name}' ({vehicle.type})")

    @action(detail=True, methods=['post'], url_path='dispatch')
    def dispatch_vehicle(self, request, pk=None):
        vehicle = self.get_object()
        if vehicle.status != 'available':
            return Response({'error': 'Vehicle is not available'}, status=status.HTTP_400_BAD_REQUEST)
        
        vehicle.status = 'in-use'
        vehicle.save()
        log_activity(request.user, "Logistics", "Dispatch Vehicle", f"Dispatched vehicle '{vehicle.name}'")
        return Response({'status': 'Vehicle dispatched'})

class DeliveryRouteViewSet(viewsets.ModelViewSet):
    queryset = DeliveryRoute.objects.all()
    serializer_class = DeliveryRouteSerializer
    permission_classes = [IsSales | IsStore | IsAdmin]

    def perform_create(self, serializer):
        route = serializer.save()
        log_activity(self.request.user, "Logistics", "Create Route", f"Created delivery route '{route.name}' with {route.stops} stops")

    @action(detail=True, methods=['post'], url_path='start')
    def start_route(self, request, pk=None):
        route = self.get_object()
        if route.status != 'planned':
            return Response({'error': 'Route is not in planned state'}, status=status.HTTP_400_BAD_REQUEST)
        
        route.status = 'active'
        route.save()
        log_activity(request.user, "Logistics", "Start Route", f"Started delivery route '{route.name}'")
        return Response({'status': 'Route started'})

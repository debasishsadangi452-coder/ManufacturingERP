from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import VehicleViewSet, DeliveryRouteViewSet

router = DefaultRouter()
router.register(r'vehicles', VehicleViewSet)
router.register(r'routes', DeliveryRouteViewSet)

urlpatterns = router.urls

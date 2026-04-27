from rest_framework.routers import DefaultRouter
from .views import NotificationViewSet, AuditLogViewSet

router = DefaultRouter()
router.register(r'notifications', NotificationViewSet)
router.register(r'audit-logs', AuditLogViewSet)

urlpatterns = router.urls

from django.apps import AppConfig


class HardwareConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "hardware"
    verbose_name = "Serialized hardware (serials, price lists, returns)"

    def ready(self):
        from . import signals  # noqa: F401  (connects the serial number hooks)

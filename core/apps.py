from django.apps import AppConfig
from django.core.management import call_command
from django.db.models.signals import pre_migrate


def create_schema(sender, using, **kwargs):
    """Every `migrate` creates this deployment's Postgres schema first, however
    it was launched (Dockerfile, railway.json, Procfile release, by hand)."""
    from django.db import connections

    if connections[using].vendor == "postgresql":
        call_command("ensure_schema", database=using, stdout=kwargs.get("stdout"))


class CoreConfig(AppConfig):
    name = "core"

    def ready(self):
        import core.signals

        pre_migrate.connect(create_schema, sender=self)

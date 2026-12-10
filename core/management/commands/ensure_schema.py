"""Create the Postgres schema this deployment lives in (idempotent).

Runs before `migrate` so a brand-new schema exists to receive the tables. It
refuses to touch "public": that is where the live production tables are, and a
misconfigured DB_SCHEMA must fail loudly instead of migrating over them.
"""
import re

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import DEFAULT_DB_ALIAS, connections


class Command(BaseCommand):
    help = "CREATE SCHEMA IF NOT EXISTS <DB_SCHEMA> (Postgres only)."

    def add_arguments(self, parser):
        parser.add_argument("--database", default=DEFAULT_DB_ALIAS)

    def handle(self, *args, **options):
        connection = connections[options["database"]]
        if connection.vendor != "postgresql":
            self.stdout.write("Not Postgres - nothing to do.")
            return
        schema = getattr(settings, "DB_SCHEMA", "")
        if not re.fullmatch(r"[a-z][a-z0-9_]{0,62}", schema):
            raise CommandError(f"Invalid DB_SCHEMA {schema!r}.")
        if schema in ("public", "information_schema") or schema.startswith("pg_"):
            raise CommandError(f"Refusing to use the {schema!r} schema: it holds production data.")
        with connection.cursor() as cur:
            cur.execute(f'CREATE SCHEMA IF NOT EXISTS "{schema}"')
        self.stdout.write(self.style.SUCCESS(f"Schema '{schema}' is ready."))

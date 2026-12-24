from django.core.management.base import BaseCommand, CommandError

from accounts.models import Company
from solinst.cloud_billing import process_due


class Command(BaseCommand):
    help = "Run the daily Cloud reminder, renewal invoice and completed-service posting job for one tenant."

    def add_arguments(self, parser):
        parser.add_argument("--slug", required=True)
        parser.add_argument("--reminders-only", action="store_true")

    def handle(self, *args, **options):
        company = Company.objects.filter(slug=options["slug"]).first()
        user = company.users.filter(role="admin", is_active=True).first() if company else None
        if not user:
            raise CommandError("The selected tenant must have an active administrator.")
        result = process_due(user, reminders_only=options["reminders_only"])
        self.stdout.write(f'{result["reminders"]} reminders, {result["invoices"]} invoices, {result["recognized"]} recognitions.')
        if result["errors"]:
            raise CommandError("\n".join(result["errors"]))

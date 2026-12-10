#!/bin/sh
#
# Create the six-factory Solinst demo company in this deployment's own schema.
# Run it in the Railway console of the solinst-multi-factory service:
#
#     sh generate_solinst_demo.sh
#     SOLINST_PASSWORD='your-password' sh generate_solinst_demo.sh
#
# It writes only to the DB_SCHEMA schema (default "solinst"), never to "public",
# and it only ADDS a company: it stops if the company already exists.
set -eu

cd "$(dirname "$0")"

PASSWORD="${SOLINST_PASSWORD:-}"
if [ -z "$PASSWORD" ]; then
    PASSWORD="Solinst-$(python -c 'import secrets; print(secrets.token_urlsafe(9))')"
fi
if [ "${#PASSWORD}" -lt 10 ]; then
    echo "!! SOLINST_PASSWORD must be at least 10 characters." >&2
    exit 1
fi

echo ">> 1/4 Making sure the schema exists..."
python manage.py ensure_schema

echo ">> 2/4 Applying database migrations (inside that schema)..."
python manage.py migrate --noinput

echo ">> 3/4 Checking for an existing demo company..."
if python manage.py shell -c "import sys; from accounts.models import Company; sys.exit(0 if Company.objects.filter(slug='solinstdemo').exists() else 3)" >/dev/null 2>&1; then
    echo ">> The Solinst demo already exists. Adding any missing HR and business data..."
    python manage.py seed_solinst_suite
    exit 0
fi

echo ">> 4/4 Creating the company, six factories and demo data (a few minutes)..."
python manage.py seed_solinst_demo --password "$PASSWORD"

echo
echo "============================================================"
echo " Solinst multi-factory demo is ready"
echo "   Administrator (controls all 6 factories): admin@solinstdemo"
echo "   Password : $PASSWORD"
echo " Save this password now: it is not stored anywhere readable."
echo "============================================================"

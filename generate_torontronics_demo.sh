#!/bin/sh
#
# Create the ToronTronics demo company in this deployment's own schema, beside the Solinst demo.
#
#     sh generate_torontronics_demo.sh
#     TORONTRONICS_PASSWORD='your-password' sh generate_torontronics_demo.sh
#
# It writes only to the DB_SCHEMA schema, never to "public", and only ADDS a
# company: it stops if the company already exists.
set -eu

cd "$(dirname "$0")"

PASSWORD="${TORONTRONICS_PASSWORD:-}"
if [ -z "$PASSWORD" ]; then
    PASSWORD="Toron-$(python -c 'import secrets; print(secrets.token_urlsafe(9))')"
fi
if [ "${#PASSWORD}" -lt 10 ]; then
    echo "!! TORONTRONICS_PASSWORD must be at least 10 characters." >&2
    exit 1
fi

python manage.py ensure_schema
python manage.py migrate --noinput
# The seeder runs in one transaction and refuses to touch an existing company.
python manage.py seed_torontronics_demo --password "$PASSWORD"

echo
echo "ToronTronics demo is ready. Sign in as admin@torontronicsdemo"
echo "Password: $PASSWORD   (save it now: it is not stored anywhere readable)"

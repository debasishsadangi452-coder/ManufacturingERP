#!/bin/sh
#
# Create the Bio_Sole International Group demo company.
# Run it in the Railway console of the backend service (after deploying):
#
#     sh generate_biosole_demo.sh                      # asks nothing, makes a password
#     BIOSOLE_PASSWORD='your-password' sh generate_biosole_demo.sh
#
# It writes to the database in DATABASE_URL. It only ADDS the new company: it
# never deletes or replaces anything, and stops if the company already exists.
set -eu

cd "$(dirname "$0")"

if [ ! -d hardware ]; then
    echo "!! The 'hardware' app is not in this deployment. Commit, push and redeploy first." >&2
    exit 1
fi

if [ -z "${DATABASE_URL:-}" ]; then
    echo ">> No DATABASE_URL in the environment: using this folder's configured/local database."
fi

PASSWORD="${BIOSOLE_PASSWORD:-}"
if [ -z "$PASSWORD" ]; then
    PASSWORD="BioSole-$(python -c 'import secrets; print(secrets.token_urlsafe(9))')"
fi
if [ "${#PASSWORD}" -lt 10 ]; then
    echo "!! BIOSOLE_PASSWORD must be at least 10 characters." >&2
    exit 1
fi

print_logins() {
    echo "   Login IDs (all share one password):"
    python manage.py shell -c "from accounts.models import User
for u in User.objects.filter(company__slug='biosole').order_by('id'):
    print(f'     {u.role:<11} {u.username}')" | grep "^     "
}

echo ">> 1/3 Applying database migrations..."
python manage.py migrate --noinput

echo ">> 2/3 Checking for an existing Bio_Sole company..."
if python manage.py shell -c "import sys; from accounts.models import Company; sys.exit(0 if Company.objects.filter(slug='biosole').exists() else 3)" >/dev/null 2>&1; then
    echo ">> Bio_Sole already exists. Nothing was changed."
    print_logins
    echo "   The password is the one printed when it was first created."
    exit 0
fi

echo ">> 3/3 Creating the demo company (this can take a few minutes)..."
# The seeder runs in one transaction: if it fails, no company data is left behind.
python manage.py seed_biosole_demo --password "$PASSWORD"

echo
echo "============================================================"
echo " Bio_Sole demo is ready"
print_logins
echo "   Password : $PASSWORD"
echo " Save this password now: it is not stored anywhere readable."
echo "============================================================"

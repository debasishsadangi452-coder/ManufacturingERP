release: python manage.py ensure_schema && python manage.py migrate --noinput
web: gunicorn freshfizz_erp.wsgi --log-file - -w 4 --timeout 60

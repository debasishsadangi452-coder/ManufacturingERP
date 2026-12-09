# Stage 1: build the React frontend (brewmaster-ui/frontend)
FROM node:20-slim AS frontend
WORKDIR /web
COPY brewmaster-ui/frontend/package*.json ./
RUN npm install --no-audit --no-fund
COPY brewmaster-ui/frontend/ ./
# Same-origin API: the SPA calls /api/... on whatever host serves it.
ENV VITE_API_URL=""
RUN npm run build

# Stage 2: Django + gunicorn, serving the API and the built frontend
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

WORKDIR /app

RUN apt-get update && apt-get install -y \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --upgrade pip
RUN pip install -r requirements.txt

COPY . .
COPY --from=frontend /web/dist /app/frontend_dist

RUN python manage.py collectstatic --noinput

EXPOSE 8000

CMD ["sh", "-c", "python manage.py ensure_schema && python manage.py migrate --noinput && gunicorn freshfizz_erp.wsgi:application --bind 0.0.0.0:$PORT"]

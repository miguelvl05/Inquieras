FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Librerías del sistema necesarias para compilar mysqlclient
RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
        default-libmysqlclient-dev \
        pkg-config \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# CSS y JS del admin de Django, listos para producción (las claves de aquí solo sirven para este paso)
RUN DJANGO_SECRET_KEY=solo-para-collectstatic-000000000000 JWT_KEY=solo-para-collectstatic-00000000000000 \
    python manage.py collectstatic --noinput

EXPOSE 8000

# Producción (Render): aplica migraciones y arranca gunicorn en el puerto que Render indique.
# En local, docker-compose.yml reemplaza este comando por runserver.
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers ${WEB_CONCURRENCY:-2} --timeout 60 --access-logfile -"]

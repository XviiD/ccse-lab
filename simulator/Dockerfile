FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 DJANGO_SETTINGS_MODULE=production
WORKDIR /app
COPY requirements.txt .
RUN --mount=type=secret,id=ca_bundle \
    if [ -f /run/secrets/ca_bundle ]; then export PIP_CERT=/run/secrets/ca_bundle; fi; \
    pip install --no-cache-dir -r requirements.txt 'gunicorn>=23,<28' 'whitenoise>=6.9,<7' \
 && mkdir -p /data && chown 10001:10001 /data && chmod 700 /data
COPY --chown=10001:10001 manage.py production.py wsgi.py history_db.py ./
COPY --chown=10001:10001 progress/ progress/
COPY --chown=10001:10001 static/ static/
COPY --chown=10001:10001 templates/ templates/
USER 10001:10001
CMD ["sh", "-ec", "umask 077; python manage.py migrate --noinput; exec gunicorn --bind 0.0.0.0:8000 --workers 1 --threads 4 wsgi:application"]

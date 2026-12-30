"""Single-user deployment behind the dedicated HTTPS proxy in compose.yaml."""
import os
from pathlib import Path

from manage import *  # noqa: F403

DEBUG = False
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
if len(SECRET_KEY) < 50:
    raise ValueError("Generate a strong DJANGO_SECRET_KEY with setup_server.py")
ALLOWED_HOSTS = [os.environ["PORTAL_HOST"]]
DATABASES["default"]["NAME"] = Path("/data/db.sqlite3")
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
STATICFILES_DIRS = []
STATIC_ROOT = BASE / "static"
WHITENOISE_MAX_AGE = 0
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 86400
CSRF_COOKIE_SECURE = True

import os
import sys
import secrets
from pathlib import Path

from django.core.management import execute_from_command_line

BASE = Path(__file__).resolve().parent
SECRET_KEY = secrets.token_urlsafe()
DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]"]
ROOT_URLCONF = "progress.urls"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE / "db.sqlite3",
                         "OPTIONS": {"transaction_mode": "IMMEDIATE"}}}
MIDDLEWARE = ["django.middleware.csrf.CsrfViewMiddleware"]
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
INSTALLED_APPS = ["django.contrib.staticfiles", "progress"]
STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE / "static"]
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates",
              "DIRS": [BASE / "templates"]}]

if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "manage")
    execute_from_command_line(sys.argv)

import os
import sys
import secrets
from pathlib import Path

from django.core.management import execute_from_command_line
from django.urls import path
from django.views.generic import TemplateView

BASE = Path(__file__).resolve().parent
SECRET_KEY = secrets.token_urlsafe()
DEBUG = True
ALLOWED_HOSTS = ["localhost", "127.0.0.1", "[::1]"]
ROOT_URLCONF = "manage"
INSTALLED_APPS = ["django.contrib.staticfiles"]
STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE / "static"]
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates",
              "DIRS": [BASE / "templates"]}]
urlpatterns = [path("", TemplateView.as_view(template_name="exam.html"))]

if __name__ == "__main__":
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "manage")
    execute_from_command_line(sys.argv)

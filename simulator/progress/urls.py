from django.urls import path
from django.views.generic import TemplateView

from .views import progress

urlpatterns = [
    path("", TemplateView.as_view(template_name="exam.html")),
    path("api/progress/", progress),
]

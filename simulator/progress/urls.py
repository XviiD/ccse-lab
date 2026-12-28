from django.urls import path
from django.views.generic import TemplateView

from .views import progress

urlpatterns = [
    path("", TemplateView.as_view(template_name="exam.html")),
    path("cces/", TemplateView.as_view(template_name="exam.html", extra_context={"cces": True})),
    path("cces/api/progress/", progress, {"cces": True}),
    path("api/progress/", progress),
]

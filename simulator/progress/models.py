from django.db import models


class Attempt(models.Model):
    end = models.BigIntegerField(primary_key=True)
    finished = models.BigIntegerField(null=True)
    expired = models.BooleanField()
    right = models.PositiveIntegerField()
    total = models.PositiveIntegerField()
    counts = models.JSONField()


class Missed(models.Model):
    prompt = models.TextField(primary_key=True)

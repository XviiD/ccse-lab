from django.db import models


class BaseAttempt(models.Model):
    class Meta:
        abstract = True

    end = models.BigIntegerField(primary_key=True)
    finished = models.BigIntegerField(null=True)
    expired = models.BooleanField()
    right = models.PositiveIntegerField()
    total = models.PositiveIntegerField()
    counts = models.JSONField()


class Attempt(BaseAttempt):
    pass


class CcesAttempt(BaseAttempt):
    pass


class BaseMissed(models.Model):
    class Meta:
        abstract = True

    prompt = models.TextField(primary_key=True)


class Missed(BaseMissed):
    pass


class CcesMissed(BaseMissed):
    pass

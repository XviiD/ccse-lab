import json
from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods

from .models import Attempt, Missed, CcesAttempt, CcesMissed


def read_bank(filename):
    lines = (settings.BASE / "static" / filename).read_text(encoding="utf-8").splitlines()
    return [json.loads(line.strip().removesuffix(",")) for line in lines[2:-1]]


BANK = read_bank("questions.js")
CCES_BANK = read_bank("cces.js")


def require(condition):
    if not condition:
        raise ValueError("Invalid progress data")


def timestamp(value):
    require(type(value) is int and 0 < value < 2**53)
    return value


def import_history(data):
    require(isinstance(data["history"], list) and isinstance(data["missed"], list))
    for row in data["history"]:
        counts = row["counts"]
        require(isinstance(counts, dict) and counts)
        for group in counts.values():
            right, total, incomplete = (group[k] for k in ("right", "total", "incomplete"))
            require(all(type(v) is int and v >= 0 for v in (right, total, incomplete)))
            require(right + incomplete <= total <= 100)
        fields = {k: sum(g[k] for g in counts.values()) for k in ("right", "total")}
        require(fields["total"] in (5, 20, 50, 100))
        finished = row.get("finished")
        Attempt.objects.get_or_create(end=timestamp(row["end"]), defaults={
            **fields, "counts": counts, "expired": bool(row.get("expired")),
            "finished": timestamp(finished) if finished is not None else None,
        })
    for prompt in data["missed"]:
        require(isinstance(prompt, str) and 0 < len(prompt) <= 4096)
        Missed.objects.get_or_create(prompt=prompt)


def grade(data, attempts, missed, cces):
    bank = CCES_BANK if cces else BANK
    sizes = (5, 20, 40) if cces else (5, 20, 50, 100)
    exam = data["action"] == "exam"
    items = data["items"]
    require(isinstance(items, list) and len(items) in (sizes if exam else (1,)))
    if exam and attempts.filter(end=timestamp(data["end"])).exists():
        return  # Reopening an exam must not undo subsequent practice.
    counts, seen = {}, set()
    for item in items:
        index, answers = item["id"], item["answers"]
        require(type(index) is int and 0 <= index < len(bank) and index not in seen)
        seen.add(index)
        topic, prompt, choices, n, _, study = bank[index]
        if exam and len(items) == 50:
            require(study["level"] in ("Hard", "Expert"))
        require(isinstance(answers, list) and len(answers) <= n)
        require(all(type(a) is int and 0 <= a < len(choices) for a in answers))
        require(len(set(answers)) == len(answers) and (exam or len(answers) == n))
        correct = sorted(answers) == list(range(n))
        group = counts.setdefault(topic, dict(right=0, total=0, incomplete=0))
        group["right"] += correct
        group["total"] += 1
        group["incomplete"] += len(answers) < n
        if correct:
            missed.filter(prompt=prompt).delete()
        elif answers:
            missed.get_or_create(prompt=prompt)
    if exam:
        if "Maestro vs ElasticXL" in counts:
            require(len(counts) == 1 and len(items) == 50)
        attempts.create(
            end=data["end"], finished=timestamp(data["finished"]), expired=bool(data.get("expired")),
            right=sum(g["right"] for g in counts.values()), total=len(items), counts=counts,
        )


@never_cache
@require_http_methods(["GET", "POST"])
def progress(request, cces=False):
    attempts = (CcesAttempt if cces else Attempt).objects
    missed = (CcesMissed if cces else Missed).objects
    if request.method == "POST":
        try:
            data = json.loads(request.body)
            with transaction.atomic():
                if not cces and data["action"] == "import":
                    import_history(data)
                else:
                    require(data["action"] in ("exam", "practice"))
                    grade(data, attempts, missed, cces)
        except (ValueError, KeyError, TypeError, AttributeError):
            return JsonResponse({"error": "Invalid progress data"}, status=400)
    return JsonResponse({
        "history": list(attempts.order_by("-finished", "-end").values()),
        "missed": list(missed.values_list("prompt", flat=True)),
    })

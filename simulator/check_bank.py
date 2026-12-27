"""Validate the static bank without requiring Node or Django."""
import json
from collections import Counter
from pathlib import Path

lines = (Path(__file__).parent / "static/questions.js").read_text(encoding="utf-8").splitlines()
rows = [json.loads(line.strip().removesuffix(",")) for line in lines[2:-1]]
assert len(rows) == 650
assert len({r[0] for r in rows}) == 8
seen = set()
for i, (topic, prompt, choices, count, reason, study) in enumerate(rows, 1):
    assert study["guide"] in set("svligx") and study["section"], i
    if "exhibit" in study:
        assert study["exhibit"][0] in ("cli", "table", "diagram") and study["group"], i
    normalized = " ".join(prompt.casefold().split())
    assert normalized not in seen, i
    seen.add(normalized)
    assert len(choices) == len(set(choices)) == 4, i
    assert count in (1, 2), i
    assert all(s.strip() and "<" not in s for s in (topic, prompt, reason, *choices)), i
assert Counter(row[5]["level"] for row in rows) == dict(Easy=100, Medium=250, Hard=230, Expert=70)
print(f"Validated {len(rows)} questions")

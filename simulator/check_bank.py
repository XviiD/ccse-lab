"""Validate the static bank without requiring Node or Django."""
import json
from pathlib import Path

lines = (Path(__file__).parent / "static/questions.js").read_text(encoding="utf-8").splitlines()
rows = [json.loads(line.strip().removesuffix(",")) for line in lines[2:-1]]
assert len(rows) >= 200
assert len({r[0] for r in rows}) == 7
seen = set()
for i, (topic, prompt, choices, count, reason) in enumerate(rows, 1):
    normalized = " ".join(prompt.casefold().split())
    assert normalized not in seen, i
    seen.add(normalized)
    assert len(choices) == len(set(choices)) == 4, i
    assert count in (1, 2), i
    assert all(s.strip() and "<" not in s for s in (topic, prompt, reason, *choices)), i
print(f"Validated {len(rows)} questions")

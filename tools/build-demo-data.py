"""Build the portfolio demos' data from the sample output committed in the Drizzle and Auxiliaire repos.

    python tools/build-demo-data.py ../drizzle ../auxiliaire

Nothing is rewritten: conversations, verdicts, reasons, decisions and transcript lines are copied as they are.
"""
import json
import sys
from pathlib import Path

drizzle, auxiliaire = map(Path, sys.argv[1:3])
out = Path(__file__).resolve().parent.parent / "demos" / "data"
out.mkdir(parents=True, exist_ok=True)


def save(name, data):
    path = out / name
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(name, path.stat().st_size)


judge_pool = []
for slug, store in (("ethnic-wear", "Saanjh"), ("electronics", "Voltbay"), ("grocery", "Basketful")):
    report = json.loads((drizzle / f"public/samples/{slug}.report.json").read_text())
    meta = report["meta"]
    checks = [c for c in meta["checks"] if c["enabled"]]
    order = {c["id"]: i for i, c in enumerate(checks)}
    chats = []
    for conv in report["conversations"]:
        verdicts = [None] * len(checks)
        for j in conv["judgments"]:
            if j["checkId"] in order:
                verdicts[order[j["checkId"]]] = [j["verdict"], j["evidenceIndex"], j["reason"]]
        chats.append(dict(
            id=conv["id"],
            messages=[[m["role"][0], m["text"]] for m in conv["messages"]],
            verdicts=verdicts,
        ))
        # Short chats only: the visitor reads all of it before deciding.
        if 3 <= len(conv["messages"]) <= 6:
            for j in conv["judgments"]:
                if j["verdict"] != "na" and j["checkId"] in order:
                    judge_pool.append(dict(
                        store=store, chat=conv["id"], check=checks[order[j["checkId"]]]["question"],
                        messages=[[m["role"][0], m["text"]] for m in conv["messages"]],
                        verdict=j["verdict"], evidence=j["evidenceIndex"], reason=j["reason"], model=meta["model"],
                    ))
    save(f"drizzle-{slug}.json", dict(
        total=meta["total"], model=meta["model"],
        checks=[dict(question=c["question"], fix=(meta["summaries"].get(c["id"]) or {}).get("fix")) for c in checks],
        chats=chats,
    ))
save("judge.json", judge_pool)

team = json.loads((auxiliaire / "public/sample/tiffinly.json").read_text())
used = {}
for d in team["decisions"]:
    keep = used.setdefault(d["meetingId"], set())
    for n in d["sourceLines"]:
        keep.update((n - 1, n, n + 1))
save("auxiliaire.json", dict(
    meetings={m["id"]: dict(title=m["title"], date=m["date"],
                            lines={str(n): m["lines"][n] for n in sorted(used.get(m["id"], ())) if 0 <= n < len(m["lines"])})
              for m in team["meetings"]},
    decisions=[{k: d[k] for k in ("id", "statement", "why", "rejected", "owner", "status", "sourceLines", "meetingId", "date", "supersedes", "supersededBy")}
               for d in team["decisions"]],
))

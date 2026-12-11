"""Convert quiz_generation_kit data into the game's Question contract (read-only on the source)."""
import glob
import json
import os
import sys

VOLATILE_NOTE = "※この内容は情報が変わりうる"
EXAMS = ("ccao-f", "ccdv-f")  # cert/data/<exam>.json, in unlock order
DEFAULT_SRC = os.path.join(os.path.expanduser("~"), "quiz_generation_kit")


def _load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _dump(obj, path):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")


def _question(id_, pool, group, answers, src):
    expl = src["explanation"]
    if src.get("volatile"):
        expl = f"{expl}\n{VOLATILE_NOTE}"
    return {
        "id": id_, "pool": pool, "group": group,
        "kind": "multi" if len(answers) >= 2 else "single",
        "question": src["question"], "choices": src["choices"], "answers": answers,
        "explanation": expl, "source": src.get("source") or None,
        "volatile": bool(src.get("volatile")),
    }


def convert(src_root, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    genai = []
    for f in sorted(glob.glob(os.path.join(src_root, "data", "questions_c*.json"))):
        for q in _load(f):
            if q.get("status") != "reviewed" or q.get("difficulty") != 1:
                continue
            genai.append(_question(q["id"], "genai", q["category_id"], [q["answer"]], q))
    exams_src = _load(os.path.join(src_root, "cert", "exams.json"))
    certs = {
        ex: [_question(q["id"], ex, f"d{q['domain']}", list(q["answers"]), q)
             for q in _load(os.path.join(src_root, "cert", "data", f"{ex}.json"))]
        for ex in EXAMS
    }
    for name, bank in (("genai-lv1", genai), *certs.items()):
        ids = [q["id"] for q in bank]
        assert len(ids) == len(set(ids)), f"duplicate ids in {name}"
        _dump(bank, os.path.join(out_dir, name + ".json"))
    cats = _load(os.path.join(src_root, "data", "categories.json"))
    meta = {
        "genaiCategories": [{"id": c["id"], "name": c["name"], "short": c["short_name"]} for c in cats],
        "exams": {ex: {
            "code": exams_src[ex]["code"], "name": exams_src[ex]["name"],
            "domains": [{"domain": d["domain"], "ja": d["ja"], "weight": d["weight"]} for d in exams_src[ex]["domains"]],
        } for ex in EXAMS},
    }
    _dump(meta, os.path.join(out_dir, "meta.json"))
    return {"genai-lv1": len(genai), **{ex: len(b) for ex, b in certs.items()}}


if __name__ == "__main__":
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SRC
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), "..", "public", "data")
    print(convert(src, out))

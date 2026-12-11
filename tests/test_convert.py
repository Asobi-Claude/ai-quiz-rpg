"""python -X utf8 tests/test_convert.py"""
import collections
import hashlib
import json
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "scripts"))
from convert_data import DEFAULT_SRC, VOLATILE_NOTE, convert  # noqa: E402


def snapshot(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(d, f)
            with open(p, "rb") as fh:
                out[p] = (os.path.getmtime(p), hashlib.md5(fh.read()).hexdigest())
    return out


def read(d, n):
    with open(os.path.join(d, n), encoding="utf-8") as f:
        return json.load(f)


before = snapshot(DEFAULT_SRC)
with tempfile.TemporaryDirectory() as out, tempfile.TemporaryDirectory() as out2:
    counts = convert(DEFAULT_SRC, out)
    genai, ccao, meta = read(out, "genai-lv1.json"), read(out, "ccao-f.json"), read(out, "meta.json")
    ccdv = read(out, "ccdv-f.json")

    # source lookups by id
    src = {}
    for i in range(1, 7):
        for q in read(os.path.join(DEFAULT_SRC, "data"), f"questions_c{i}.json"):
            src[q["id"]] = q
    # 1 only reviewed + difficulty 1
    assert all(src[q["id"]]["status"] == "reviewed" and src[q["id"]]["difficulty"] == 1 for q in genai)
    assert len(genai) == sum(1 for q in src.values() if q["status"] == "reviewed" and q["difficulty"] == 1)
    # 2 single
    for q in genai:
        assert q["kind"] == "single" and q["answers"] == [src[q["id"]]["answer"]]
    # 3 multi
    assert all((q["kind"] == "multi") == (len(q["answers"]) >= 2) for q in ccao)
    assert any(q["kind"] == "multi" for q in ccao)
    # 4 volatile note
    vol = [q for q in genai if q["volatile"]]
    assert vol and all(q["explanation"].endswith(VOLATILE_NOTE) for q in vol)
    assert not any(VOLATILE_NOTE in q["explanation"] for q in genai if not q["volatile"])
    # 5 groups
    assert {q["group"] for q in genai} <= {f"c{i}" for i in range(1, 7)}
    assert {q["group"] for q in ccao} == {f"d{i}" for i in range(1, 7)}
    # 6 unique ids
    assert len({q["id"] for q in genai + ccao + ccdv}) == len(genai + ccao + ccdv)
    # CCDV-F: 8 domains, own pool, multi present
    assert counts["ccdv-f"] == len(ccdv) >= 239, counts
    assert {q["group"] for q in ccdv} == {f"d{i}" for i in range(1, 9)} and {q["pool"] for q in ccdv} == {"ccdv-f"}
    assert any(q["kind"] == "multi" for q in ccdv) and len(meta["exams"]["ccdv-f"]["domains"]) == 8
    # 7 counts
    assert counts["ccao-f"] == len(ccao) == 182
    c = collections.Counter(q["group"] for q in ccao)
    assert [c[f"d{i}"] for i in range(1, 7)] == [27, 36, 29, 33, 26, 31], c
    # source null when absent, answers valid
    assert all(q["source"] is None or isinstance(q["source"], str) for q in genai + ccao)
    assert all(all(0 <= a < len(q["choices"]) for a in q["answers"]) for q in genai + ccao)
    # meta
    assert len(meta["genaiCategories"]) == 6 and len(meta["exams"]["ccao-f"]["domains"]) == 6
    # idempotent
    convert(DEFAULT_SRC, out2)
    for n in ("genai-lv1.json", "ccao-f.json", "ccdv-f.json", "meta.json"):
        assert read(out, n) == read(out2, n)
# 8 source untouched
assert snapshot(DEFAULT_SRC) == before
print("OK")

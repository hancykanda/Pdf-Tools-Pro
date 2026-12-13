#!/usr/bin/env python3
"""Deep re-classification of harvested wazaelimu pages by reading each page's
content. Rules based on what the PAGE ACTUALLY IS (not just title keywords).

Output: /tmp/opencode/waza_classified.json
"""
import json, re, sys

SKIP_CATEGORIES = ["necta info", "matokeo", "results", "habari", "ajira", "admission", "selection", "job", "heslb", "tcu", "news", "notice"]
NOTES_MARKERS = ["topic", "masomo", "somo", "note", "notes", "elezo", "maelezo", "fundamentals", "introduction", "definition", "chapter", "sehemu", "kitabu cha", "summary", "muhtasari"]
EXAM_MARKERS = ["past paper", "mtihani", "examination", "question paper", "marking scheme", "majibu", "maswali", "mock exam", "terminal exam", "pre-necta", "necta exam", "series exam", "model exam", "test exam"]
ANALYSIS_MARKERS = ["analysis", "uchambuzi", "uhakiki", "playwright", "setting", "major themes", "plot", "characters", "author", "synopsis", "vitabu teule", "riwaya", "tamthiliya", "ushairi", "novel", "poetry", "play"]

def classify(h):
    title = h["title"]
    text = h.get("text", "")[:3000]
    cats = " ".join(h.get("categories", []))
    tl_title = title.lower()
    tl_all = (title + " " + text + " " + cats).lower()
    # 1. SKIP news/results categories entirely
    if any(s in cats.lower() for s in SKIP_CATEGORIES):
        return "skip"
    # 2. BOOKS: TIE book pages, tables of books, download book pages
    if any(k in tl_title for k in ["tie book", "vitabu vya tie", "tie books", "teacher's guide", "teachers guide", "vitabu teule", "recommended books", "vitabu vilivyopendekezwa", "book list"]):
        return "book"
    # 3. ANALYSIS (Uchambuzi): analysis pages, vitabu teule-style lists
    if any(k in tl_title for k in ["analysis", "uchambuzi", "uhakiki"]):
        return "book_analysis"
    if any(k in tl_all for k in ["major themes", "playwright", "setting:", " synopsis", "characterization", "the author"]):
        return "book_analysis"
    # 4. EXAM/PAST PAPER: has exam markers in title and actual paper-like content
    if any(k in tl_title for k in EXAM_MARKERS):
        if "notes" not in tl_title and "topic" not in tl_title:
            return "past_paper"
    # 5. NOTES: topic-based, study-content pages (even if title says FORM x)
    if any(k in tl_title for k in ["topic", "notes", "masomo", "somo", "muhtasari", "summary"]):
        return "note"
    if any(k in tl_all for k in NOTES_MARKERS) and not any(k in tl_title for k in EXAM_MARKERS):
        return "note"
    # 6. Default: if page has substantial text content, it's study material (note)
    if len(text) > 500:
        return "note"
    return "skip"

def subtype(h, typ):
    t = (h["title"] + " " + " ".join(h["categories"])).lower()
    if typ == "book_analysis":
        if any(k in t for k in ["poetry", "ushairi", "poem"]): return "Poetry"
        if any(k in t for k in ["novel", "riwaya"]): return "Novel"
        if any(k in t for k in ["play", "tamthiliya", "drama"]): return "Play"
        return "General"
    if typ == "book":
        return "TIE Book"
    return h.get("subject", "General")

def main():
    d = json.load(open("/tmp/opencode/waza_all_resources.json"))
    import collections
    counts = collections.Counter()
    out = []
    for h in d:
        t = classify(h)
        counts[t] += 1
        if t == "skip": continue
        h["type"] = t
        h["subtype"] = subtype(h, t)
        out.append(h)
    json.dump(out, open("/tmp/opencode/waza_classified.json", "w"), indent=2)
    print("Classification:", dict(counts), flush=True)
    print("Keeping:", len(out), flush=True)
    for t in ["note", "book", "book_analysis", "past_paper"]:
        samples = [x for x in out if x["type"] == t][:4]
        print(f"--- {t} samples:", flush=True)
        for s in samples: print("  ", s["title"][:90], "|", s["level"], "|", s["subtype"], flush=True)

if __name__ == "__main__":
    main()

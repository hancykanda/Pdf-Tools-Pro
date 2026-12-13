#!/usr/bin/env python3
"""Download all Google Drive PDFs harvested from wazaelimu.com, with metadata."""
import json, os, re, subprocess, sys, time
from urllib.parse import unquote
import requests

HEADERS = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"}
SITE_IDS = set()
OUT_DIR = "/tmp/opencode/waza_books_notes"
META = os.path.join(OUT_DIR, "metadata.json")

def load_harvest():
    d = json.load(open("/tmp/opencode/waza_links.json"))
    site_ids = set(d["tie_form5_6"]["drive_ids"])
    # Map drive id -> list of (source page url, title guess)
    id_sources = {}
    for cat, v in d.items():
        if cat == "_subpages":
            continue
        for did in v["drive_ids"]:
            if did not in site_ids:
                id_sources.setdefault(did, []).append({"category": cat, "page": v["url"]})
    for url, v in d["_subpages"].items():
        title = unquote(url.rstrip("/").split("/")[-1]).replace("-", " ").title()
        for did in v["drive_ids"]:
            if did not in site_ids:
                id_sources.setdefault(did, []).append({"category": "subpage", "page": url, "title": title})
    return id_sources

def classify(sources):
    """Determine category and level from source page titles."""
    title = " ".join(s.get("title", "") for s in sources).lower()
    page = " ".join(s.get("page", "") for s in sources).lower()
    text = title + " " + page
    if any(k in text for k in ["primary", "std", "standard", "darasa"]):
        level = "primary"
    elif any(k in text for k in ["form 5", "form 6", "advanced", "form-5", "form-6"]):
        level = "form5-6"
    elif any(k in text for k in ["form 1", "form 2", "form 3", "form 4", "form-1", "form-2", "form-3", "form-4"]):
        level = "form1-4"
    else:
        level = "unknown"
    if any(k in text for k in ["tie", "book"]):
        category = "book"
    elif any(k in text for k in ["analysis", "reading", "novel", "poetry", "play"]):
        category = "reading"
    else:
        category = "note"
    # medium for primary books
    medium = "unknown"
    if "swahili" in text or "kiswahili" in text or "darasa" in text:
        medium = "swahili"
    elif "english" in text or "standard" in text:
        medium = "english"
    return category, level, medium

def download(did, path):
    s = requests.Session()
    s.headers.update(HEADERS)
    url = f"https://drive.google.com/uc?export=download&id={did}"
    try:
        r = s.get(url, timeout=60, stream=True)
        # Handle large-file confirmation
        html = r.text[:20000] if "text/html" in r.headers.get("content-type", "") else ""
        m = re.search(r'confirm=([^&"\\]+)', html)
        if m:
            confirm = m.group(1)
            r = s.get(f"https://drive.google.com/uc?export=download&confirm={confirm}&id={did}", timeout=120, stream=True)
        ctype = r.headers.get("content-type", "")
        if "text/html" in ctype:
            return False, f"HTML: {r.text[:120]}"
        if r.status_code != 200:
            return False, f"HTTP {r.status_code}: {ctype}"
        with open(path, "wb") as f:
            for chunk in r.iter_content(65536):
                f.write(chunk)
        # Verify PDF signature
        with open(path, "rb") as f:
            head = f.read(5)
        if head != b"%PDF-":
            return False, f"Not PDF: {head!r}"
        return True, None
    except Exception as e:
        return False, str(e)[:200]

def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    id_sources = load_harvest()
    meta = {}
    if os.path.exists(META):
        meta = json.load(open(META))
    ids = sorted(id_sources.keys())
    print(f"Total unique content drive IDs: {len(ids)}", flush=True)
    os.makedirs(os.path.join(OUT_DIR, "pdfs"), exist_ok=True)
    done = 0
    failed = 0
    for i, did in enumerate(ids):
        if did in meta and meta[did].get("status") == "ok":
            continue
        sources = id_sources[did]
        category, level, medium = classify(sources)
        outpath = os.path.join(OUT_DIR, "pdfs", f"{did}.pdf")
        if not os.path.exists(outpath) or os.path.getsize(outpath) < 1000:
            ok, err = download(did, outpath)
        else:
            ok, err = True, None
        if ok:
            meta[did] = {"status": "ok", "file": outpath, "size": os.path.getsize(outpath),
                         "category": category, "level": level, "medium": medium,
                         "sources": sources, "title": sources[0].get("title", did)}
            done += 1
        else:
            meta[did] = {"status": "failed", "error": err, "category": category, "level": level,
                         "medium": medium, "sources": sources, "title": sources[0].get("title", did)}
            failed += 1
            if os.path.exists(outpath):
                os.remove(outpath)
        if (i + 1) % 10 == 0:
            with open(META, "w") as f:
                json.dump(meta, f, indent=2)
            print(f"Progress {i+1}/{len(ids)}: ok={done}, failed={failed}", flush=True)
        time.sleep(0.3)
    with open(META, "w") as f:
        json.dump(meta, f, indent=2)
    ok = sum(1 for v in meta.values() if v["status"] == "ok")
    print(f"DONE: ok={ok}, failed={len(meta)-ok}, total={len(meta)}", flush=True)

if __name__ == "__main__":
    main()

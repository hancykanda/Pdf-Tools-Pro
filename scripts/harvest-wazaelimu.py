#!/usr/bin/env python3
"""Harvest PDF/Drive links from wazaelimu.com source pages."""
import json, re, sys, time
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfHarvester/1.0)"}

MAIN_PAGES = [
    ("tie_form5_6", "https://wazaelimu.com/tie-books-download-pdf-form-1-6/"),
    ("notes_form5_6", "https://wazaelimu.com/full-notes-advanced-level-form-5-6-all-subjects/"),
    ("readings_form3_4", "https://wazaelimu.com/analysis-of-all-readings-play-novel-poetry-form-3-4/"),
    ("notes_form1_4", "https://wazaelimu.com/full-notes-for-secondary-education-all-subjects/"),
    ("tie_primary", "https://wazaelimu.com/tie-books-for-primary-std-i-vii/"),
]

DRIVE_RE = re.compile(r"https://drive\.google\.com/(?:file/d/|open\?id=)([\w-]+)")
PDF_RE = re.compile(r"https?://[^\s\"'<>]+?\.pdf(?:\?[^\s\"'<>]*)?", re.I)

def get(url):
    try:
        r = requests.get(url, headers=HEADERS, timeout=30)
        if r.status_code == 200:
            return r.text
    except Exception as e:
        print(f"ERR {url}: {e}", file=sys.stderr)
    return ""

def extract_links(html, base):
    results = {"drive_ids": set(), "pdfs": set(), "subpages": set()}
    for m in DRIVE_RE.finditer(html):
        results["drive_ids"].add(m.group(1))
    for m in PDF_RE.finditer(html):
        u = m.group(0).replace("&amp;", "&")
        results["pdfs"].add(u)
    soup = BeautifulSoup(html, "html.parser")
    for a in soup.find_all("a", href=True):
        href = a["href"]
        full = urljoin(base, href)
        if "drive.google.com" in full:
            m = DRIVE_RE.search(full)
            if m: results["drive_ids"].add(m.group(1))
        if full.lower().endswith(".pdf") or ".pdf?" in full.lower():
            results["pdfs"].add(full.replace("&amp;", "&"))
        # internal subpages that look like notes/books/analysis
        if full.startswith("https://wazaelimu.com/") and full.rstrip("/") != base.rstrip("/"):
            path = full.split("wazaelimu.com/")[-1]
            if any(k in path.lower() for k in ["notes", "tie", "book", "analysis", "uhakiki", "readings", "form-", "standard-", "darasa"]):
                results["subpages"].add(full.split("#")[0].split("?")[0])
    return results

def main():
    all_data = {}
    subpages_to_visit = set()
    for category, url in MAIN_PAGES:
        print(f"Fetching {category}: {url}", file=sys.stderr)
        html = get(url)
        data = extract_links(html, url)
        all_data[category] = {
            "url": url,
            "drive_ids": sorted(data["drive_ids"]),
            "pdfs": sorted(data["pdfs"]),
            "subpages": sorted(data["subpages"]),
        }
        subpages_to_visit.update(data["subpages"])
        time.sleep(1)

    # Visit subpages (limit to avoid huge crawl) to collect more links
    print(f"Visiting {len(subpages_to_visit)} subpages…", file=sys.stderr)
    sub_data = {}
    for i, url in enumerate(sorted(subpages_to_visit)):
        if i >= 200:
            break
        html = get(url)
        data = extract_links(html, url)
        if data["drive_ids"] or data["pdfs"]:
            sub_data[url] = {"drive_ids": sorted(data["drive_ids"]), "pdfs": sorted(data["pdfs"])}
        if i % 20 == 0:
            print(f"  subpage {i}/{len(subpages_to_visit)}", file=sys.stderr)
        time.sleep(0.5)

    all_data["_subpages"] = sub_data
    out = "/tmp/opencode/waza_links.json"
    with open(out, "w") as f:
        json.dump(all_data, f, indent=2)
    total_drive = sum(len(v.get("drive_ids", [])) for k, v in all_data.items() if k != "_subpages")
    total_pdf = sum(len(v.get("pdfs", [])) for k, v in all_data.items() if k != "_subpages")
    total_sub_drive = sum(len(v.get("drive_ids", [])) for v in sub_data.values())
    total_sub_pdf = sum(len(v.get("pdfs", [])) for v in sub_data.values())
    print(f"Saved {out}: main={total_drive} drive ids, {total_pdf} pdfs; subpages={len(sub_data)} with {total_sub_drive} drive ids, {total_sub_pdf} pdfs", file=sys.stderr)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Extract subject names for each TIE book Drive link from wazaelimu subpages.
The pages list books in HTML tables: '1. SUBJECT OPEN READ DOWNLOAD'.
"""
import json, re, time
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfHarvester/1.0)"}
DRIVE_RE = re.compile(r"https://drive\.google\.com/(?:file/d/|open\?id=)([\w-]+)")

def title_of(page):
    return page.rstrip("/").split("/")[-1].replace("-", " ").title()

def clean_subject(text):
    text = re.sub(r"^\d+\s*[\.\)]\s*", "", text)
    # remove spaced-out promo words like O PEN, O P E N
    text = re.sub(r"\bO\s*P\s*E\s*N\b", "", text, flags=re.I)
    text = re.sub(r"\b(OPEN|READ|DOWNLOAD|PDF|NEW)\b", "", text, flags=re.I)
    text = re.sub(r"\s+", " ", text).strip(" -:.,")
    return text

def medium_of(page):
    t = page.lower()
    if "swahili" in t or "kiswahili" in t or "darasa" in t: return "swahili"
    if "english" in t or "standard" in t: return "english"
    return "unknown"

def level_of(page):
    t = page.lower()
    m = re.search(r"(standard|darasa|form)[- ]?(one|two|three|four|five|six|seven|1|2|3|4|5|6|7)", t)
    if m:
        kind, num = m.group(1), m.group(2)
        words = {"one":"One","two":"Two","three":"Three","four":"Four","five":"Five","six":"Six","seven":"Seven","1":"One","2":"Two","3":"Three","4":"Four","5":"Five","6":"Six","7":"Seven"}
        name = words.get(num, num)
        return f"{'Form' if kind == 'form' else 'Standard'} {name}"
    return "Unknown"

def main():
    links = json.load(open("/tmp/opencode/waza_links.json"))
    result = {}  # drive id -> {title, subject, level, medium, page}
    pages = set()
    for cat, v in links.items():
        if cat == "_subpages": continue
        pages.update(v.get("subpages", []))
    for url in sorted(pages):
        try:
            r = requests.get(url, headers=HEADERS, timeout=30)
            if r.status_code != 200: continue
        except Exception:
            continue
        soup = BeautifulSoup(r.text, "html.parser")
        page_title = title_of(url)
        medium = medium_of(url)
        level = level_of(url)
        # Walk rows: each <tr> containing a drive link; subject text is in the row.
        for tr in soup.find_all("tr"):
            links_in_row = [m.group(1) for a in tr.find_all("a", href=True)
                            for m in [DRIVE_RE.search(a["href"])] if m]
            if not links_in_row: continue
            row_text = re.sub(r"\s+", " ", tr.get_text(" ", strip=True))
            # Strip trailing OPEN / READ / DOWNLOAD words and leading number.
            subject = clean_subject(row_text)
            if not subject or len(subject) > 120: subject = page_title
            for did in links_in_row:
                if did not in result:
                    result[did] = {
                        "title": f"{subject} {level} TIE Book",
                        "subject": subject,
                        "level": level,
                        "medium": medium,
                        "page": url,
                    }
        time.sleep(0.3)
    with open("/tmp/opencode/book_subjects.json", "w") as f:
        json.dump(result, f, indent=2)
    print(f"DONE: {len(result)} books with subjects", flush=True)
    for did, info in list(result.items())[:10]:
        print(f"  {info['title']} [{info['medium']}]", flush=True)

if __name__ == "__main__":
    main()

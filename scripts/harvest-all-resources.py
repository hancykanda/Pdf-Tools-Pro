#!/usr/bin/env python3
"""Read EVERY educational resource page on wazaelimu.com via WP REST API,
extract exact details from each page (class, subject, medium, type, Drive IDs),
and save structured JSON for import into ZevPdf.
"""
import json, re, time, sys
import requests

API = "https://wazaelimu.com/wp-json/wp/v2"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfHarvester/2.0)"}
DRIVE_RE = re.compile(r"drive\.google\.com/(?:file/d/|open\?id=)([\w-]+)")
PDF_RE = re.compile(r'https?://[^\s"\'<>]+?\.pdf(?:\?[^\s"\'<>]*)?', re.I)

def strip(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html or "")).strip()

def classify_page(title, text, cats_names):
    """Determine resource type from page title/content/categories."""
    t = (title + " " + " ".join(cats_names) + " " + text[:400]).lower()
    # Order matters: most specific first
    if any(k in t for k in ["uchambuzi", "analysis", "book analysis", "uhakiki", "play analysis", "novel analysis", "poetry analysis", "vitabu teule"]):
        return "book_analysis"
    if any(k in t for k in ["tie book", "tie books", "vitabu vya tie", "muhtasari", "teacher's guide", "teachers guide"]):
        return "book"
    if any(k in t for k in ["past paper", "mtihani", "necta", "exam", "mock", "test", "series", "terminal", "pre-necta"]):
        return "past_paper"
    if any(k in t for k in ["full notes", "notes form", "form one notes", "form two notes", "topic", "note"]):
        return "note"
    if any(k in t for k in ["readings", "reading", " Literature", "riwaya", "tamthiliya", "ushairi"]):
        return "reading"
    return "other"

def extract_details(title, text, cats_names):
    """Extract class/level, subject, medium from page content."""
    t = title + " " + text[:1500] + " " + " ".join(cats_names)
    tl = t.lower()
    # Level
    level = "unknown"
    m = re.search(r"\b(form|kidato|standard|darasa)\s*[- ]?\s*(one|two|three|four|five|six|seven|1|2|3|4|5|6|7)\b", tl)
    if m:
        words = {"one":"1","two":"2","three":"3","four":"4","five":"5","six":"6","seven":"7"}
        num = words.get(m.group(2), m.group(2))
        level = ("form" if m.group(1) in ("form","kidato") else "standard") + "-" + num
    elif any(x in tl for x in ["advanced level", "a level", "form five", "form six"]):
        level = "form5-6"
    elif any(x in tl for x in ["ordinary level", "o level"]):
        level = "form1-4"
    # Subject
    subjects = ["physics","chemistry","biology","mathematics","maths","geography","history","english","kiswahili","commerce","economics","agriculture","civics","computer","literature","general studies","book keeping","business studies","divinity","french","arabic","science","hisabati","stadi za kazi","food and nutrition","additional mathematics"]
    subject = "General"
    for s in subjects:
        if s in tl:
            subject = s.title(); break
    # Medium
    medium = "unknown"
    if "swahili medium" in tl or "kiswahili medium" in tl or "darasa" in tl or "kidato" in tl: medium = "swahili"
    elif "english medium" in tl or "standard" in tl: medium = "english"
    return level, subject, medium

def fetch_posts(category_id=None, category_name=""):
    """Fetch all posts from a category (or all), with content."""
    posts = []
    page = 1
    while True:
        url = f"{API}/posts?per_page=100&page={page}&_fields=id,slug,title,content,link,categories,date"
        if category_id: url += f"&categories={category_id}"
        try:
            r = requests.get(url, headers=HEADERS, timeout=60)
            if r.status_code != 200: break
            data = r.json()
            if not data: break
            posts.extend(data)
        except Exception as e:
            print(f"ERR {url}: {e}", file=sys.stderr); break
        page += 1
        if page > 100: break
    return posts

def main():
    # Fetch category names map
    cats = {}
    for p in [1,2,3]:
        try:
            r = requests.get(f"{API}/categories?per_page=100&page={p}&_fields=id,name", headers=HEADERS, timeout=30)
            if r.status_code != 200: break
            if not r.json(): break
            for c in r.json(): cats[c["id"]] = c["name"]
        except Exception: break
    print(f"Loaded {len(cats)} categories", flush=True)

    # Educational category IDs: use keyword filter on category names
    kw = ["note","book","analysis","past","paper","form","standard","darasa","necta","read","poetry","novel","play","tie","uhakiki","stadi","science","civic","elimu","historia","kiswahili","english","math","biology","chemistry","physics","history","geography","commerce","economics","agriculture","computer","literature","divinity","business","cira","how to","secondary","advanced","primary","pre-primary","academic"]
    edu_cats = [cid for cid, name in cats.items() if any(k in name.lower() for k in kw)]
    print(f"Educational categories: {len(edu_cats)}", flush=True)

    # Fetch posts per educational category
    seen = set()
    resources = []
    for i, cid in enumerate(edu_cats):
        posts = fetch_posts(cid)
        for p in posts:
            if p["id"] in seen: continue
            seen.add(p["id"])
            title = strip(p["title"]["rendered"])
            text = strip(p["content"]["rendered"])
            cats_names = [cats.get(c, "") for c in p.get("categories", [])]
            rtype = classify_page(title, text, cats_names)
            if rtype == "other": continue
            level, subject, medium = extract_details(title, text, cats_names)
            drive_ids = sorted(set(DRIVE_RE.findall(p["content"]["rendered"])))
            pdfs = sorted(set(PDF_RE.findall(p["content"]["rendered"])))
            resources.append({
                "id": p["id"], "slug": p["slug"], "title": title, "link": p["link"],
                "type": rtype, "level": level, "subject": subject, "medium": medium,
                "categories": cats_names, "drive_ids": drive_ids, "pdfs": pdfs,
                "text": text[:20000], "date": p.get("date", ""),
            })
        if (i+1) % 20 == 0:
            print(f"category {i+1}/{len(edu_cats)}: {len(resources)} resources", flush=True)

    with open("/tmp/opencode/waza_all_resources.json", "w") as f:
        json.dump(resources, f, indent=2)
    import collections
    print("DONE:", len(resources), "resources", flush=True)
    print("By type:", dict(collections.Counter(r["type"] for r in resources)), flush=True)
    print("By level:", dict(collections.Counter(r["level"] for r in resources)), flush=True)

if __name__ == "__main__":
    main()

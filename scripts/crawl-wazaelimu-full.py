#!/usr/bin/env python3
"""Deep crawl of wazaelimu.com to discover ALL resource types and pages."""
import json, re, time, sys
from urllib.parse import urljoin, unquote
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfCrawler/1.0)"}
BASE = "https://wazaelimu.com"
SEEN = set()
PAGES = {}

def get(url):
    try:
        r = requests.get(url, headers=HEADERS, timeout=30)
        if r.status_code == 200:
            return r.text
    except Exception as e:
        pass
    return ""

def main():
    # Seed URLs: homepage + sitemap + all category pages
    seeds = [BASE + "/", BASE + "/wp-sitemap.xml", BASE + "/sitemap_index.xml",
             BASE + "/category/notes-zote/",
             BASE + "/category/past-papers/past-papers-f2/",
             BASE + "/category/past-papers/past-papers-f4/",
             BASE + "/category/past-papers/past-papers-f6/"]
    html = get(BASE + "/wp-sitemap.xml") or get(BASE + "/sitemap_index.xml")
    if html:
        for u in re.findall(r"<loc>([^<]+)</loc>", html):
            if u.endswith(".xml"): seeds.append(u)
    queue = list(seeds)
    while queue and len(SEEN) < 1200:
        url = queue.pop(0)
        # normalize
        url = url.split("#")[0]
        if url in SEEN or not url.startswith(BASE): continue
        SEEN.add(url)
        h = get(url)
        if not h: continue
        soup = BeautifulSoup(h, "html.parser")
        # collect page metadata
        title = soup.title.get_text(strip=True) if soup.title else ""
        h1 = soup.find("h1")
        h1 = h1.get_text(" ", strip=True) if h1 else ""
        # count drive links and pdf links on this page
        drive_ids = set(re.findall(r"drive\.google\.com/(?:file/d/|open\?id=)([\w-]+)", h))
        pdfs = set(u for u in re.findall(r'https?://[^\s"\'<>]+?\.pdf', h, re.I))
        PAGES[url] = {"title": title, "h1": h1, "drive_ids": len(drive_ids), "pdfs": len(pdfs)}
        # extract all internal links
        for a in soup.find_all("a", href=True):
            u = urljoin(url, a["href"]).split("#")[0]
            if u.startswith(BASE) and u not in SEEN and len(queue) < 3000:
                # skip obvious non-resource paths
                if any(x in u for x in ["/wp-", "/feed", "/author/", "/page/", "?s=", "/tag/"]):
                    continue
                queue.append(u)
        if len(SEEN) % 50 == 0:
            print(f"crawled {len(SEEN)} pages, queue {len(queue)}", flush=True)
    with open("/tmp/opencode/waza_full_crawl.json", "w") as f:
        json.dump(PAGES, f, indent=2)
    print(f"DONE: {len(PAGES)} pages saved", flush=True)
    # print pages with most drive links (likely resource hubs)
    top = sorted(PAGES.items(), key=lambda x: -x[1]["drive_ids"])[:60]
    for u, info in top:
        print(f"{info['drive_ids']:3d} ids | {info['h1'][:70]} | {u}", flush=True)

if __name__ == "__main__":
    main()

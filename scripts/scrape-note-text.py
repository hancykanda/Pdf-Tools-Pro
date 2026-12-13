#!/usr/bin/env python3
"""Scrape readable inline note text from wazaelimu subpages into a JSON file.
Later merged into Resource.textContent by a TS script."""
import json, re, sys, time
from urllib.parse import unquote
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfHarvester/1.0)"}

def clean_text(html):
    soup = BeautifulSoup(html, "html.parser")
    # isolate the post content
    article = soup.find("article") or soup.find(class_=re.compile("entry-content|post-content")) or soup
    for tag in article.find_all(["script", "style", "nav", "footer", "aside", "form"]):
        tag.decompose()
    text = article.get_text("\n")
    lines = [re.sub(r"\s+", " ", l).strip() for l in text.split("\n")]
    lines = [l for l in lines if len(l) > 3]
    return "\n".join(lines)[:50000]

def main():
    links = json.load(open("/tmp/opencode/waza_links.json"))
    subpages = list(links["_subpages"].keys())
    out = {}
    for i, url in enumerate(subpages):
        try:
            r = requests.get(url, headers=HEADERS, timeout=30)
            if r.status_code == 200:
                text = clean_text(r.text)
                if len(text) > 500:
                    out[url] = text
        except Exception as e:
            pass
        if i % 20 == 0:
            print(f"scraped {i}/{len(subpages)}", flush=True)
        time.sleep(0.4)
    with open("/tmp/opencode/waza_note_text.json", "w") as f:
        json.dump(out, f, indent=2)
    print(f"DONE: {len(out)} pages with text saved", flush=True)

if __name__ == "__main__":
    main()

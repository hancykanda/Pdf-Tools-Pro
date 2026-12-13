#!/usr/bin/env python3
"""Re-fetch wazaelimu note pages and store FORMATTED HTML (headings, lists,
bold) so students see the same structure as the source site.
"""
import json, re, time, sys
import requests
from bs4 import BeautifulSoup

API = "https://wazaelimu.com/wp-json/wp/v2/posts"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfFormatter/1.0)"}
ALLOWED = {"h1","h2","h3","h4","h5","h6","p","ul","ol","li","strong","b","em","i","a","br","blockquote","table","thead","tbody","tr","th","td","div","span","sup","sub","u"}
DROP = {"script","style","nav","footer","aside","form","iframe","figure","figcaption"}

def clean_html(raw):
    soup = BeautifulSoup(raw, "html.parser")
    # find main article content
    article = (soup.find("div", class_=re.compile("entry-content|post-content|the-content"))
               or soup.find("article") or soup)
    for tag in article.find_all(DROP):
        tag.decompose()
    # remove all attributes except href on links; keep text structure
    for tag in article.find_all(True):
        if tag.name not in ALLOWED:
            tag.unwrap()
            continue
        attrs = dict(tag.attrs)
        tag.attrs = {}
        if tag.name == "a" and attrs.get("href"):
            href = attrs["href"]
            if href.startswith("http"): tag.attrs["href"] = href
    html = str(article)
    # remove empty paragraphs and excessive breaks
    html = re.sub(r"<p>\s*(?:&nbsp;|\s)*</p>", "", html)
    html = re.sub(r"(<br\s*/?>){3,}", "<br><br>", html)
    return html

def fetch_html(post_id):
    try:
        r = requests.get(f"{API}/{post_id}?_fields=content", headers=HEADERS, timeout=30)
        if r.status_code == 200:
            return clean_html(r.json()["content"]["rendered"])
    except Exception as e:
        pass
    return None

def main():
    from_db = json.load(open("/tmp/opencode/waza_ids.json")) if False else None
    # Get list of post ids we imported (from classified harvest)
    harvest = json.load(open("/tmp/opencode/waza_classified.json"))
    ids = [str(h["id"]) for h in harvest if h["type"] in ("note","book","book_analysis")]
    print(f"Re-scraping {len(ids)} pages with formatting…", flush=True)
    out = {}
    for i, pid in enumerate(ids):
        html = fetch_html(pid)
        if html and len(html) > 300:
            out[pid] = html
        if (i+1) % 100 == 0:
            print(f"  {i+1}/{len(ids)} done, {len(out)} formatted", flush=True)
        time.sleep(0.15)
    json.dump(out, open("/tmp/opencode/waza_formatted_html.json", "w"), indent=2)
    print(f"DONE: {len(out)} formatted pages", flush=True)

if __name__ == "__main__":
    main()

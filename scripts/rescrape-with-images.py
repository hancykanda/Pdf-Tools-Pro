#!/usr/bin/env python3
"""Re-fetch wazaelimu note pages preserving FORMATTED HTML and downloading
all images locally. Outputs:
  - /tmp/opencode/waza_formatted_html.json  (id -> HTML with local img paths)
  - /tmp/opencode/waza_images/<hash>.<ext>  (downloaded images)
  - /tmp/opencode/waza_image_map.json       (local path -> original URL)
"""
import hashlib, json, os, re, time
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

API = "https://wazaelimu.com/wp-json/wp/v2/posts"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfFormatter/2.0)"}
ALLOWED = {"h1","h2","h3","h4","h5","h6","p","ul","ol","li","strong","b","em","i","a","br","blockquote","table","thead","tbody","tr","th","td","div","span","sup","sub","u","img","figure"}
DROP = {"script","style","nav","footer","aside","form","iframe"}
IMG_DIR = "/tmp/opencode/waza_images"
os.makedirs(IMG_DIR, exist_ok=True)

def download_image(url, image_map):
    """Download image, return local placeholder path or None."""
    try:
        r = requests.get(url, headers=HEADERS, timeout=30)
        if r.status_code != 200 or len(r.content) < 100: return None
        ctype = r.headers.get("content-type", "")
        ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp"}.get(ctype.split(";")[0], ".img")
        h = hashlib.md5(url.encode()).hexdigest()[:16]
        fname = f"{h}{ext}"
        path = os.path.join(IMG_DIR, fname)
        if not os.path.exists(path):
            with open(path, "wb") as f: f.write(r.content)
        image_map[fname] = url
        return f"LOCALIMG::{fname}"
    except Exception:
        return None

def clean_html(raw, image_map):
    soup = BeautifulSoup(raw, "html.parser")
    article = (soup.find("div", class_=re.compile("entry-content|post-content|the-content")) or soup.find("article") or soup)
    for tag in article.find_all(DROP): tag.decompose()
    for tag in article.find_all(True):
        if tag.name not in ALLOWED:
            tag.unwrap(); continue
        attrs = dict(tag.attrs); tag.attrs = {}
        if tag.name == "a" and attrs.get("href") and attrs["href"].startswith("http"):
            tag.attrs["href"] = attrs["href"]
        if tag.name == "img":
            src = attrs.get("src") or attrs.get("data-src")
            if src:
                src = urljoin("https://wazaelimu.com/", src)
                local = download_image(src, image_map)
                if local:
                    tag.attrs["src"] = local
                    tag.attrs["alt"] = (attrs.get("alt") or "")[:200]
                else:
                    tag.decompose(); continue
            else:
                tag.decompose(); continue
    html = str(article)
    html = re.sub(r"<p>\s*(?:&nbsp;|\s)*</p>", "", html)
    html = re.sub(r"(<br\s*/?>){3,}", "<br><br>", html)
    return html

def main():
    harvest = json.load(open("/tmp/opencode/waza_classified.json"))
    ids = [str(h["id"]) for h in harvest if h["type"] in ("note", "book", "book_analysis")]
    print(f"Scraping {len(ids)} pages with images…", flush=True)
    out, image_map = {}, {}
    for i, pid in enumerate(ids):
        try:
            r = requests.get(f"{API}/{pid}?_fields=content", headers=HEADERS, timeout=30)
            if r.status_code == 200:
                html = clean_html(r.json()["content"]["rendered"], image_map)
                if len(html) > 200: out[pid] = html
        except Exception: pass
        if (i+1) % 100 == 0:
            print(f"  {i+1}/{len(ids)} done, {len(out)} pages, {len(image_map)} images", flush=True)
        time.sleep(0.15)
    json.dump(out, open("/tmp/opencode/waza_formatted_html.json", "w"), indent=2)
    json.dump(image_map, open("/tmp/opencode/waza_image_map.json", "w"), indent=2)
    print(f"DONE: {len(out)} formatted pages, {len(image_map)} images", flush=True)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Steady scraper with incremental saves + image dedup from disk. 4 workers."""
import hashlib, json, os, re, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

API = "https://wazaelimu.com/wp-json/wp/v2/posts"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfFormatter/4.0)"}
ALLOWED = {"h1","h2","h3","h4","h5","h6","p","ul","ol","li","strong","b","em","i","a","br","blockquote","table","thead","tbody","tr","th","td","div","span","sup","sub","u","img","figure"}
DROP = {"script","style","nav","footer","aside","form","iframe"}
IMG_DIR = "/tmp/opencode/waza_images"
HTML_PATH = "/tmp/opencode/waza_formatted_html.json"
os.makedirs(IMG_DIR, exist_ok=True)

def img_fname(url):
    ext = ".img"
    ctype = ""
    return hashlib.md5(url.encode()).hexdigest()[:16] + ext

def download_image(url):
    fname = img_fname(url)
    if os.path.exists(os.path.join(IMG_DIR, fname)):
        return fname
    try:
        r = requests.get(url, headers=HEADERS, timeout=20)
        if r.status_code != 200 or len(r.content) < 100: return None
        ctype = r.headers.get("content-type", "")
        ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp"}.get(ctype.split(";")[0], ".img")
        fname = hashlib.md5(url.encode()).hexdigest()[:16] + ext
        with open(os.path.join(IMG_DIR, fname), "wb") as f: f.write(r.content)
        return fname
    except Exception:
        return None

def process_post(pid):
    try:
        r = requests.get(f"{API}/{pid}?_fields=content", headers=HEADERS, timeout=25)
        if r.status_code != 200: return pid, None
        soup = BeautifulSoup(r.json()["content"]["rendered"], "html.parser")
        article = (soup.find("div", class_=re.compile("entry-content|post-content|the-content")) or soup.find("article") or soup)
        for tag in article.find_all(DROP): tag.decompose()
        imgs = []
        for tag in article.find_all("img"):
            src = tag.attrs.get("src") or tag.attrs.get("data-src")
            if src: imgs.append((tag, urljoin("https://wazaelimu.com/", src)))
            else: tag.decompose()
        image_map_local = {}
        for tag, url in imgs:
            fname = download_image(url)
            if fname:
                tag.attrs = {"src": f"LOCALIMG::{fname}", "alt": (tag.attrs.get("alt") or "")[:200]}
                image_map_local[fname] = url
            else:
                tag.decompose()
        for tag in article.find_all(True):
            if tag.name not in ALLOWED: tag.unwrap(); continue
            attrs = dict(tag.attrs); tag.attrs = {}
            if tag.name == "a" and attrs.get("href") and str(attrs["href"]).startswith("http"): tag.attrs["href"] = attrs["href"]
            if tag.name == "img" and attrs.get("src"): tag.attrs["src"] = attrs["src"]; tag.attrs["alt"] = (attrs.get("alt") or "")[:200]
        html = str(article)
        html = re.sub(r"<p>\s*(?:&nbsp;|\s)*</p>", "", html)
        html = re.sub(r"(<br\s*/?>){3,}", "<br><br>", html)
        return pid, (html if len(html) > 200 else None), image_map_local
    except Exception:
        return pid, None, {}

def main():
    harvest = json.load(open("/tmp/opencode/waza_classified.json"))
    ids = [str(h["id"]) for h in harvest if h["type"] in ("note", "book", "book_analysis")]
    out = {}
    image_map = {}
    remaining = ids  # full re-scrape: previous HTML lost image src attributes
    print(f"Resuming: {len(out)} done, {len(remaining)} remaining", flush=True)
    done = 0
    with ThreadPoolExecutor(max_workers=4) as ex:
        futs = {ex.submit(process_post, pid): pid for pid in remaining}
        for fut in as_completed(futs):
            pid = futs[fut]
            try:
                _, html, imap = fut.result()
                if html: out[pid] = html
                image_map.update(imap)
            except Exception: pass
            done += 1
            if done % 50 == 0:
                json.dump(out, open(HTML_PATH, "w"), indent=2)
                print(f"  {done}/{len(remaining)}, total formatted: {len(out)}", flush=True)
            time.sleep(0.1)
    json.dump(out, open(HTML_PATH, "w"), indent=2)
    json.dump(image_map, open("/tmp/opencode/waza_image_map.json", "w"), indent=2)
    print(f"DONE: {len(out)} formatted pages, {len(image_map)} image URLs mapped", flush=True)

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Fast parallel re-scrape: formatted HTML + images. Uses ThreadPoolExecutor."""
import hashlib, json, os, re, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

API = "https://wazaelimu.com/wp-json/wp/v2/posts"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ZevPdfFormatter/3.0)"}
ALLOWED = {"h1","h2","h3","h4","h5","h6","p","ul","ol","li","strong","b","em","i","a","br","blockquote","table","thead","tbody","tr","th","td","div","span","sup","sub","u","img","figure"}
DROP = {"script","style","nav","footer","aside","form","iframe"}
IMG_DIR = "/tmp/opencode/waza_images"
os.makedirs(IMG_DIR, exist_ok=True)
SESSION = requests.Session(); SESSION.headers.update(HEADERS)

def download_image(url):
    try:
        r = SESSION.get(url, timeout=15)
        if r.status_code != 200 or len(r.content) < 100: return None
        ctype = r.headers.get("content-type", "")
        ext = {"image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp"}.get(ctype.split(";")[0], ".img")
        fname = hashlib.md5(url.encode()).hexdigest()[:16] + ext
        path = os.path.join(IMG_DIR, fname)
        if not os.path.exists(path):
            with open(path, "wb") as f: f.write(r.content)
        return fname
    except Exception:
        return None

def process_post(pid):
    try:
        r = SESSION.get(f"{API}/{pid}?_fields=content", timeout=20)
        if r.status_code != 200: return pid, None, []
        soup = BeautifulSoup(r.json()["content"]["rendered"], "html.parser")
        article = (soup.find("div", class_=re.compile("entry-content|post-content|the-content")) or soup.find("article") or soup)
        for tag in article.find_all(DROP): tag.decompose()
        imgs = []
        for tag in article.find_all("img"):
            src = tag.attrs.get("src") or tag.attrs.get("data-src")
            if not src: tag.decompose(); continue
            imgs.append((tag, urljoin("https://wazaelimu.com/", src)))
        # download images in parallel for this post
        results = {}
        if imgs:
            with ThreadPoolExecutor(max_workers=8) as ex:
                futs = {ex.submit(download_image, url): (tag, url) for tag, url in imgs}
                for fut in as_completed(futs):
                    tag, url = futs[fut]
                    results[url] = fut.result()
        for tag, url in imgs:
            fname = results.get(url)
            if fname:
                tag.attrs = {"src": f"LOCALIMG::{fname}", "alt": (tag.attrs.get("alt") or "")[:200]}
            else:
                tag.decompose()
        for tag in article.find_all(True):
            if tag.name not in ALLOWED: tag.unwrap(); continue
            attrs = dict(tag.attrs); tag.attrs = {}
            if tag.name == "a" and attrs.get("href") and str(attrs["href"]).startswith("http"):
                tag.attrs["href"] = attrs["href"]
        html = str(article)
        html = re.sub(r"<p>\s*(?:&nbsp;|\s)*</p>", "", html)
        html = re.sub(r"(<br\s*/?>){3,}", "<br><br>", html)
        return pid, (html if len(html) > 200 else None), [f for f in results.values() if f]
    except Exception:
        return pid, None, []

def main():
    harvest = json.load(open("/tmp/opencode/waza_classified.json"))
    ids = [str(h["id"]) for h in harvest if h["type"] in ("note", "book", "book_analysis")]
    print(f"Fast scraping {len(ids)} pages…", flush=True)
    out, image_map = {}, {}
    done = 0
    with ThreadPoolExecutor(max_workers=16) as ex:
        futs = {ex.submit(process_post, pid): pid for pid in ids}
        for fut in as_completed(futs):
            pid = futs[fut]
            try:
                _, html, fnames = fut.result()
                if html: out[pid] = html
                for f in fnames:
                    image_map[f] = f
            except Exception: pass
            done += 1
            if done % 100 == 0:
                print(f"  {done}/{len(ids)} done, {len(out)} pages, {len(image_map)} images", flush=True)
    json.dump(out, open("/tmp/opencode/waza_formatted_html.json", "w"), indent=2)
    # rebuild image_map with URLs from earlier scraper if available
    old_map = {}
    if os.path.exists("/tmp/opencode/waza_image_map.json"):
        old_map = json.load(open("/tmp/opencode/waza_image_map.json"))
    old_map.update(image_map)
    json.dump(old_map, open("/tmp/opencode/waza_image_map.json", "w"), indent=2)
    print(f"DONE: {len(out)} pages, {len(old_map)} images", flush=True)

if __name__ == "__main__":
    main()

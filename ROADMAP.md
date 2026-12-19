# ZevPdf Overnight Work Roadmap (Dec 4, 2026)

Notifications: https://ntfy.sh/zev_root_vps6444384

## Step 1 — Past Papers page redesign
- Change API `/api/public/past-papers` to support `page` + `limit` (default 15).
- No papers returned unless `level` AND `subject` are both selected.
- Add pagination UI (Previous / Next / page numbers) in PastPapersBrowser.
- Show "Select a class and subject to load papers" empty state initially.

## Step 2 — Simplify site navigation + AdSense readiness
- Simplify header/footer navigation: clear groups (Tools, Past Papers, Notes, Books, Pricing, About, Legal).
- Ensure legal/info pages exist and have real, substantive content: About, Contact, Terms, Privacy, Cookie Policy, FAQ, Disclaimer, Sitemap.
- Add AdSense-ready structure: no ad blocking, static pages with enough text, consistent canonical metadata, robots.txt + sitemap.xml with all public pages.
- Keep footer "Past Papers" link intact.

## Step 3 — Investigate wazaelimu.com storage method
- DONE: Notes are Google Drive PDFs + inline readable HTML text. TIE books are direct PDFs on their WordPress/WP media or Drive links.

## Step 4 — Harvest source pages (all available links)
- TIE books form 5-6: /tie-books-download-pdf-form-1-6/
- Advanced notes form 5-6: /full-notes-advanced-level-form-5-6-all-subjects/
- Readings analysis form 3-4: /analysis-of-all-readings-play-novel-poetry-form-3-4/
- Secondary notes form 1-4: /full-notes-for-secondary-education-all-subjects/
- Primary TIE books std I-VII: /tie-books-for-primary-std-i-vii/ (sort English vs Swahili medium)
- Recurse into linked subject pages to collect all Drive/direct PDF links.

## Step 5 — Download & clean (remove watermarks)
- Download all PDFs to /tmp/opencode/waza_books_notes/.
- Use qpdf/gs/pikepdf to strip watermark layers/text where present; verify output opens.

## Step 6 — Upload to R2 + database
- Reuse storage.ts uploadFile; create Resource/Note DB records with metadata (category: book|note|reading, level, subject, medium, sourceUrl, r2Key, size).
- Scrape inline note text into DB where available for reading in-browser.

## Step 7 — Public notes/books pages
- Build /notes public browser with filters (level, subject, medium, category) + pagination (15/page), in-browser text reading where available, download links to R2.
- Link from header/footer navigation.

Notification policy: POST a message to ntfy after EVERY completed step.

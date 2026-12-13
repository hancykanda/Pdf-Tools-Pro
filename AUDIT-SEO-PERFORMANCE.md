# ZevPdf — SEO & Performance Audit

_Date: 2026-12-13 · Tool: Lighthouse 12 (mobile, simulated throttling) + manual checks_

## 1. Lighthouse scores (after fixes)

| Page | Performance | Accessibility | Best Practices | SEO |
|------|:-----------:|:-------------:|:--------------:|:---:|
| `/` (home) | 61–64 | 96 → 100* | 100 | **100** |
| `/schools` | 62 | **100** | 100 | **100** |
| `/schools/school/:slug` | 62 | **100** | 100 | **100** |
| `/past-papers` | 65–68 | 96 → 100* | 100 | **100** |

\* contrast fixes deployed in final build.

## 2. SEO — strong (100/100)

- Unique `<title>`, meta description and self-referencing canonical on every page.
- `sitemap.xml`: valid, ~11.5k URLs (past-papers, notes, schools, books, tools, blog).
- `robots.txt`: correct disallows + sitemap reference.
- Redirects: `http→https` and `www→apex` all return **301**.
- Structured data: Organization, WebSite, WebSite SearchAction, SoftwareApplication, BreadcrumbList, and `School` schema on profiles.
- Open Graph + Twitter cards + 1200×630 OG image.
- All `<img>` have `alt` text.
- 404 returns proper status.

## 3. Performance findings

| Metric | Home | /schools | Detail |
|--------|-----:|---------:|-------:|
| TTFB | ~60–100 ms | ~60 ms | ~70 ms |
| LCP | 3.1–3.4 s | 4.2 s | 4.4 s |
| TBT | 1.5–3.4 s | 1.0–1.5 s | 1.0–2.2 s |
| CLS | 0 | 0.005 | 0.025 |

**Bottlenecks**
- Large shared JS chunks (~107 KB, ~78 KB unused) → high TBT (main-thread script eval).
- Legacy JS polyfills served to modern browsers.
- Render-blocking CSS (19 KB).
- LCP is text (hero `<h1>`), slowed by CSS/font timing.

**Fixed in this pass**
- `/_next/static/*` now served `Cache-Control: public, max-age=31536000, immutable` (was 12 h via nginx `expires`).
- Fonts already `font-display: swap` (no blocking).

**Recommended next phase (engineering)**
1. Add a modern `browserslist` target to drop legacy polyfills.
2. Lazy-load below-the-fold heavy client components (`next/dynamic`).
3. Preload the hero font subset / inline critical CSS.
4. Audit large shared vendor chunk (React/Next runtime) for tree-shaking.
5. Consider `output: standalone` + `node .next/standalone/server.js` for the production process (current `next start` warns).

## 4. Accessibility fixes

- Footer headings `h4`→`h3` (sequential heading order) — schools.
- Raised footer link/text opacity (0.5→0.75) and darkened muted grey `--gray`/`--muted` to `#6d4b5c` — schools.
- Main site: `text-gray-400`→`text-gray-500` (≈4.8:1), AdSlot + SiteFooter bottom bar contrast.
- Tool page shells / step indicator inactive text darkened.

## 5. SEO fixes

- `/schools/search` now `noindex, follow` + removed from `sitemap.xml` + `robots.txt` disallow (avoids thin/duplicate indexing).
- `/schools/[type]` server-renders the school list (removed `force-dynamic`); region list uses reliable raw SQL `SELECT DISTINCT`.

## 6. Verified
- Build passes; all key routes return 200.
- `/_next/static` immutable cache confirmed.
- `/schools/secondary` emits 12 school cards in server HTML.
# Overnight build report — 20/21 Dec 2026

## Outcome
Live site is stable (`:3001`, 0 5xx after the final deploy). All requested
phases were executed; no school fact, exam result, rating, media item or job
field was invented — every imported row carries a real `sourceUrl`.

## 1. Research (cheap submodels, `opencode-go/deepseek-v4.1-flash`)
Three reports were collected in `/tmp/opencode/intl-research/` and summarised
into `docs/international-schools-sources.md`.

Only four countries had crawlable public directory data:
- **Morocco** — data.gov.ma CKAN, ODbL (July 2026).
- **South Africa** — DBE EMIS `National.xlsx` (Q3 2025). Contacts deliberately
  skipped because the source ToS restricts email harvesting.
- **Nigeria** — NEDI public API (states + FCT). `Lagos/Alimosho` hit the API's
  5,000-row cap (possible truncation, documented).
- **Côte d'Ivoire** — official DESPS 2021–22 PDFs.

Other researched countries have no usable public source: Uganda's terms ban
scraping, Rwanda's full list is behind a robots-disallowed API, Kenya's only
fallback is stale 2007/2016 data, Zimbabwe/Egypt/Ghana/Zambia/Malawi/
Ethiopia/Senegal/Cameroon/Angola have no working public directory. None of the
international sources publishes school logos, photos, videos or bulk
centre-level exam results — so no such data was invented.

## 2. Data model + routes
- `School.country` (default Tanzania), `examBoard`, `examResults`, `videos`.
- `/schools/country` and `/schools/country/[country]` (paginated 48/page after
  a scale incident), school profiles show country + a **Source ↗** link.
- Sitemap index `/sitemap-index.xml` + 25 chunks of 5,000 URLs; `robots.txt`
  points to the index. The legacy `/sitemap.xml` is capped at 10,000 school
  URLs. This fixed the 502s caused by rendering 113k URLs in one response.
- Home of `/schools` gained a "Browse by Country" internal-link section.

## 3. School imports (idempotent `upsert`, `update: {}`)
| Country | Imported | Skipped (no explicit level / duplicates) |
|---|---|---|
| Morocco | 10,584 | 6,387 private (no level column), 16 corrupt rows |
| South Africa | 21,499 | 3,329 unmapped phases, 699 duplicates |
| Nigeria | 80,882 | 210,154 without usable level, 7,418 duplicates |
| Côte d'Ivoire | 3,002 | 6 duplicates |
| **Total international** | **115,967** | |
| Tanzania (pre-existing) | 492 | |
| **Grand total (at import time)** | **116,459** |

> 21 Dec 2026 update: the 115,967 international profiles were thin (no
> descriptions, contacts, media or exam results and zero engagement), so they
> were unpublished from the website. Only the 492 detailed Tanzania profiles
> remain published; the rows are retained in DB (reversible) but excluded from
> sitemap and navigation. |

All international rows: `published=true`, `verified=false`, NULL
phone/email/logo/gallery/facilities/exam/media fields.

## 4. Images moved to our R2
User priority override: no more hotlinking from [the former public school directory].
- `scripts/migrate-school-images.ts` inventoried **6,357** refs (**5,422**
  unique external URLs), downloaded → WebP → R2 (`papers/school-images/...`)
  and relinked DB fields with a resume map.
- A relink bug (each ref rebuilt the original JSON array) was found and fixed;
  a dead 404 source image was removed from its gallery.
- `scripts/verify-school-images.ts`: **0 external refs**, sample 8/8 `200 image/webp`.
- Runbook: `docs/school-images-r2.md`.

## 5. Multilingual (partial, facts untouched)
`src/lib/i18n.ts` (en, sw, fr, ar, pt), cookie `zv_lang`, `LanguageSwitcher`
in the public SiteHeader, nav chrome translated. School facts/results are
never translated. Full translation of every page body remains future work.

## 6. /jobs module (complete)
`Job` model, `/jobs`, `/jobs/[slug]`, sitemap entries, daily 06:30 cron,
`scripts/jobs/ingest.ts` ingesting Remotive + Remote OK (113 initial jobs).
Remote OK attribution link is rendered without `nofollow` per its API terms.
Apply always goes to the original posting; no CV data is stored.

## 7. SEO work applied earlier the same day
GSC showed growth, not a drop (page clicks 34→97, impressions 394→846 over
16–18 Dec vs 13–15 Dec). 44 low-CTR opportunities (positions 5–10) were
found; top ones fixed:
- sourced `/learn/mandingo-wars-samori-toure-history-notes` (103 impressions,
  position 8.2, 0 clicks before),
- exact-match titles for notes/blog/past-paper hubs/paper pages/result pages,
  Swahili listings; removed a false "marking schemes available" claim,
- sitemap health, internal links, zero-downtime deploys.

## 8. Automation
`/root/scripts/overnight-wake.sh` + cron every minute 20:00–06:59; after 60 s
idle it continues this session with cheap `opencode-go/hy4-flash`. A bad
`--prompt` flag in the first version was fixed (prompt is now positional).
`ACTIVE` flag is set; heartbeat file gates the wake.

## Remaining / not done
- International schools have no images, videos or exam results because their
  public sources do not publish them.
- Kenya/Uganda/Rwanda/Burundi and eight other countries await a crawlable,
  licensed public source or written permission.
- GA4 Internal-traffic data filter must be checked by the user in the GA4 UI
  (no Admin API endpoint exists for data filters).
- Full body-text translation beyond the site-header chrome.

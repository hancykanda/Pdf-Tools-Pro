# Schools directory — competitor analysis and plan

Research date: 2026-12-15. Method: live fetch of competitor homepages, school profiles and
`sitemap.xml` (URL counts), on-page feature detection, schema extraction, and response-time
measurement. No invented traffic numbers — everything below is observable.

## The field

| Site | Indexed scale (sitemap) | What they actually do | Weak spots we can attack |
|---|---|---|---|
| **shule.co.tz** | ~32,500 URLs (12,038 secondary + 20,422 primary sitemaps) | Full portal: school pages, NECTA results, past papers & study materials. **Bilingual `/sw/` routes.** FAQ + WebSite schema. | School pages are thin (~250 words), heavy with ads, no fees/shortlist/apply. Category pages, not decision pages. |
| **shulevalley.co.tz** | 5,900 school pages + **27,002 "matokeo" pages** + 87 browse pages | Swahili-first. Results by **centre number**, application forms, virtual tour, reviews. | Weak English presence, thin English SEO, no comparison of fees/transport, no trust layer. |
| **desa.co.tz** | 25,936 URLs | Programmatic `/schools/in/{region}/{district}` pages, ownership/type filters, compare. Organization schema. | Mostly regional (Dodoma roots), school pages hard to read, no applications/leads, little content depth. |
| **shuledirectory.com** | `sitemap.xml` → 404 | "Tanzania schools & universities", results and performance rankings. | No sitemap, no schema: weak indexing. |
| **shulewiki.com** | no sitemap | Positioning: "Know how a school really did before you choose it" — results comparison. | No sitemap, narrow scope (results only), no fees/apply/leads. |
| **[the former public school directory]** | ~500 URLs | Source directory + **online application** + accounts. | Thin SEO surface; more of a data supplier / admissions tool than a discovery site. |
| **schoolmykids.com** | global | "Top 15 best schools in Tanzania" ranking pages, reviews, fees, ItemList + LocalBusiness schema. | Generic global content, not Tanzania-operational: no NECTA centre data, no applications. |

Secondary players: shuledirectory variants (shulezetu, shuleyetu, shule.matokeo), tanzapages,
internationalschools.net, doris.school (international-school niche), World's Top Schools rankings.

## Where we already win

- **Depth per profile.** Real curriculum, subjects, combinations, facilities photos, fees, per-year
  NECTA results with a trend chart, transport routes, reviews, similar schools — competitors show
  250–360 words; our profiles carry structured data plus working lead forms.
- **Speed.** Measured: our `/schools` 0.41 s / 91 KB, profile 0.17 s / 74 KB; shule.co.tz profile
  0.50 s, shulevalley 0.61 s. Mobile-first rendering with no client-side data fetch on load.
- **The only closed loop.** Shortlist → shareable link → side-by-side compare → one-profile
  multi-school application → owner inbox with lead source + conversion analytics. None of the
  local competitors do this end to end.
- **Trust design.** Verified badges granted by a human check, sponsored placement always labelled,
  no invented ratings (the review module only shows real visitor ratings).
- **Decision tools they don't have.** AI/rule-based matcher with natural-language search,
  NECTA rankings with explicit methodology, transport routes, recommendation from saved/viewed.
- **Programmatic breadth with real data.** 20 region + 30 type×region + 20 boarding + 19 "best"
  pages, per-year and per-school result pages, `/learn` guides. Sitemap is now ~12,800 URLs.

## Where they beat us today (be honest)

1. **Bilingual URLs.** shule.co.tz and shulevalley publish Swahili pages (`/sw/`, `matokeo`). Parents
   in Tanzania search in Swahili. We only have Swahili summary lines.
2. **Results-by-centre volume.** shulevalley has ~27k result pages (every centre number), we have
   ~1,081 school-year results. Their surface is bigger for long-tail result queries.
3. **District-level pages.** desa and shule.co.tz publish region→district pages; we stop at region.
4. **Domain age/brand/backlinks.** They have years of links and brand queries; we are new. This is
   the real reason they outrank us on head terms, not content.
5. **Ad-funded reach.** shule.co.tz monetises with ads and can afford broader coverage.

## Strategy: don't out-list them, out-decide them

Positioning: **"The school directory that gets your child a reply, not just a profile."**

Five wedges, in priority order:

1. **Transaction layer (our moat).** Make every profile actionable: apply, request a callback, ask
   about fees/transport, all tracked with the owner seeing lead source and conversion. Push schools
   to claim profiles so the loop is live. This is defensible because it needs school relationships,
   not just scraped data.
2. **Trust layer.** Verified badges + transparent sponsored labelling + "no paid ranking" statement.
   Thin ad-filled competitor pages cannot copy this cheaply. Sell verification as part of a paid
   owner plan later.
3. **Bilingual depth (must-close gap).** Ship Swahili versions of the highest-intent templates:
   region, type×region, results-by-year, school profile summary. Start with `/sw/` route segments
   and hreflang pairs; do not machine-translate whole pages blindly.
4. **Results season.** We're fast and already indexable; add district pages and per-centre result
   coverage, and publish the year hub the day NECTA releases (the bot + import pipeline is ready).
   This is a seasonal land-grab where speed beats authority.
5. **Backlink loop.** Embeddable badge for school websites + "verified on ZevPdf" widget + school
   owner outreach. Every claimed school is a potential editorial link.

## 30-day execution plan

**Week 1 — close the structural gaps**
- Swahili template set: region, type×region, school profile summary, results year page (+ hreflang).
- District pages under each region; add to sitemap and internal links.
- Import the remaining result years / centre data we already have; regenerate result pages.

**Week 2 — make the transaction layer visible**
- Owner outreach: claim → add fees, transport, photos (profile completeness shown in console).
- Add "Apply" and "Request callback" CTAs to location pages (currently profile-only).
- Ship comparison sharing (`/schools/compare?schools=a,b,c`) in WhatsApp messages.

**Week 3 — authority**
- Launch the badge program with a short email/WhatsApp template to claimed schools.
- Publish 10–15 `/learn` guides targeting "fees", "boarding", "how to choose", "results" queries.
- Get listed in Tanzanian education link sources (blogs, school association pages, directories).

**Week 4 — measure and double down**
- Search Console: find queries at position 8–20 with impressions; rewrite those titles/FAQs by hand.
- Kill or merge thin pages; expand any page with CTR < 2% but impressions > 200.
- Review conversion per school; feature the ones that answer parents fastest.

## KPIs to watch weekly

| Metric | Baseline today | 30-day target |
|---|---|---|
| Indexed pages (GSC) | not connected yet | ≥ 60% of sitemap |
| Organic clicks / week | 0 (no GSC) | first 200 |
| Queries in top 20 | unknown | 150 |
| Schools claimed / verified | 0 / 0 | 25 / 10 |
| Leads delivered to schools | 0 | 50 |
| Median profile TTFB | ~0.17 s | < 0.3 s |
| Bilingual coverage | results summaries only | 4 core templates |

## Week 1 progress

- **Swahili template set shipped.** `/sw/schools` (hub), `/sw/schools/region` (region index),
  `/sw/schools/region/[region]`, `/sw/schools/region/[region]/[district]`, `/sw/schools/[type]`,
  `/sw/schools/[type]/[region]` and `/sw/schools/boarding/[region]`. Each carries `hreflang`
  (`en` / `sw` / `x-default`) paired with its English counterpart; interface chrome is translated,
  published facts (names, fees, NECTA figures) are never altered.
- **District pages shipped** in both languages: region → district counts, district links on each
  region page, and 158 Swahili URLs now in the sitemap (12,997 total).

Next: results-season pages (per-centre coverage + year hub at release), then the badge/backlink program.

## Guardrails

- Never invent ratings, fees, rankings or "best" claims. "Best" pages state their method and only
  use published ratings + NECTA data.
- Sponsored placement is always labelled and never affects organic order.
- Auto-published guides stay inside the keyword bot's validation rules (no unsourced claims).
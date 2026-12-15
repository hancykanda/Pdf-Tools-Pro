# ZevPdf Schools platform

Everything below is live under `https://zevpdf.com/schools` unless noted.

## Directory surfaces

| Page | Purpose |
|---|---|
| `/schools` | Hub: search, categories, recently added carousel, recommendations, top-rated |
| `/schools/search` | Filtered directory (noindex) |
| `/schools/school/[slug]` | Full profile: Basic info, Academic (incl. NECTA trend), Facilities (incl. transport), Fee, Gallery, Apply |
| `/schools/region/[region]` | "Schools in Arusha" — all schools in a region |
| `/schools/[type]/[region]` | "Secondary schools in Arusha" |
| `/schools/boarding/[region]` | "Boarding schools in Arusha" |
| `/schools/best/[type]/[region]` | "Best primary schools in Dar es Salaam" (ratings + NECTA only, methodology stated) |
| `/schools/rankings` | NECTA comparison by exam type and year |
| `/schools/results` → `/results/[year]` → `/[type]` → `/[school]` | NECTA results by year, exam and school (English + Swahili summary) |
| `/schools/match` | AI/rule-based matcher + natural-language search |
| `/schools/shortlist` | Saved schools, shareable link, "apply to all" |
| `/schools/shortlist/[token]` | Public, read-only shared shortlist |
| `/schools/apply?list=[token]` | One profile → many schools |

## Trust and placement

- `School.verified` / `verifiedAt` → "Verified" badge on cards, profile, rankings, shortlists.
- `School.sponsoredUntil` → "Sponsored" label on the profile. Sponsorship is always labelled and never mixed into organic ranking.
- Admin → **Schools** (`/dashboard/admin/schools`): search any school, mark verified, sponsor for 30 days, end sponsorship.
- Owner console (`/owner`) → "Feature my school" toggle (Featured Institutions on `/schools`).

## Leads and applications

- Profile forms: **Message school**, **Request a call back**, **Apply online** (`SchoolContactForms`).
- APIs: `POST /api/schools/[slug]/inquiry`, `POST /api/schools/[slug]/apply`, `POST /api/schools/apply` (multi-school, one transaction).
- Every lead stores an entry-point `source` and a hashed IP for abuse control (in-memory rate limits).
- Owner console → **Leads**: inquiries, call-backs, applications, status workflow, contact links.
- Owner console → **Analytics**: views, contact clicks, inquiries, call-backs, applications, view-to-lead rate, lead sources.

## SEO keyword bot

- Scripts: `scripts/seo/*` (`harvest`, `gsc`, `score`, `generate`, `daily`).
- Daily run: autocomplete harvest → Search Console sync → scoring → auto-publish guides at `/learn/[slug]` (sanitised HTML, banned unsourced claims, near-duplicate protection).
- Cron: `15 4 * * *` (see `crontab -l`), logs at `/var/log/zevpdf-seo.log`.
- Admin dashboard: `/dashboard/admin/seo` (with a "Run the bot now" button).
- Sitemap includes `/learn`, all guides, location pages and NECTA results pages.

### Search Console setup (one time)

1. Google Cloud → create a project, enable **Search Console API**.
2. Create a **service account**, add a JSON key, download it to `/root/.config/zevpdf/gsc-service-account.json`.
3. In Search Console → Settings → Users and permissions, add the service account email (Full or Restricted).
4. Add to `.env`:

```
GSC_SITE_URL=sc-domain:zevpdf.com
GSC_SERVICE_ACCOUNT_JSON=/root/.config/zevpdf/gsc-service-account.json
NTFY_TOPIC=zev_root_vps6444384
SEO_MAX_ARTICLES=6
```

Until this is configured the bot runs on public data only (autocomplete + on-page signals).

## AI keys

`scripts/seo/generate.ts` uses `GROQ_API_KEY` first, then `GEMINI_API_KEY`.
`/api/schools/match` uses `generateWithGemini`. Both degrade gracefully to deterministic output when a key is missing or a quota is exhausted — matches still rank, explanations become rule-based.

## Sponsorship flow

1. Owner console → **Sponsored placement** card → choose 30 days (TZS 50,000) or 90 days (TZS 120,000), add phone/notes, request.
2. Admin → `/dashboard/admin/schools` → **Sponsorship requests** → approve after mobile-money payment is confirmed. Approving extends `School.sponsoredUntil` (stacks on top of an active window).
3. Sponsored profiles show a “Sponsored” label on the profile and cards; organic ranking is untouched.

## Backlink program

- Every school has an embeddable SVG badge: `/api/schools/{slug}/badge`.
- Owner console → **My School** → “Website badge” → copy the HTML snippet; it links back to the profile.
- `/schools/verified` lists only checked profiles.

## Swahili

- NECTA results pages carry a real-data Kiswahili summary.
- Region, type×region, boarding and “best” pages include a Kiswahili summary line with real counts.
- All other UI copy is English for now.

## Known gaps (next)

- Search Console verification still pending (bot reports “GSC not configured”).
- Sponsorship payment is confirmed manually; wiring SonicPesa to a sponsorship webhook is the next step.
- Site-wide Swahili toggle (only summaries today).
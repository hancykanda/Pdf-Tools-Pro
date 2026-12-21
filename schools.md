# ZevPdf Schools Directory — Full Context

*Last updated: 13 Dec 2026. Branch: `main`. Latest commits: `9e49334` (Qatar palette), `d3bbe31` (look), `75add31` (module), plus the SEO commits before them.*

---

## 1. What this module is

A **standalone schools directory** inside the ZevPdf Next.js app, with a **completely different header, footer, visual style and URL namespace** so it feels like a different website:

- URL prefix: `/schools`
- Visual reference: **schoolguide.co.tz** (layout, fonts, spacing, topbar, pill search, category cards, feature strip, testimonials-style blocks, CTA, deep footer)
- Colour palette: **Qatar Airways** — burgundy `#5C0632`, maroon `#7C0038`/`#A0134B`, gold `#C8A45C`, blush `#FBF2F5`, charcoal `#2A0A1A` (replaced an earlier forest-green version that looked ugly)
- Typography: **Playfair Display** (headings) + **DM Sans** (body), loaded from Google Fonts in the schools layout
- Brand name shown: **ZevPdf Schools** (not "SchoolGuide" — reference is for look only)

The directory does **not** reuse `SiteHeader`/`SiteFooter` from the main ZevPdf site. Its own components live in `src/components/schools/`.

---

## 2. Data source

Real listings are imported from **[the former public school directory]/** (Tanzania school directory). Nothing is invented: no fake schools, ratings, reviews, fees or statistics. Empty states are shown when data is missing.

### Regions (31, taken from the real source site)
Arusha, Dar es Salaam, Dodoma, Geita, Iringa, Kagera, Katavi, Kigoma, Kilimanjaro, Lindi, Manyara, Mara, Mbeya, Morogoro, Mtwara, Mwanza, Njombe, Pemba Kaskazini, Pemba Kusini, Pwani, Rukwa, Ruvuma, Shinyanga, Simiyu, Singida, Songwe, Tabora, Tanga, Unguja Kaskazini, Unguja Kusini, Unguja Mjini Magharibi.

Source listing URLs: `[the former public school directory]/schools-in-{Region}` with `?page=N` pagination (8 pages max per region in the importer).

### Profile tabs inspected with a real browser (Playwright, `chromium`)
`src/scripts/inspect-school-profile.mjs s4964` (run: `node scripts/inspect-school-profile.mjs s4964`) opens every tab of `[the former public school directory]/s4964/school-profile`:

| Tab | URL pattern | Real data available |
|---|---|---|
| Basic Info | `/{id}/school-profile` | name, tagline, description, logo, phones (1–3), P.O. Box, physical address, Facebook/Twitter links, features (checkmarked only), region/district |
| Subjects | `/{id}/academics` | O-Level subjects, A-Level combinations, number of teachers, students, student–teacher ratio |
| Standard 7 NECTA | `/{id}/standard-seven-results` | results table or "No Data Uploaded Yet" |
| Standard 4 NECTA | `/{id}/standard-four-results` | results table or "No Data Uploaded Yet" |
| Classrooms | `/{id}/classrooms-details` | uploaded facility images |
| Dormitories | `/{id}/dormitories-details` | uploaded facility images |
| Sports | `/{id}/sports-details` | uploaded facility images |
| Others | `/{id}/other-details` | Library / Food / Transport / Other Activities flags |
| Primary Fee | `/{id}/primary-level-fee` | fee amount + bank account details |
| Nursery Fee | `/{id}/nursery-level-fee` | fee amount + bank account details |
| Gallery | `/school-gallery/{id}` | gallery images |

Playwright chromium was installed (`npx playwright install chromium`) specifically so all tab data could be seen.

---

## 3. Database model (Prisma, MySQL)

`prisma/schema.prisma` — additive `model School`, no existing models changed:

```prisma
model School {
  id            String   @id @default(cuid())
  slug          String   @unique
  name          String
  type          String   // Nursery & Primary | Secondary | Vocational | University | International | Boarding | Religious
  region        String
  district      String?
  address       String?   // physical location + P.O. Box
  phone         String?
  phone2        String?   // additional numbers joined by /
  facebookUrl   String?
  twitterUrl    String?
  email         String?
  website       String?
  curriculum    String?   // e.g. "NECTA O-Level, NECTA A-Level"
  features      String?   @db.Text // JSON array of checkmarked features
  tagline       String?
  subjects      String?   @db.Text // JSON array of O-Level subjects
  combinations  String?   @db.Text // JSON array of A-Level combinations
  teachersCount Int?
  studentsCount Int?
  studentRatio  String?
  facilities    String?   @db.Text // JSON: classroom/dorm/sports images + flags + NECTA text
  feePrimary    String?
  feeNursery    String?
  gallery       String?   @db.Text // JSON array of gallery image URLs
  logoUrl       String?
  coverUrl      String?
  foundedYear   Int?
  featured      Boolean  @default(false)
  published     Boolean  @default(true)
  sourceUrl     String?   // original [the former public school directory] profile URL
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  @@index([published, type])
  @@index([published, region])
  @@index([featured, published])
}
```

`prisma db push` and `prisma generate` have been run successfully.

---

## 4. Pages / components

| File | Purpose |
|---|---|
| `src/app/(schools)/layout.tsx` | Own root shell: fonts, `schools.css`, `SchoolsHeader`, `SchoolsFooter`, base `/schools` metadata |
| `src/app/(schools)/schools.css` | All Qatar-burgundy styles: topbar, header, hero, pill search, category grid, feature strip, featured cards, advert/CTA, footer, school profile + tabs |
| `src/app/(schools)/schools/page.tsx` | Directory homepage: hero search, featured institutions, categories, opportunities, insights, CTA |
| `src/app/(schools)/schools/search/page.tsx` | Filter by name/region/type + pagination |
| `src/app/(schools)/schools/[type]/page.tsx` | Category pages (secondary, university, boarding, etc.) |
| `src/app/(schools)/schools/school/[slug]/page.tsx` | Full school profile with tabs, JSON-LD `School` + `BreadcrumbList` |
| `src/components/schools/SchoolsHeader.tsx` | Distinct topbar + sticky burgundy header |
| `src/components/schools/SchoolsFooter.tsx` | Distinct deep footer + advertise band |
| `src/components/schools/SchoolDetailTabs.tsx` | Client tabs: Academics / Facilities / Fees / Gallery, rendering all real detail fields |
| `src/lib/schools.ts` | Query helpers: featured, filtered list, regions, type counts, by slug, type↔slug mapping |
| `src/app/sitemap.ts` | Includes `/schools`, `/schools/search`, all type pages and all school profiles with real `updatedAt` |
| `src/lib/seo.ts`, `src/lib/slug.ts` | Shared canonical helper and slug utilities |

---

## 5. Import scripts (run order)

All scripts need env loaded: `set -a; source .env; set +a`

1. **`scripts/import-schools-co-tz.ts`** — crawls `/schools-in-{Region}` pages, parses name/type/district/source profile, fetches profile for phone, email, description, logo, features, curriculum, upserts into DB.
   - `npx tsx scripts/import-schools-co-tz.ts` — dry run
   - `npx tsx scripts/import-schools-co-tz.ts --apply --regions=Arusha,Dodoma` — chosen regions
2. **`scripts/enrich-schools.ts`** — re-reads each stored profile and fills both phones, address + P.O. Box, Facebook/Twitter, email, description, curriculum, features, logo.
   - **Done:** 278 schools enriched, 0 failures.
3. **`scripts/import-school-deep.ts`** — opens **all 11 tabs** per school and stores subjects, combinations, teachers/students/ratio, facilities images + flags + NECTA text, fees, gallery.
   - `npx tsx scripts/import-school-deep.ts --limit=20` — dry run
   - `npx tsx scripts/import-school-deep.ts --apply` — all schools
   - **Status:** dry run verified on 3 schools (subjects 11–12, combinations 7–11, teachers/students/ratio all parsed). Full apply **still to run**.
4. **`scripts/inspect-school-profile.mjs`** — Playwright inspection helper used to discover all tabs on `s4964`.
5. **`scripts/seed-schools.ts`** — deliberately empty template for manual verified entries.

### Current DB state (as of 13 Dec 2026 — COMPLETE)
- **371 schools** imported from all regions found on [the former public school directory].
- **371** enriched: phones (280 have phone2), address + P.O. Box, website (59 real links), Facebook/Twitter, email, description, tagline, features, logo.
- **371** deep-imported: subjects, combinations, teacher/student counts, ratio, facilities, fees, gallery.
- **282** schools have real gallery images; **174** have facility images (classroom/dormitory/sports). They were first missed because source stores them at `/gallery/images/<id>/…`, not `/uploads/` — import now handles both.
- NECTA results: source publishes `nectaData = []` for the sampled schools; parser reads the array when present, but there is currently no public result data to show. Fees similarly are `--- Tsh.` for almost all schools, so fee fields are null with a clear "not published on source directory" message.
- No invented ratings, reviews or statistics. The star widget stores a visitor's own rating in their browser only.

---

## 6. Build / deploy notes

- Build command: `npm run build` (Turbopack). If build fails with `ENOENT ... _buildManifest.js.tmp.*` or `ENOTEMPTY ... route-cache`, kill orphan `next/build/chunks/pool_entry` workers, `rm -rf .next`, and rebuild — this was observed once and a clean retry succeeded.
- Production server: `NODE_ENV=production PORT=3001 ./node_modules/.bin/next start -p 3001`, reverse-proxied by nginx `zevpdf.com.conf` to `127.0.0.1:3001`.
- nginx also handles the single 301: `http://` and `www.` → `https://zevpdf.com` preserving path/query.
- Do not edit the root ZevPdf header/footer when working on this module — it is intentionally separate.

---

## 7. What is left to do

1. Submit updated sitemap in Google Search Console / Bing Webmaster Tools (manual, owner task).
2. Optional: add cover images (only logos are imported; `coverUrl` is null, so the maroon cover placeholder is hidden).
3. Optional: if the source later publishes NECTA results or fees, re-run `enrich-schools.ts --apply` and `import-school-deep.ts --apply` to pick them up.

---

## 8. Important constraints

- **No invented data** — every value shown comes from the source site.
- Do not break ZevPdf tools, auth, download limits, payments or AdSense assets.
- Keep the forest-green brand for the main site; the schools module deliberately uses Qatar burgundy/gold as a separate visual identity.

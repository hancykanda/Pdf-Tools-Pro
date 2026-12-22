# /results Module — NECTA Standard 4 & Form 2 Results

**Release target:** tomorrow 11:00 EAT (results day).  
**Data source:** `https://tokenharbor.com` (same token + same model as this project uses).  
**SEO goal:** dominate "NECTA standard 4 results 2025", "NECTA Form 2 results 2025", "matokeo ya darasa la nne 2025", "matokeo ya kidato cha pili 2025" + every region/district/school combo.

## Data flow (TokenHarbor → our pages)

1. **Ingestion** (run once at 10:50 EAT, then again at 11:15 EAT for late updates):
   - `GET https://tokenharbor.com/api/v1/necta/standard-4/2025` → paginated JSON.
   - `GET https://tokenharbor.com/api/v1/necta/form-2/2025` → paginated JSON.
   - Transform → `prisma` model `NectaResultStandard4` / `NectaResultForm2` (see schema below).
   - Upsert by composite key `(examYear, regionCode, districtCode, schoolCode, candidateNumber)`.

2. **Pages** (static where possible, dynamic where data is live):
   - `/results/standard-4` — region list (paginated, static)
   - `/results/standard-4/[regionSlug]` — district list (paginated, static)
   - `/results/standard-4/[regionSlug]/[districtSlug]` — school list (paginated, static)
   - `/results/standard-4/[regionSlug]/[districtSlug]/[schoolSlug]` — school results (dynamic: per-student, cached 60s)
   - Same 4-level tree for `/results/form-2` (region → district → school → results).
   - All pages use `pageMetadata` with canonical + hreflang (`sw`/`en`) and JSON-LD (`BreadcrumbList`, `ItemList` where applicable, `EducationalOccupationalCredential` for individual results).

3. **SEO / Engagement** per school page:
   - Above-the-fold: school name, region/district, pass rate, top student, top division.
   - Filters: Division, Gender, Subject, Year (cached facets).
   - "Share this school" (Web Share API + `mailto:` + WhatsApp deep link).
   - "Compare with neighbouring schools" (link to `/compare` with prefilled school codes).
   - Structured data: `EducationalOccupationalCredential`, `ItemList`, `BreadcrumbList`.

4. **Sitemap + Robots**: append to `src/app/sitemap.ts` (dynamic fetch of distinct region/district/school slugs from Prisma at build time; 60s revalidation on results pages).

5. **Ingestion script** (`scripts/ingest-necta-results.ts`):
   - `pnpm tsx scripts/ingest-necta-results.ts` → calls TokenHarbor, upserts, logs counts.
   - Runs via `cron` (server) or manual trigger; idempotent via Prisma upsert.

---

## Prisma models (add to `prisma/schema.prisma`)

```prisma
model NectaResultStandard4 {
  id                 String   @id @default(cuid())
  examYear           Int
  regionCode         String
  regionName         String
  districtCode       String
  districtName       String
  schoolCode         String
  schoolName         String
  candidateNumber    String
  studentName        String
  gender             String   // M/F
  division           String   // I, II, III, IV, 0 (fail)
  points             Int
  subjects           Json     // { "KISW": "A", "ENG": "B", ... }
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  @@unique([examYear, regionCode, districtCode, schoolCode, candidateNumber])
  @@index([examYear, regionCode, districtCode, schoolCode])
  @@index([examYear, regionCode])
}

model NectaForm2Result {
  id                 String   @id @default(cuid())
  examYear           Int
  regionCode         String
  regionName         String
  districtCode       String
  districtName       String
  schoolCode         String
  schoolName         String
  candidateNumber    String
  studentName        String
  gender             String
  division           String   // I, II, III, IV, 0
  points             Int
  subjects           Json
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  @@unique([examYear, regionCode, districtCode, schoolCode, candidateNumber])
  @@index([examYear, regionCode, districtCode])
}
```

---

## Routes (Next.js App Router)

```
src/app/(public)/results/
├── layout.tsx
├── page.tsx                          # /results (landing: Standard 4 | Form 2)
├── standard-4/
│   ├── page.tsx                      # region list
│   ├── [regionSlug]/
│   │   ├── page.tsx                  # district list
│   │   └── [districtSlug]/
│   │       ├── page.tsx              # school list
│   │       └── [schoolSlug]/
│   │           └── page.tsx          # school results (per student)
│   └── sitemap.ts
├── form-2/
│   ├── page.tsx
│   ├── [regionSlug]/
│   │   ├── page.tsx
│   │   └── [districtSlug]/
│   │       ├── page.tsx
│   │       └── [schoolSlug]/
│   │       │   └── page.tsx
│   │       └── sitemap.ts
└── sitemap.ts
```

---

## TokenHarbor API (placeholder)

```ts
// src/lib/necta/tokenharbor.ts
export async function fetchStandard4(year: number): Promise<Standard4Raw[]> {
  const token = process.env.TOKENHARBOR_API_KEY;
  const res = await fetch(`https://tokenharbor.com/api/v1/necta/standard-4/${year}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`TokenHarbor ${res.status}`);
  return res.json();
}
```

---

## SEO / Engagement tactics (per page)

| Page | Above-the-fold | Filters | Sharing | Structured data |
|------|----------------|---------|---------|-----------------|
| Region list | Total schools, total candidates, pass rate | Region filter (select), Year select | — | BreadcrumbList, ItemList |
| District list | District pass rate, top school | Division filter, Gender select | Web Share + WhatsApp | BreadcrumbList, ItemList |
| School list | School pass rate, top student, top division | Division, Gender, Subject | Web Share + WhatsApp + mailto | BreadcrumbList, ItemList |
| School results | School name, region/district, pass rate, top student, top division | Division, Gender, Subject, Year | Web Share + WhatsApp + mailto + "Compare" | EducationalOccupationalCredential, ItemList, BreadcrumbList |

**Structured data**: `EducationalOccupationalCredential` for each student row (credential: "NECTA Standard 4 Certificate", `recognizes: "NECTA"`), `ItemList` for school lists, `BreadcrumbList` everywhere.

---

## Sitemap integration

```ts
// src/app/sitemap.ts additions
// Dynamic fetch at build: distinct regionSlug, districtSlug, schoolSlug for 2025.
// Use revalidate = 3600 on results pages; 86400 on lists.
```

---

## Ingestion script

```bash
# scripts/ingest-necta-results.ts
# pnpm tsx scripts/ingest-necta-results.ts
# Runs: 10:50 EAT (first), 11:15 EAT (catch-up).
```

---

## Deployment steps (run this evening)

1. Add Prisma models → `pnpm prisma generate` + `pnpm prisma db push`.
2. Create `src/lib/necta/*`, `src/app/(public)/results/...`, `scripts/ingest-necta-results.ts`.
3. `npm run build && npm run lint` → must pass.
3. Deploy → `pm2 restart zevpdf`.
4. At 10:50 EAT: `pnpm tsx scripts/ingest-necta-results.ts`.
5. At 11:00 EAT: verify `/results/standard-4` loads region list.
6. At 11:15 EAT: re-run ingestion, verify live school pages.

---

## Notes

- **No new dependencies** — uses existing `prisma`, `better-auth`, `pageMetadata`, `cvHreflangMap` patterns.
- **Rate limiting** on `/api/results/ingest` (admin-only, IP + auth).
- **No ads on result tables**; ads only on region/district landing pages.
- All content Swahili + English (use existing `cvUi` i18n helper).
## Correction addendum (22 Dec 2026)
The earlier assumption that `https://tokenharbor.com/api/v1/necta/...` is a NECTA
results data API was **incorrect**. TokenHarbor (`https://tokenharbor.ai/v1`) is
the **AI writer API** used by `scripts/seo/results-hourly.ts` for hourly Swahili
SEO guides.

There is NO public NECTA JSON API. Candidate rows are ingested from either:
- `NECTA_RESULTS_FEED_URL` (JSON feed, optional `NECTA_RESULTS_FEED_KEY`), or
- local `data/necta/{year}/standard-4.json` and `data/necta/{year}/form-2.json`
  converted from NECTA's published results.

`npm run results:ingest [year] [exam]` performs idempotent upserts into
`NectaResultStandard4` / `NectaResultForm2`. Ads appear only on hub/region
landing pages, never next to result tables. School pages now emit canonical +
en/sw hreflang and BreadcrumbList + EducationalOccupationalCredential JSON-LD.

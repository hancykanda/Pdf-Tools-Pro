# Nigeria school import (NEDI public API)

Importer: `scripts/intl-schools/nigeria.ts`

## Source

- **Publisher:** Nigerian Education Data Initiative (NEDI), Federal Ministry of Education — public API.
- **Endpoint:** `https://nedidata.education.gov.ng/api/v1/dimensions/schools`
- **Example:** `https://nedidata.education.gov.ng/api/v1/dimensions/schools?state=Abia&limit=5000`
- **Supporting endpoint:** `https://nedidata.education.gov.ng/api/v1/dimensions/geography` (state → LGA list, used only when a state response hits the API cap).
- **Fields returned:** `institution_key`, `institution_name`, `institution_type`, `institution_level`, `ownership_type`, `state`, `lga`.

### API pagination findings

- `limit` is supported with a maximum of **5000** (`limit=100000` returns HTTP 422).
- `page`, `offset`, `skip`, `take`, `search`, `q`, `institution_level` and `institution_type` are **ignored** by the API (same rows returned).
- Only `state` and `lga` filters work.
- The importer requests `limit=5000` per state. If a state returns the full 5000-row cap, it splits that state by LGA (from the geography endpoint) and fetches each `state` + `lga` query with `limit=5000`.
- 14 states hit the cap and were fetched by LGA: Abia, Adamawa, Bauchi, Benue, Delta, Enugu, Kaduna, Kano, Kwara, Lagos, Nasarawa, Niger, Ogun, Oyo.
- **Known blocker:** `Lagos / Alimosho` itself returns the 5000 cap (page is ignored), so that LGA may be truncated. This is logged as a warning on every run; the import does not invent the missing rows.

## Import behavior

- Runs as a **dry run by default**; pass `--apply` to write.
- Uses `PrismaClient` and `slugify` from `src/lib/slug`.
- Iterates all 36 states + FCT explicitly (API uses `Abuja Federal Capital Territory` for FCT).
- Slug: `${slugify(name)}-nigeria` (capped at 191 chars to fit the MySQL `VARCHAR(191)` slug column, suffix preserved).
- Duplicate slugs are deduped globally (first occurrence wins; collisions are skipped).
- Writes: `country = 'Nigeria'`, `state → region`, `lga → district`, `sourceUrl` = the exact API URL used for that record (state URL, or LGA URL for cap-split states), `published = true`, `verified = false`.
- Upsert uses `update: {}` so re-runs are idempotent and never overwrite existing/admin-edited or claimed records.
- Network: concurrency 3 states, 100 ms delay per request, 30 s timeout, 3 attempts with exponential backoff; DB writes use bounded concurrency.
- No phone, email, logoUrl, coverUrl, gallery, facilities, nectaResults, examResults or videos are read or written.

## Level mapping (conservative)

`type` is populated only when the API explicitly states a matching level in `institution_type` or `institution_level`:

- `PRE/PRIMARY`, `PRIMARY`, `PRY`, `NURSERY` → `Nursery & Primary`
- `JSS`, `SSS`, `SECONDARY`, `JUNIOR SECONDARY`, `SENIOR SECONDARY` → `Secondary`
- `VOCATIONAL`, `TECHNICAL`, `TVET` → `Vocational`
- `UNIVERSITY`, `TERTIARY`, `POLYTECHNIC`, `COLLEGE OF EDUCATION` → `University`
- `INTERNATIONAL` → `International`
- `BOARDING` → `Boarding`
- `RELIGIOUS`, `FAITH BASED` → `Religious`

Ownership markers (`PRIVATE`, `PVT`, `PUBLIC`, etc.) are never treated as levels. Raw source values are stored in `tagline` as `Ownership: … · Type: … · Level: …`.

Rows with no explicit usable level are **skipped** and never guessed (e.g. Abia has 5,149 such rows; nationally 210,154 rows were skipped, mostly `PRIVATE / PVT` markers). Only `Nursery & Primary` and `Secondary` appeared in the live NEDI data.

## Limitations / no invented data

- **No contacts:** NEDI publishes no phone, email, address or website.
- **No exam results:** No school-level exam results are published by this API, so `nectaResults` / `examResults` remain null and no exam bodies are assigned.
- **No media:** No school logos, cover photos, galleries or videos are published; image fields are left untouched for the separate R2 migration.
- **No ownership/profile descriptions:** Only basic directory facts (name, level, ownership, state, LGA) exist in the source.
- API data quality: source names include some truncated strings/codes; names are preserved as published (whitespace-normalised/trimmed only).

## Usage

```bash
set -a; source .env; set +a
npx --yes tsx scripts/intl-schools/nigeria.ts              # dry run
npx --yes tsx scripts/intl-schools/nigeria.ts --apply      # write
npx --yes tsx scripts/intl-schools/nigeria.ts --states=Abia,Lagos  # debug subset
```

## Run results (20 Dec 2026)

Dry run and `--apply` both fetched **37/37** states/territory and **189,668** source rows:

- Usable/deduped rows written: **80,882** (`Nursery & Primary`: 58,543; `Secondary`: 22,339)
- Skipped with no usable level: **210,154**
- Skipped duplicate slug: **7,418**
- Blank name/slug: **0**
- `Abuja Federal Capital Territory`: only 7 API rows, all lacked an explicit level → **0** imported
- Random sample verified in DB after apply: `published=true`, `verified=false`, no contact/media/exam fields, all have `sourceUrl` and `region`.

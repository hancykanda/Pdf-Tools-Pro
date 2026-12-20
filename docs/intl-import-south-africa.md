# South Africa school import (DBE EMIS Masterlist)

## Source

- Official page: https://www.education.gov.za/Programmes/EMIS/EMISDownloads.aspx
- Dataset: **National.xlsx**, Quarter 3 of 2025 (sheet `National`, 25,527 rows).
- Script: `scripts/intl-schools/south-africa.ts`
- Every imported record uses the EMIS Downloads page URL as `sourceUrl`; there is no per-school public profile URL in the source.

## Terms-of-use constraint

The source's terms restrict email harvesting. Therefore this importer **does not import email or phone numbers**, even though the workbook contains `Email` and `Telephone` columns. Do not add these fields in future runs without written permission / an updated terms review. The workbook also contains learner/educator counts, address fields, GIS coordinates, exam-centre numbers and quintile/NAS data; those are not imported. Coordinates in particular are ignored because the `GIS_Long` / `GIS_Lat` fields appear swapped.

## What is imported

Only source-published basic directory facts:

| DB field | Source column | Notes |
|---|---|---|
| `name` | `Official_Institution_Name` | Whitespace-normalised |
| `country` | — | Constant `"South Africa"` |
| `region` | `Province` | Official code mapped to full province name (`EC` → Eastern Cape, `FS` → Free State, `GT` → Gauteng, `KZN` → KwaZulu-Natal, `LP` → Limpopo, `MP` → Mpumalanga, `NW` → North West, `NC` → Northern Cape, `WC` → Western Cape) |
| `district` | `EIDistrict` | Kept as published |
| `type` | `Phase_PED` | Strict exact mapping only (see below) |
| `slug` | — | `${slugify(name)}-south-africa`; duplicates deduped by keeping the first row |
| `sourceUrl` | — | EMIS Downloads page URL |
| `published` / `verified` | — | `true` / `false` |

No other fields are populated: no `logoUrl`, `coverUrl`, `gallery`, `facilities`, `nectaResults`, `examResults`, `videos`, `phone`, `email`, `website`, `description`, `foundedYear`, counts or fees. Upserts use `update: {}` so re-runs are idempotent and do not overwrite existing or owner-enriched profiles.

## Type mapping (never guessed)

The source's `Phase_PED` is mapped only when it explicitly matches an allowed directory type:

- `PRIMARY SCHOOL` → `Nursery & Primary`
- `SECONDARY SCHOOL` → `Secondary`

All other phases are skipped rather than guessed: `COMBINED SCHOOL`, `INTERMEDIATE SCHOOL`, `SPECIAL NEEDS EDUCATION SCHOOL`, `SCHOOL OF SKILLS`, `ECD`, `HOSPITAL SCHOOL`. For diagnostics, the raw `Type_DoE` / `Phase_PED` / `Sector` combination is recorded as a skipped tagline in the run output, but the row is not written. `Type_DoE` and `Sector` (public/independent) are not used to invent `Vocational`, `Boarding`, `Religious`, etc.; no `Vocational`, `University`, `International`, `Boarding` or `Religious` types are asserted.

## Exam results and media

The EMIS masterlist contains no centre-level exam results and no school logos, photos or videos. Nothing is invented or imported for those fields.

## Usage

```bash
cd /www/wwwroot/zevpdf.com
set -a; source .env; set +a

# Dry run (default; downloads/caches workbook if needed)
npx --yes tsx scripts/intl-schools/south-africa.ts

# Optional: use a local copy of National.xlsx
npx --yes tsx scripts/intl-schools/south-africa.ts --file=/path/to/National.xlsx

# Write to DB (idempotent upsert, update: {})
npx --yes tsx scripts/intl-schools/south-africa.ts --apply
```

Fetching is polite: the workbook is downloaded once with a descriptive user-agent, a 2-minute timeout, exponential-backoff retries and a 1-second request delay, then cached in the OS temp directory as `za-emis-national-q3-2025.xlsx`. The current Q3 2025 National download link is hardcoded from the EMIS Downloads page (a DNN `LinkClick.aspx?fileticket=...` link); if DBE rotates the link, refresh `SOURCE_FILE_URL` in the script or supply `--file`.

## Observed counts (Q3 2025 National.xlsx)

- Source rows: 25,527
- Imported usable after dedupe by slug: 21,499 (`Nursery & Primary` 15,257; `Secondary` 6,242)
- Skipped for no exact allowed type: 3,329
  - By phase: 2,594 combined, 359 intermediate, 330 special needs education, 26 school of skills, 16 ECD, 4 hospital schools
- Skipped duplicate slug: 699
- Skipped blank name/slug or unknown province: 0

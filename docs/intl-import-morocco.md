# Morocco school import

Importer: `scripts/intl-schools/morocco.ts`

## Source and licence

- Portal group: <https://data.gov.ma/data/fr/group/education>
- Publisher: Ministère de l'Éducation Nationale, du Préscolaire et des Sports (MENPS), via the Moroccan open-data portal.
- Licence: **Open Database License (ODbL)** — attribution required. Data is attributed to MENPS / data.gov.ma. Any derived database must keep this attribution and share alike under ODbL.
- Discovery: CKAN API `https://data.gov.ma/data/api/3/action/package_search?fq=groups:education` (queried December 2026).

### July 2026 resources used (public schools only)

| Level (source wording) | Mapped `type` | Dataset / resource page (used as `sourceUrl`) | Rows |
|---|---|---|---:|
| Primaire (public) | Nursery & Primary | <https://data.gov.ma/data/fr/dataset/liste-des-etablissements-publics-primaire/resource/f98bdb47-19a8-4f4d-8407-ae08b56305d5> | 7,963 |
| Collégial (public) | Secondary | <https://data.gov.ma/data/fr/dataset/liste-de-etablissements-publics-collegial/resource/e13f4f7f-054e-4186-8197-bccf1bb251d2> | 2,401 |
| Qualifiant (public) | Secondary | <https://data.gov.ma/data/fr/dataset/liste-des-etablissements-publics-qualifiants/resource/3ce45071-bbb1-49b4-b8b3-00065c3a0f2e> | 1,653 |

Total public source rows: **12,017** (matches the portal's July 2026 count).

### Private file skipped

The July 2026 private-school file (`Etablissement_Privés_Juillet 2026.xlsx`, dataset `liste-des-etablissements-prives-2023`, 6,387 rows) has only name, address and location columns — **no level/cycle/type column**. Because the importer must not guess a school type and may only set `type` when the source explicitly states a matching level, all 6,387 private rows are skipped. It can be revisited if MEN publishes a private file with a level/type column.

The separate CPGE files are post-baccalaureate preparatory classes and do not map to the allowed directory types, so they are not imported.

## Import rules

- `slug` = `${slugify(name)}-morocco`; rows with duplicate slugs are deduplicated (first occurrence in source order wins). Some distinct schools share identical names in different cities and therefore collapse into one directory entry under this slug rule.
- `country` = `Morocco`, `name` = source `NOM_ETABL`, `published` = `true`, `verified` = `false`.
- `type`: only from the dataset's explicitly stated level (`Nursery & Primary` for primaire, `Secondary` for collégial/qualifiant). Raw source level is stored in `tagline` (`Primaire (public)`, `Collégial (public)`, `Qualifiant (public)`).
- Location mapping: `LL_REG` -> `region`; `LL_PROV` (province/préfecture) -> `district`; `AdresseL` + `LL_COM` (commune/city) -> `address`, because the schema has no separate city field.
- `sourceUrl` = the CKAN resource page URL for the dataset row.
- Rows whose `NOM_ETABL` was corrupted into an Excel date cell (16 public rows, e.g. Arabic names such as "11 يناير" auto-converted to a date) are skipped because there is no usable Latin name to slug; they are not invented or transliterated.
- No phone, email, website, contact, logo, cover, gallery, facilities, exam results, videos, ratings or description exists in these source files and none is invented or published. `logoUrl`, `coverUrl`, `gallery`, `facilities`, `nectaResults`, `examResults`, `videos` remain NULL.
- Writes use Prisma `upsert` with `update: {}` so re-runs are idempotent. Downloads use a 60s timeout and retries; DB writes run in batches of 25.

## Usage

```bash
set -a; source .env; set +a
npx tsx scripts/intl-schools/morocco.ts            # dry run (default)
npx tsx scripts/intl-schools/morocco.ts --apply    # write to DB
```

Dependencies: `xlsx` (already in package.json), Node 18+ global `fetch`.

## Expected counts (dry run)

- Source rows read: 12,017 public
- Malformed date-name rows skipped: 16
- Duplicate slugs skipped: 1,417
- Unique school rows prepared: **10,584** (Nursery & Primary 7,345; Secondary 3,239)

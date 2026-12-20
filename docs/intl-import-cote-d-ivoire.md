# Côte d'Ivoire school import (DESPS 2021–2022 PDFs)

Importer: `scripts/intl-schools/cote-d-ivoire.ts`

## Source and attribution

- Source page: <https://www.education.gouv.ci/index.php/Reseaux/etablissement>
- Page title: **Etablissements secondaires | MENA**
- Publisher: Ministère de l'Éducation Nationale (MENA), Direction des Examens et des Statistiques / DESPS; files dated **Publié le 06/02/2023**, school year **2021–2022**.
- Attribution: data is attributed to the Ivorian Ministère de l'Éducation Nationale / DESPS; each imported profile stores the exact PDF URL in `sourceUrl` and `tagline` cites `DESPS 2021–2022`.
- Links are discovered dynamically from the source page. Three official PDFs are published:

| PDF (`sourceUrl`) | Source heading | Rows parsed | Mapped `type` | Prepared after dedupe |
|---|---|---:|---|---:|
| <https://www.education.gouv.ci/assets/pdf/Reseau/Etablissement/fichier_11.pdf> | Liste des établissements privés | 2,365 | Secondary | 2,359 |
| <https://www.education.gouv.ci/assets/pdf/Reseau/Etablissement/fichier_12.pdf> | LISTE DES COLLEGES PUBLICS | 414 | Secondary | 414 |
| <https://www.education.gouv.ci/assets/pdf/Reseau/Etablissement/fichier_13.pdf> | LISTE DES LYCEES PUBLICS | 229 | Secondary | 229 |
| **Total** |  | **3,008** |  | **3,002** |

The DECO ranking PDF form linked elsewhere on the site returns a blank PDF and is intentionally ignored. No licence/terms statement is published on the page beyond it being an official government publication; attribution is retained via `sourceUrl` and documentation.

## Import rules

- Runs as a **dry run by default**; pass `--apply` to write.
- Uses `PrismaClient` and `slugify` from `src/lib/slug`.
- `slug` = `${slugify(name)}-cote-d-ivoire` (capped at 191 chars with suffix preserved; no slugs needed truncation in this run). Duplicate slugs are deduped globally, first source order wins (6 duplicates in `fichier_11.pdf`).
- `country` = `Côte d'Ivoire`; `name` = source establishment name, whitespace-normalised only; `published` = `true`; `verified` = `false`.
- **Level/type mapping (conservative):** `type` is set only from the source's explicitly stated secondary-school category. The source page is titled "Etablissements secondaires" and the three PDF headings are "LISTE DES COLLEGES PUBLICS", "LISTE DES LYCEES PUBLICS" and "Liste des établissements privés" (under the secondary-schools page). All 3,008 rows therefore map to `Secondary`; no type is inferred from an establishment's name. If an unrecognised list heading/non-secondary source were encountered, the row would be skipped and its raw status/level recorded in `tagline` diagnostics (0 rows skipped in this run).
- `tagline` preserves raw source facts: `Niveau: Secondaire (<Collège public|Lycée public|Établissement privé>) · Statut: … · Milieu: … · Régime: … · DESPS 2021–2022` (e.g. `Statut: Privé`, `Milieu: Urbain`, `Régime: Mixte`).
- Location mapping from the source hierarchy:
  - `Région` → `region` (French title case; canonicalised to the 33 region/district names published in the PDFs, repairing line-wrap/clipped forms such as `HAUT-` → `Haut-Sassandra`, `KABADOUG OU` → `Kabadougou`).
  - `Département` → `district` (French title case; source-rendered clipped variants repaired when the same region contains one longer matching department name, e.g. `NIAKARAMADOU` → `NIAKARAMADOUGOU`; genuinely distinct prefix-sharing departments such as `MAN`/`MANKONO` and `KANI`/`KANIASSO` are left untouched).
  - `Sous-Préfecture`, `Commune`, `Localité`, `quartier` → `address` (deduplicated hierarchy, title case), because the schema has no separate locality/quartier fields.
- `sourceUrl` = the exact PDF URL for the row's list.
- No phone, email, website, coordinates, logo, cover, gallery, facilities, `nectaResults`, `examResults`, `videos`, ratings or description exists in these PDFs and none is invented or written. `logoUrl`, `coverUrl`, `gallery`, `facilities`, `nectaResults`, `examResults`, `videos` remain NULL (image fields are also untouched by design for the separate R2 migration).
- Writes use Prisma `upsert` with `update: {}` in transactions of 25, so re-runs are idempotent and never overwrite existing/admin-edited rows.

## Extraction and data-quality limitations

- `pdftotext -tsv` (poppler-utils) is checked and used at runtime. The PDFs are Excel-exported fixed-width tables with wrapped cells; the importer reconstructs records from TSV word coordinates, repairing mid-word line wraps using a cross-PDF token dictionary and handling the two column layouts (`fichier_11`/`fichier_12` vs `fichier_13`).
- Source PDF rows are 2021–2022 administrative listings and may not reflect current school status, openings or closures.
- The PDFs contain no contacts, addresses beyond administrative hierarchy, coordinates, websites, school profiles/descriptions, images, videos or school-level exam results. No ranking data is published in these files.
- Source text is preserved as published (including source typos such as `C0LLEGE` and underscores). Some `Localité`/`quartier` values are visibly clipped/truncated in the PDF cells themselves (rendered text clipped by row height/column width, e.g. `YOPOUGON NIANGON SUD A GA`); these are not guessed or completed. A few rare `Département` values that are only prefix-clipped in the same region are normalised as described above.
- Only basic directory facts are imported; this is not a complete national school census, and establishments absent from these three DESPS secondary lists are not included.

## Usage

```bash
set -a; source .env; set +a
npx tsx scripts/intl-schools/cote-d-ivoire.ts            # dry run (default)
npx tsx scripts/intl-schools/cote-d-ivoire.ts --apply    # write to DB
```

Dependencies: Node 18+ global `fetch`, `pdftotext` (poppler-utils) on PATH.

## Run results (20 Dec 2026)

Dry run then `--apply` completed against the live DB:

- Source PDFs found: 3/3; source rows parsed: **3,008** (2,365 private + 414 collèges publics + 229 lycées publics)
- Unique schools prepared/written: **3,002** (`Secondary`: 3,002); regions represented: 33
- Skipped blank name/slug: 0; skipped no explicit matching level: 0; skipped missing region: 0
- Skipped duplicate slug: 6 (all within `fichier_11.pdf`)
- Slugs truncated to 191 chars: 0
- Applied: **3,002** Côte d'Ivoire school rows upserted with `update: {}`

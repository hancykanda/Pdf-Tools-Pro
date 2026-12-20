# International school sources — research findings

Research by cheap submodels (`opencode-go/deepseek-v4.1-flash`), 20 Dec 2026.
Only public, source-published facts may be imported. No invented data.

## East Africa (report complete)

| Country | Source | Usable data | Blockers / decision |
|---|---|---|---|
| Kenya | No official public directory. MoE https://www.education.go.ke/ is policy-only; NEMIS is login-only. Fallback ArcGIS layer (2007/2016 data) exists but stale, no contacts, unclear licence | If used at all: names/locations only | SKIP — stale data and unclear licence; no bulk current directory. |
| Uganda | https://emis.go.ug/emis/public-search | Name, type, ownership, status, location only | Terms explicitly ban scraping / data mining / commercial reuse without written consent → SKIP. |
| Rwanda | https://ireme.nesa.gov.rw/accredited-schools | 24 of ~4,985 records are in crawlable HTML | Full list sits behind a robots-disallowed API; needs NESA permission → SKIP until permission. |
| Burundi | Only https://data.humdata.org/dataset/hotosm_bdi_education_facilities | ~470 sparse OSM features; many unnamed/generic, no contacts/media | Too thin to publish as school profiles → SKIP. |
| Exam bodies | KNEC, UNEB, NESA, MENRS | Aggregate statistics only | No public bulk centre-level results; NESA result/API paths robots-disallowed; UNEB SMS/centre-portal only → no exam data to import. |
| Media | None of the above | — | No school logos, photos or videos published → nothing to migrate. |

## Southern & North Africa (report complete)

| Country | Source | Usable data | Blockers / decision |
|---|---|---|---|
| South Africa | DBE EMIS Masterlist — https://www.education.gov.za/Programmes/EMIS/EMISDownloads.aspx (`National.xlsx`, Q3 2025; 25,527 schools) | School name, province, district, type, coordinates (fields appear swapped — verify before use), email/phone present | ToS clause restricts email harvesting → import names/locations only, skip contacts. No centre-level exam results. |
| Zimbabwe | https://www.mopse.gov.zw/emis/ | Aggregate PDF reports only | No public school directory found; `mopse.co.zw` suspended, portal TLS invalid, EMAP is login-only → SKIP until a public source appears. |
| Egypt | Official EMIS directory https://search.emis.gov.eg/ (linked from https://emis.gov.eg/) | Potentially a school directory | Directory timed out from our network; `moe.gov.eg` 403; accessible EMIS portal is aggregate statistics only → retry later, no data yet. |
| Morocco | https://data.gov.ma/data/fr/group/education (July 2026 XLSX: 12,017 public + 6,387 private schools; ODbL licence, CKAN API) | Names, locations, public/private status, coordinates | No phone/email/website in current files; private list lacks level; MEN/CNEE sites unreachable → usable for basic directory under ODbL attribution. |

Pending report: West/other Africa (Nigeria, Ghana, Zambia, Malawi, Ethiopia, …).

No school imports are running yet: the R2 image migration
(`scripts/migrate-school-images.ts`) must finish first, per user instruction.

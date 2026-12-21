# Schools directory expansion — 20 Dec 2026

## Result
- Before: **371** school profiles.
- After: **492** profiles (**+121**).
- Types after: Secondary 400, Nursery & Primary 91, Vocational 1.
- Regions covered: 27.

## Source and method
- Source: **[the former public school directory]** — the same public directory used for the
  original 371 profiles. `robots.txt` allows crawling (`Disallow:` empty).
- Discovery: the source sitemap's listing/category pages (232 page URLs) were
  crawled and parsed with the same `search_output` listing structure used by
  `scripts/import-schools-co-tz.ts`. 492 unique school names were found.
- New = names **and** source profile IDs not already in our DB (compared after
  lowercasing/removing punctuation, so case/format differences don't create
  duplicates). 121 candidates matched that test.
- For each candidate the live profile page was fetched. Only profiles that
  returned a real `<h1>` name and a recognised Tanzania region were imported.
  One Zanzibar profile needed a region-normalisation fix
  (`Zanzibar - Unguja-Mjini-Magharibi` → `Unguja Mjini Magharibi`).
- Imported facts come **only** from the source profile/listing: name, type
  (from source feature flags first, then name), region, district, phone, email,
  description, logo URL, features/curriculum, and `sourceUrl`.
- **No ratings, review scores, invented statistics or made-up facilities.**
  New profiles start with `ratingCount = 0` and display "Not rated yet".

## Re-running
```bash
cd /www/wwwroot/zevpdf.com
export PATH=/root/.local/share/fnm/aliases/default/bin:$PATH
npx --yes tsx scripts/expand-schools-co-tz.ts           # dry run
npx --yes tsx scripts/expand-schools-co-tz.ts --apply   # insert only new names
```
The script uses `upsert(..., update: {})`, so existing profiles are never
overwritten — it is safe to re-run. It is polite: max 4 listing fetches and 3
profile fetches at a time, 120 ms between profile batches, 35 s per request.

## Deep data (same source, added 20 Dec 2026)
After the basic import, the existing deep importer was extended with `--new`
(targets only profiles with `facilities: null`) and a polite concurrency option:

```bash
npx --yes tsx scripts/import-school-deep.ts --new --apply --concurrency=3
npx --yes tsx scripts/import-necta-results.ts --new --apply
```

Results on the 121 new profiles:
- **87** have source gallery photos (hotlinked from [the former public school directory] — verified 200);
  all have teacher/student counts where published; **38** have subjects and
  combinations; facilities flags and fee strings are stored when present.
- **77** schools received **307 NECTA CSEE/FTNA summary records** (2022–2025)
  from `onlinesys.necta.go.tz`, using the centre number in their profile ID.
  Summaries are centre-level only (GPA, division counts, total passed) with the
  original NECTA URL — no student-level data.
- The remaining schools had no such data published at the source; nothing was
  invented for them.

## Verification
- New profile pages return HTTP 200 with correct canonical and title:
  `/schools/school/tambaza-high-school`, `/schools/school/al-muntazir-islamic-seminary`,
  `/schools/school/active-tot-s-zone`, `/schools/school/laureate-international-school-zanzibar`.
- EN/SW type and region listing pages render the new schools.
- Sitemap uses `revalidate = 3600`; a deploy rebuild regenerates it with all
  492 profiles immediately (otherwise it refreshes within an hour).

Commit: `3dc7683`.

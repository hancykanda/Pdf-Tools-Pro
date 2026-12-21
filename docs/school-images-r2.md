# School images — self-hosted on R2 (20 Dec 2026)

## Problem
All school logos, gallery photos and facilities photos were hotlinked from
`[the former public school directory]`: **6,357 image references across 492 schools**, 5,422 unique
external URLs. This made the site dependent on another company's server, could
break without notice, and gave us no control over caching/optimisation.

## Solution
`scripts/migrate-school-images.ts`:
1. Inventories `School.logoUrl`, `coverUrl`, `gallery[]`,
   `facilities.{classrooms,dormitories,sports}[]`.
2. Downloads each unique external URL once (2 retries, 25 s timeout, browser UA,
   content-type + sharp decode validation, 15 MB cap).
3. Converts to WebP (max 1600×1600, quality 82) and uploads to R2 under
   `papers/school-images/<slug>/<sha1(url)>.webp` via the existing
   `src/lib/storage.ts` S3 backend.
4. Relinks all DB fields to `S3_PUBLIC_BASE_URL` URLs.
5. Keeps a resume map at `/tmp/opencode/school-image-map.json` so re-runs skip
   completed URLs and can retry partial runs safely.

Commands:
```bash
npx tsx scripts/migrate-school-images.ts                 # inventory / dry run
npx tsx scripts/migrate-school-images.ts --limit=6       # pilot
npx tsx scripts/migrate-school-images.ts --apply         # full migration
npx tsx scripts/verify-school-images.ts                  # verify 0 external + sample loads
```

## Verification
- Pilot: 6 images uploaded, R2 URLs returned `200 image/webp`.
- Full migration and final verification are recorded in the overnight STATE
  file at `/tmp/opencode/overnight/STATE.md`.
- After migration, profile pages carry a visible **Source ↗** link back to the
  public directory entry (attribution, no invented claims).

Commit: `d6b6e7a`.

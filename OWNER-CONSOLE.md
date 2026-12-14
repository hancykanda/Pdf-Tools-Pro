# ZevPdf Schools — Owner Console & Ratings

## Roles
`UserRole`: `ADMIN | TEACHER | STUDENT | SCHOOL_OWNER`

- **School Owner** signs up from `/sign-up`, lands on `/owner`.
- Owners are redirected from `/dashboard` → `/owner`.
- Teachers/students keep their existing dashboards; `/owner` redirects them to `/dashboard`.

## Rating & reviews (public, `/schools`)
- Model `SchoolRating` (score 1–5, optional comment, optional owner reply).
- Dedup: one rating per **logged-in user** per school; one per **device cookie** (`zv_device`) for anonymous visitors.
- `School.ratingAvg` / `ratingCount` cached aggregates, updated on each write.
- API:
  - `GET  /api/schools/[slug]/rating` → `{ average, count, distribution[5], reviews[] }`
  - `POST /api/schools/[slug]/rating` `{ score, comment? }`
- UI: `StarRating` on the school detail page — live average, distribution bars, review list, review form. Ratings also show as a ★ badge on directory cards.
- Owner replies show publicly under reviews.

## Leads & views
- `POST /api/schools/[slug]/view` — once per session, increments `School.viewCount`.
- `POST /api/schools/[slug]/contact` — counts call/email/website clicks (`School.contactClicks`), fired by `TrackedContact` links.

## Owner console (`/owner`, guarded to SCHOOL_OWNER/ADMIN)
| Route | Purpose |
|-------|---------|
| `/owner` | Overview: rating, views, reviews, profile completeness, quick actions |
| `/owner/claim` | Search directory and claim a school (one per owner) |
| `/owner/school` | Edit profile: about, contacts, fees, class size, branding, academics |
| `/owner/reviews` | Rating distribution + all reviews; publish/edit public replies |
| `/owner/analytics` | Views, contact clicks, ratings, average, 30-day activity |

- Media: `POST /api/owner/upload` uploads logo/cover/gallery images (PNG/JPEG/WebP/GIF ≤5 MB) to R2/local storage.
- Edit: `PATCH /api/owner/school` (whitelisted fields; owner-scoped).
- Claim: `POST /api/owner/claim` (sets `ownerId`, `claimedAt`, `ownerVerified`).
- Reply: `POST /api/owner/reply` `{ ratingId, reply }`.

## Admin
- `/dashboard/admin/owners`: claimed schools with owner, rating, status; verify / unverify / remove claim.
- `POST /api/admin/schools/action` `{ schoolId, action: verify|unverify|unclaim }`.

## Connecting main site and /schools
- Main header nav includes **Schools**; schools header links to Past Papers, Notes, PDF Tools and auth-aware Dashboard/Owner Console.
- Shared Better Auth session across both; `/schools/for-schools` is the owner marketing/landing page (in sitemap).
- `/schools/search` is `noindex` and excluded from sitemap.
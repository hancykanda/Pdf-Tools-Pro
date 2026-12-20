# School claim feature — completion notes (20 Dec 2026)

## What the flow does now
1. Any signed-in user (teacher, parent, school staff) can open `/owner/claim`,
   find a school and submit a claim with role, work email, phone, optional note
   and an optional **HTTPS evidence URL** (school letter/registration/staff page).
2. The API rate-limits submissions (5 / 10 min per account and per real IP)
   and creates a **PENDING** claim with a 24-hour email verification token.
   A typed-in domain is never treated as proof by itself.
3. A confirmation link is sent to the work email (Resend HTTP API). Opening it:
   - confirms the email (`emailVerified`),
   - auto-approves **only** when the email domain matches the school website
     recorded at the source, the school is unclaimed, and the user owns no
     other school;
   - otherwise keeps it PENDING with a reviewer note, for admin review.
4. Admin approves/rejects at `/dashboard/admin/owners`. The admin screen shows
   the verification state and evidence link. Approval assigns ownership, marks
   it verified, invalidates other pending claims for that school, promotes the
   applicant to `SCHOOL_OWNER` (unless ADMIN), and emails the applicant.
5. Applicants see status, "Email verified", and the reviewer note on
   `/owner/claim`. Profile pages show a **Claim this profile** CTA for unclaimed
   schools.

## Required configuration
`RESEND_API_KEY` must be set in `.env` (and optionally `RESEND_FROM`, default
`ZevPdf <no-reply@zevpdf.com>`). No npm dependency was added — the helper uses
`fetch` against `https://api.resend.com/emails`.

**If mail is not configured:** no verification email is sent, claims stay
PENDING and admins can approve manually after checking the evidence. The API
returns a `warning` to the UI so this is never silent. This is the current
state on the live server — add the key to enable instant verified approval.

## Database
`prisma db push` added three nullable/indexed fields to `SchoolClaim`:
`emailVerified` (default false), `verifyToken` (unique), `verifyTokenExpires`.
The table was empty when the migration ran, so no data was affected.

## Files
- `src/lib/mail.ts` — Resend helper + claim email templates.
- `src/app/api/owner/claim/route.ts` — submit + rate limit + token email.
- `src/app/api/owner/claim/verify/route.ts` — email proof → approve or queue.
- `src/app/api/admin/claims/action/route.ts` — admin review + email + role.
- `src/components/owner/ClaimButton.tsx`, `src/app/owner/claim/page.tsx`,
  `src/app/owner/layout.tsx`, `src/app/(dashboard)/dashboard/admin/owners/page.tsx`,
  `src/app/(schools)/schools/school/[slug]/page.tsx` — UI.

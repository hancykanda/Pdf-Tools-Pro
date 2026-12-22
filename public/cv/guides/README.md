# Ajira Portal guides — screenshots (owner only)

This directory holds the screenshots for the six Ajira Portal how-to guides under
`/cv/tanzania/guides/[slug]`. **No screenshots exist yet.** Every guide JSON in
`content/cv/ajira-guides/` therefore has `"status": "draft"`, and the route renders
`notFound()` (HTTP 404) until both conditions are true:

1. `status` in `content/cv/ajira-guides/{slug}.json` is `"published"`, **and**
2. every `image` in that file's `steps[]` exists on disk under `public/`.

The page checks each image with `fs.existsSync`, so a guide can never be published
with a missing or broken screenshot.

## Required files (exact names)

Create the folder for each guide and drop the PNG in with **exactly** this name.
The file name is referenced verbatim from the JSON — a typo means the guide stays 404.

### `create-account/`
- `01-open-portal.png`
- `02-click-register.png`
- `03-personal-details.png`
- `04-id-number.png`
- `05-verify-account.png`
- `06-first-login.png`

### `upload-qualifications/`
- `01-prepare-documents.png`
- `02-scan-to-pdf.png`
- `03-check-file-size.png`
- `04-open-my-documents.png`
- `05-select-category-upload.png`
- `06-confirm-upload.png`

### `apply-vacancy/`
- `01-find-vacancy.png`
- `02-read-requirements.png`
- `03-prepare-letter-and-cv.png`
- `04-fill-application-form.png`
- `05-attach-documents.png`
- `06-submit-before-deadline.png`

### `track-application/`
- `01-login-dashboard.png`
- `02-open-my-applications.png`
- `03-read-status.png`
- `04-application-details.png`
- `05-check-email-sms.png`
- `06-next-steps.png`

### `reset-password/`
- `01-login-page.png`
- `02-forgot-password.png`
- `03-enter-registered-email.png`
- `04-reset-link-or-code.png`
- `05-set-new-password.png`
- `06-login-new-password.png`

### `common-errors/`
- `01-login-failed.png`
- `02-account-not-verified.png`
- `03-file-too-large.png`
- `04-upload-button-missing.png`
- `05-session-timed-out.png`
- `06-application-not-submitted.png`

PNG only, named as above, one file per step. Capture the real portal screen for the
step described in the JSON (`steps[].text`), cropped to the region the reader needs.

## Privacy rules — blur before you upload

Screenshots are taken from a real account, so they contain personal data. **Blur
(or crop out) all of the following in every image before committing:**

- National ID / NIDA numbers, passport numbers, voter ID numbers.
- Full names that are not yours (other applicants, officers, referees).
- Phone numbers, email addresses, physical addresses.
- Passwords, password-reset links, verification codes, session cookies.
- Account numbers, reference numbers tied to a real person, barcodes and QR codes.
- Profile photos of anyone other than the account owner — including your own if you
  prefer not to publish it.

Keep only what the reader must see: field labels, button text, menu names, error
messages, and the shape of the form. Blur with a solid block (not a blur filter that
can be reversed) and re-check the PNG at 100 % zoom before committing.

## Flipping a guide from draft to published

Do this only when **every** file in that guide's list above exists and is blurred:

1. Confirm all images are in place:
   `ls public/cv/guides/<slug>/` — all required names, no extras, no placeholders.
2. Open `content/cv/ajira-guides/<slug>.json`.
3. Change `"status": "draft"` to `"status": "published"`.
4. Save and run the type check from the repo root: `npx tsc --noEmit`.
   The page itself re-checks every image on each render: if one file is missing,
   the route still returns 404 even with `status: "published"`.
5. Verify in the browser: `https://zevpdf.com/cv/tanzania/guides/<slug>` returns
   200 with all steps and images. An unknown or still-draft slug returns 404.
6. Commit the JSON **and** the PNGs together. Do not commit `.env` or any unblurred
   screenshot.

To unpublish, set the status back to `"draft"` — the route 404s immediately.

Guides stay off the sitemap (`src/app/sitemap.ts` is owned by the orchestrator)
until they are published; add them there only after the status flip.

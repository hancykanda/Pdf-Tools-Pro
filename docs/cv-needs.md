# CV Tools Suite — Needs Assessment (Step 0)

Research method: web search via Bing HTML for real user queries in English, Kiswahili
and French (2026-12-22). Search API credits were unavailable, so results were collected
from public search result pages. Top-ranking domains and content gaps are noted below.
Priority is assigned by demand clarity + ability to fill a real gap with localized,
country-accurate, downloadable PDF content.

## Real searches observed & top results

| Search query | Top results observed | Gaps in top results |
| --- | --- | --- |
| `barua ya maombi ya kazi Ajira Tanzania` | Google Translate, generic job/advice blogs, Ajira portal instructions | No bilingual Swahili/English letter generator; no Ajira/TSC `YAH:` addressing; no ready PDF matching Ajira upload limits |
| `"barua ya maombi" kazi Tanzania` | Translation tools, sample PDFs on blogs | Samples are outdated, undated, no editable fields, often watermarked or ad-heavy |
| `CV sample for teacher Kenya` | Canva, CV.co, Indeed, Wikipedia | Generic Western resume advice; no Kenya TSC registration number, no Kenyan date format, no referees conventions; Canva pushes paid export |
| `CV teacher Kenya TSC` | Canva, CV.co, Indeed, Wikipedia | No TSC-specific teacher CV structure; no Kenya paper/photo guidance; no ATS text check |
| `lettre de motivation Rwanda emploi` | Generic French template sites, translation tools | No MIFOTRA / Rwanda addressing, no French + Kinyarwanda context, no PDF export |
| `CV format Tanzania Ajira photo` | Canva, CV.co, Indeed | No country config (Tanzania expects photo, DOB, marital status, referees on many public-sector forms); no passport-photo sizing to Ajira spec |
| `passport photo size Tanzania Kenya Rwanda` | US/France passport sites dominate | No East African country-standard passport/CV photo resizer in one place |
| `interview questions teacher Kenya Tanzania` | Generic interview blogs | No country-specific public-service / TSC / PSC questions with local context |

## Target countries & languages (launch matrix)

| Country | Code | Default language | Additional languages | Portal/format context |
| --- | --- | --- | --- | --- |
| Tanzania | `tz` | `sw` | `en` | Ajira / TSC, `YAH:` addressing, photo + DOB + marital status + referees common, A4, DD/MM/YYYY |
| Kenya | `ke` | `en` | `sw` | PSC / TSC, TSC number, A4, DD/MM/YYYY, referees common, photo optional |
| Uganda | `ug` | `en` | `sw` | PSC, A4, DD/MM/YYYY, referees common, photo optional |
| Rwanda | `rw` | `fr` | `en`, `sw` | MIFOTRA, French letters, A4, DD/MM/YYYY, photo often requested |
| Nigeria | `ng` | `en` | — | A4, DD/MM/YYYY, photo/DOB often omitted for private sector, NYSC field common |
| South Africa | `za` | `en` | — | A4, YYYY-MM-DD or DD/MM/YYYY, photo/DOB/marital status generally discouraged (EEA), referees on request |
| International | `intl` | `en` | `sw`, `fr` | Generic ATS-friendly, US Letter or A4 switch, no photo/DOB/marital status |

Extensibility: Portuguese (PT/AO/MZ) and Arabic can be added by dropping new locale
files into `content/cv/locales/` plus country configs — no component changes.

## Tool-by-tool notes, gaps to fill & priority

### 1. Application Letter Generator — **P1 (highest demand)**
- Countries/languages: TZ (sw, en), KE (en, sw), UG (en, sw), RW (fr, en), NG (en), ZA (en), intl (en, sw, fr).
- Searches: `barua ya maombi ya kazi`, `barua ya maombi ya kazi Ajira`, `CV sample for teacher Kenya`, `lettre de motivation Rwanda`, `application letter for internship Tanzania`.
- Gaps: no country addressing (`YAH:`, `Kwa:`, `À l'attention de`), no authority names (Ajira, TSC, PSC, MIFOTRA), no PDF/DOCX with real text, no Swahili/French body written natively.
- Build: job-type + country + language form, editable preview, PDF (free) / DOCX (premium), real localized body paragraphs stored in JSON keyed by `(country, language, jobType)`.

### 2. CV Templates + Builder — **P1**
- Countries/languages: all 7 × available locales (only publish pages with real localized sample content).
- Searches: `CV template Tanzania`, `CV sample for teacher Kenya`, `ATS friendly CV Rwanda`, `CV format Ajira`.
- Gaps: global builders ignore East African conventions (photo, DOB, referees, TSC/registry numbers); no 400+ word original per-template guidance; no "use this template" prefill.
- Build: Source A — adapt Reactive Resume (MIT) layouts (Azurill/Onyx/Ditto concepts) with NOTICE + credits; Source B — own ATS-friendly HTML/CSS→PDF templates with country variants. One indexable page per `(country, template)` with localized sample, tips, mistakes, and prefill link.

### 3. CV Checker (rule-based) — **P2**
- Countries/languages: all 7, checklists + wordlists per language (en/sw/fr).
- Searches: `check CV for Ajira`, `CV checker Tanzania`, `why was my CV rejected Kenya`.
- Gaps: no rule-based checker that knows country conventions (photo expected vs discouraged, DOB, referees, length, Ajira upload size).
- Build: paste text or upload PDF/DOCX text; score 0–100, failed checks, fix tips; no AI, no document storage.

### 4. Reference & Recommendation Letters — **P2**
- Countries/languages: TZ (sw, en), KE (en, sw), UG (en, sw), RW (fr, en), NG (en), ZA (en), intl (en, sw, fr).
- Searches: `barua ya uthibitisho wa kazi`, `reference letter for teacher Kenya`, `lettre de recommandation Rwanda`.
- Gaps: no localized templates for employer/teacher/character/scholarship with country-appropriate sign-off and format.
- Build: 4 letter types × localized JSON content, editable preview, PDF/DOCX.

### 5. Interview Questions & Answers — **P2**
- Countries/languages: TZ (sw, en), KE (en), UG (en), RW (fr, en), NG (en), ZA (en), intl (en, sw, fr).
- Searches: `maswali ya mahojiano kazi Tanzania`, `teacher interview questions Kenya TSC`, `questions d'entretien Rwanda`.
- Gaps: generic global question banks; no TSC/PSC/Ajira/MIFOTRA context; no FAQ schema; no admin CRUD.
- Build: 15–25 Q&A per `(country, job)` for teacher, government, bank, NGO, driver, graduate trainee; FAQPage schema; JSON-backed admin CRUD (no DB migration required).

### 6. CV-to-PDF, Passport Photo & Document Organizer — **P2**
- Countries/languages: photo sizes & portal limits per country (TZ Ajira, KE, UG, RW, NG, ZA, intl).
- Searches: `Ajira CV upload size`, `passport photo size Tanzania 200x200`, `merge CV and certificates PDF`.
- Gaps: no country-specific photo size presets; users manually juggle separate PDF tools.
- Build: reuse existing `/tools/merge`, `/tools/compress`, `/tools/jpg-to-pdf`, `/tools/organize-pdf`; add `/cv/[country]/passport-photo` (sharp resize to country standard) and `/cv/[country]/document-organizer` (upload, reorder, merge into one application PDF, size estimate vs portal limit, optional compress). Delete temp files immediately.

## Deferred / skipped (weak demand or high risk)
- Arabic and Portuguese CV pages for launch countries: no clear local demand in the target East/Southern African countries; framework supports adding locale files only.
- AI CV writing / auto-scoring: rule-based only per brief; no AI dependency.
- Storing user documents by default: explicitly out of scope; only premium saved documents after explicit user action (deferred to later phase if needed).

## Content policy
- Never publish a `(country, language)` URL without real localized content in JSON.
- No machine-duplicated pages: a page is only generated if its content file exists and passes a minimum word-count check.
- Ads (`AdSlot`) only on hub, template, guide and interview pages — never in editors or tool screens.

---

# Phase 2 — Four additional modules (needs assessment)

Research date: 2026-12-22. Search API credits unavailable; Bing HTML results plus
direct inspection of official domains (`ajira.go.tz`, `psckjobs.go.ke`,
`publicservice.go.ug`, `mifotra.gov.rw`).

## Module 1 — Formal Letter Templates (`/cv/[country]/letters/[type]`)
- **Target searches:** `barua ya kujiuzulu` (resignation), `barua ya ombi la likizo` /
  `barua ya likizo kwa mwalimu`, `barua ya utambulisho`, `barua ya malalamiko`,
  `barua ya msamaha`, `barua ya kuhamia shule`, `barua ya kuongeza muda wa kulipa ada`,
  `resignation letter sample Kenya`, `leave request letter to headmaster Tanzania`.
- **Competitor gaps:** generic Western samples, no Swahili school/employer conventions,
  no `YAH:` addressing, no PDF/DOCX, ad-heavy pages, no country-specific tips.
- **Types (10):** resignation, leave-request, introduction, complaint, reference,
  apology, school-leave, school-transfer, fee-extension, travel-permission.
- **Launch:** Swahili + English for TZ/KE/UG/RW (plus English for NG/ZA/intl, French for RW/intl).
- **Priority:** P1 — very high local search demand.

## Module 2 — Job Application Email Templates (`/cv/[country]/application-emails/[job]`)
- **Target searches:** `barua pepe ya maombi ya kazi`, `application email for teacher Kenya`,
  `email format for job application Tanzania`, `internship application email`.
- **Competitor gaps:** almost no East African localized email templates with subject lines,
  attachment lists and follow-up guidance; global advice ignores portal file limits.
- **Jobs (7):** teacher, government, bank, ngo, driver, graduate-trainee, internship.
- **Launch:** Swahili + English for TZ/KE/UG/RW; English for NG/ZA; French for RW/intl.
- **Priority:** P1 — quick wins, strong internal links to letters & organizer.

## Module 3 — Document Checklists per Portal (`/cv/[country]/checklists/[portal]`)
- **Target searches:** `Ajira Portal required documents`, `Ajira Portal CV file size`,
  `TSC Tanzania application documents`, `PSCKjobs requirements`,
  `nyaraka za kujiunga na Ajira`.
- **Official sources verified reachable:** `https://www.ajira.go.tz/` (Nuxt SPA —
  requirements live behind JS/auth), `https://www.psckjobs.go.ke/`,
  `https://www.publicservice.go.ug/`, `https://www.mifotra.gov.rw/`.
- **Strict policy:** store a source URL + `lastVerified` date on every item. If a
  requirement, file size or format cannot be read from an official page or official
  advert, omit it or mark "check the official advert" — never guess. Therefore this
  module ships with a verified national-portal entry plus explicit "check official
  advert" placeholders for unverified limits.
- **Portals:** `ajira` (TZ), `tsc` (TZ), `psckjobs` (KE), `uganda-psc` (UG),
  `mifotra` (RW). Only publish portals with real localized content.
- **Priority:** P2 — high utility, accuracy-critical.

## Module 4 — Ajira Portal How-To Guides (`/cv/tanzania/guides/[slug]`)
- **Target searches:** `jinsi ya kujiandikisha Ajira Portal`, `Ajira Portal account creation`,
  `how to upload certificates on Ajira`, `Ajira Portal reset password`.
- **Competitor gaps:** screenshot blogs copied from unverifiable sources, outdated UI,
  no Swahili step-by-step, no privacy guidance on blurring ID numbers.
- **Guides (6):** `create-account`, `upload-qualifications`, `apply-vacancy`,
  `track-application`, `reset-password`, `common-errors`.
- **Rules:** original Swahili + English content, image slots per step, `status: "draft"`
  until ALL screenshots exist in `/public/cv/guides/[slug]/`. Never publish with
  missing images. Owner will supply screenshots (personal data blurred).
- **Priority:** P2 — template + content now, publish after screenshots arrive.

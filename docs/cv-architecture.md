# CV Tools Suite — Architecture & Sub-agent Contract

All `/cv` routes live under `src/app/(public)/cv/` so they inherit `PublicLayout`
(`SiteHeader`, `SiteFooter`, `BrandingProvider`) and global `Providers` (auth).
**No `/cv` route currently exists** — verified before work began.

## URL scheme

| URL | Purpose |
| --- | --- |
| `/cv` | Hub: country/language switcher, tool cards, AdSlot, internal links |
| `/cv/about/credits` | Credits / MIT attribution (Reactive Resume) |
| `/cv/[country]/[tool]` | Tool editor or guide. Tools: `application-letter`, `reference-letter`, `cv-checker`, `cv-builder`, `cv-to-pdf`, `passport-photo`, `document-organizer`, `interview-questions` (index) |
| `/cv/[country]/templates/[slug]` | Indexable template page (400+ words original localized content, sample, tips, mistakes, "Use template") |
| `/cv/[country]/interview-questions/[job]` | Indexable Q&A page with FAQ schema |
| `/api/cv/render-pdf` | POST JSON `{ html, country, filename, premium? }` → PDF bytes via existing Puppeteer pattern (`@/app/api/tools/html-to-pdf/route.ts` launch args); adds free watermark unless `subscriptionActive` |
| `/api/cv/render-docx` | POST JSON `{ html, filename }` → minimal DOCX via `jszip` (premium only, 403 otherwise) |
| `/api/cv/checker` | POST JSON `{ text, country, locale }` → rule-based score + checks |
| `/api/cv/photo` | POST multipart `{ file, country }` → resized passport/CV photo via `sharp` |
| `/api/cv/organizer` | POST multipart `{ files, order, compress }` → merged application PDF; delete temp files in `finally` |
| `/api/cv/admin/questions` | Admin CRUD for interview question JSON files (ADMIN role only) |

Every public page sets `pageMetadata()` from `@/lib/seo` with unique title/description,
canonical, and `alternates.languages` (hreflang) for available locales, plus JSON-LD
(`BreadcrumbList`, `FAQ` or `HowTo` where applicable).

## Shared framework (Subagent 1 owns)

`src/lib/cv/`:
- `countries.ts` — `CV_COUNTRIES = ['tz','ke','ug','rw','ng','za','intl']`, `CvCountry`, `CvLocale = 'en'|'sw'|'fr'`, `COUNTRY_CONFIG` with CV conventions (photo, dob, maritalStatus, referees, lengthPages, typicalSections, extraFields), letter addressing/greeting/closing/authority, paper size, date format, portal name + maxUploadMb, photoSize (px/mm). Locale registry `LOCALE_CONFIG` lists `en`, `sw`, `fr` and documents how `pt`/`ar` are added by locale files only.
- `content.ts` — server-only JSON loader rooted at `content/cv/`; `loadCvJson<T>(relPath): T|null`, `hasCvContent(country, locale, kind, key?)`, `availableLocalesFor(country, kind, key?)`, `listTemplateSlugs(country, locale)`, `listInterviewJobs(country, locale)`. A page is rendered ONLY when its JSON file exists and passes min content checks (no thin/machine-duplicated pages).
- `detect.ts` — `detectCvContext(headers)` reads `cf-ipcountry` first, falls back to `visitorCountry()` from `@/lib/geoip`; maps ISO2 → `CvCountry`, selects default locale; manual switcher via `?country=&lang=` and `cv-pref` cookie always wins.
- `urls.ts` — `cvHubUrl()`, `cvToolUrl(country, tool, locale?)`, `cvTemplateUrl(country, slug, locale?)`, `cvInterviewUrl(country, job, locale?)`, `cvHreflangs(pathBuilder, locales)`, `cvCountryPath(country, locale)`.
- `premium.ts` — `cvIsPremium()` using `getCurrentUser()?.subscriptionActive` from `@/lib/auth`.
- `schema.ts` — JSON-LD builders (`breadcrumbSchema`, `faqSchema`, `howToSchema`).

`src/components/cv/` (shared chrome owned by Subagent 1):
- `CvSwitcher.tsx` (client) — manual country + language switcher, preserves path and query.
- `CvAdSlot.tsx` — re-exports `@/components/layout/AdSlot` (hub, template, guide, interview pages ONLY; never inside editors/tools).
- `CvBreadcrumbs.tsx` — BreadcrumbList markup.
- `CvPremiumBadge.tsx` / `CvUpgradeNote.tsx` — premium gating copy linking to `/upgrade` (ClickPesa/Snippe).

## Content store (`content/cv/`) — no database migrations

All localized content lives in JSON keyed by `(country, language)`:
```
content/cv/
  countries/{tz,ke,ug,rw,ng,za,intl}.json        # country-specific letter conventions, portal rules, keyword phrases
  locales/{en,sw,fr}.json                        # UI strings + spelling wordlists for checker
  templates/{slug}.json                          # template metadata, HTML/CSS slots, sample data by (country,locale)
  letters/{country}/{locale}/{letterType}.json   # application-letter & reference-letter paragraph banks
  questions/{country}/{locale}/{job}.json        # 15-25 Q&A + FAQ
  checklist/{country}/{locale}.json              # CV checker rules & tips
```
Never hardcode country- or language-specific prose in components.

## Premium gating
- Free: basic templates, PDF export, CV checker, passport photo, document organizer.
- Premium (`getCurrentUser()?.subscriptionActive`): extra templates, DOCX export, no watermark, saved documents.
- Reuse `@/lib/auth` (`getCurrentUser`) and `/upgrade` (existing ClickPesa/Snippe flow).
- No ads in any editor or tool screen; `CvAdSlot` only on hub, template, guide and interview pages.

## Privacy
- Never persist uploaded/generated user documents by default. Use in-memory buffers,
  write temp files only where strictly required and delete them in `finally`.

## Sub-agent ownership (disjoint — never edit another agent's files)

1. **Framework**: `src/lib/cv/**`, `src/components/cv/{CvSwitcher,CvAdSlot,CvBreadcrumbs,CvPremiumBadge,CvUpgradeNote}.tsx`, `content/cv/countries/**`, `content/cv/locales/**`, `src/app/(public)/cv/layout.tsx`, `src/app/(public)/cv/page.tsx`, `src/app/(public)/cv/about/credits/page.tsx`, `NOTICE`, `docs/cv-needs.md` (read-only), `docs/cv-architecture.md` (read-only).
2. **Templates**: `src/lib/cv-templates/**`, `src/components/cv/templates/**`, `src/app/(public)/cv/[country]/templates/[slug]/page.tsx`, `src/app/api/cv/render-pdf/route.ts`, `src/app/api/cv/render-docx/route.ts`, `content/cv/templates/**`.
3. **Letters & references**: `src/components/cv/letters/**`, `src/app/(public)/cv/[country]/application-letter/page.tsx`, `src/app/(public)/cv/[country]/reference-letter/page.tsx`, `content/cv/letters/**`.
4. **CV checker**: `src/components/cv/checker/**`, `src/lib/cv-checker/**`, `src/app/(public)/cv/[country]/cv-checker/page.tsx`, `src/app/api/cv/checker/route.ts`, `content/cv/checklist/**`.
5. **Organizer & photo**: `src/components/cv/files/**`, `src/app/(public)/cv/[country]/passport-photo/page.tsx`, `src/app/(public)/cv/[country]/document-organizer/page.tsx`, `src/app/(public)/cv/[country]/cv-to-pdf/page.tsx`, `src/app/api/cv/photo/route.ts`, `src/app/api/cv/organizer/route.ts`.
6. **Content & SEO**: `src/components/cv/content/**`, `src/app/(public)/cv/[country]/interview-questions/page.tsx`, `src/app/(public)/cv/[country]/interview-questions/[job]/page.tsx`, `src/app/api/cv/admin/questions/route.ts`, `content/cv/questions/**`, `src/app/sitemap.ts` (append-only CV entries), `src/app/(public)/cv/[country]/page.tsx` (country landing guide).

Orchestrator owns: `src/app/(public)/cv/[country]/[tool]/page.tsx` router (only if needed after agents), final integration, build/lint, review, commit.

## Done criteria
- `npm run build` and `npm run lint` pass.
- Every generated country/language page has real localized content (no thin pages).
- hreflang + sitemap entries for indexable pages.
- No ads in editors/tool screens; temp files cleaned; no destructive migrations; no git push.

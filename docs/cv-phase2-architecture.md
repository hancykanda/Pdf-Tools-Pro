# CV Suite Phase 2 — Four-module contract

Reuses the existing `/cv` framework: `@/lib/cv/*`, `@/components/cv/*`, `pageMetadata`,
`@/components/layout/AdSlot`, `/api/cv/render-pdf`, `/api/cv/render-docx`,
`@/components/cv/files/DocumentOrganizer`, and `src/app/sitemap.ts`.

## URL scheme

| Module | Route |
| --- | --- |
| Formal letters | `/cv/[country]/letters/[type]` |
| Application emails | `/cv/[country]/application-emails/[job]` |
| Portal checklists | `/cv/[country]/checklists/[portal]` |
| Ajira guides | `/cv/tanzania/guides/[slug]` (draft until all screenshots exist) |

`[country]` is one of `CvCountry` (`tz, ke, ug, rw, ng, za, intl`); locale via `?lang=`
and `cv-pref` cookie, using `detectCvContext`, `readCvPreference`, `cvHreflangMap`.
Only publish a `(country, locale)` page when real localized content exists.

## Content store (JSON, no DB migrations)

```
content/cv/formal-letters/{type}.json        # localized[country][locale] (400+ original words)
content/cv/application-emails/{job}.json     # localized[country][locale]
content/cv/portal-checklists/{portal}.json   # localized['tz'|'ke'|'ug'|'rw'][locale] + items[] with source & lastVerified
content/cv/ajira-guides/{slug}.json          # localized[sw|en] + steps[] with image paths under /public/cv/guides/{slug}/
```

Every JSON uses `localized[country][locale]` so `loadCvJson` / `hasCvContent` conventions
already established in `src/lib/cv/content.ts` hold. `hasCvContent(country, locale, kind, key)`
supports kinds `'letters'|'questions'|'checklist'|'templates'` — **do not modify
`src/lib/cv/content.ts`**; new modules call `loadCvJson` directly and check content
completeness in their own server helpers (`src/lib/cv-phase2/**`).

## Shared rules
- No ads in editors/forms (`LetterGenerator`, email composer, interactive checklist,
  guide reading steps if they function as a tool). `CvAdSlot` only on content pages:
  formal-letter guide page, application-email guide page, checklist guide page,
  guide landing (once published).
- Every source URL and `lastVerified` date in portal checklists must come from an
  official domain (`*.go.tz`, `*.go.ke`, `*.go.ug`, `*.gov.rw`). Unverifiable limits
  → omit or mark "check the official advert".
- Guides: `status: "draft"` until every step's `image` exists in
  `public/cv/guides/{slug}/`; `generateStaticParams`/page renders `notFound()` while
  draft (or an owner-only preview if explicitly requested). No published draft or
  missing-image page. Never copy text or images from other sites.
- Add indexable routes to `src/app/sitemap.ts` with `alternates.languages` (hreflang).
- Internal links among `/cv`, letters, emails, checklists, guides,
  `/cv/[country]/document-organizer`, `/cv/[country]/application-letter`,
  `/cv/[country]/reference-letter`, `/cv/[country]/cv-checker`, and `/jobs`.
- Schema.org: FAQPage, HowTo (guides/checklists), BreadcrumbList.

## Sub-agent ownership (disjoint)

1. **Formal letters**: `content/cv/formal-letters/**`, `src/lib/cv-formal/**`,
   `src/components/cv/formal/**`, `src/app/(public)/cv/[country]/letters/[type]/page.tsx`.
2. **Application emails**: `content/cv/application-emails/**`, `src/lib/cv-emails/**`,
   `src/components/cv/emails/**`, `src/app/(public)/cv/[country]/application-emails/[job]/page.tsx`.
3. **Portal checklists**: `content/cv/portal-checklists/**`, `src/lib/cv-checklists/**`,
   `src/components/cv/checklists/**`, `src/app/(public)/cv/[country]/checklists/[portal]/page.tsx`.
4. **Ajira guides**: `content/cv/ajira-guides/**`, `public/cv/guides/**` (placeholder
   dir + README for owner screenshots), `src/lib/cv-guides/**`,
   `src/components/cv/guides/**`, `src/app/(public)/cv/tanzania/guides/[slug]/page.tsx`,
   `src/app/sitemap.ts` (APPEND-ONLY for all four modules — orchestrator may assign to one agent).

Orchestrator: final integration, canonical build/lint, live QA, commit (no push).

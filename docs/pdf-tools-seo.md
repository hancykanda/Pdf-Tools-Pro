# PDF tools — competitor research and SEO plan

Research date: 2026-12-19. Sources: live pages for `ilovepdf.com/pdf_to_word`,
`smallpdf.com/pdf-to-word`, `tools.pdf24.org/en/pdf-to-word`,
`freepdfconvert.com/pdf-to-word`, `sejda.com/pdf-to-word`.

## What the leaders do (measured)

| Site | Title (example "pdf to word") | Words | H2s | FAQ | How-to | Schema |
|---|---|---|---|---|---|---|
| ilovepdf | `PDF to WORD \| Convert PDF to Word online for free` | ~445 | 1 | yes | no | none detected |
| smallpdf | `PDF to Word Converter: Convert PDF to DOCX for Free` | ~1,128 | 7 | yes | yes | HowTo, FAQPage, Breadcrumb, Offer, AggregateRating |
| pdf24 | `PDF to Word converter - 100% free & online - PDF24` | ~918 | 8 | yes | no | WebApplication, Offer, AggregateRating |
| freepdfconvert | `PDF to Word Converter - Convert PDF to DOCX Online Free` | ~1,081 | 6 | yes | yes | FAQPage, Organization |
| sejda | `Convert PDF to Word DOC online` | ~1,820 | 4 | no | yes | none |

Common winning pattern:
1. **Exact-match title** — `PDF to Word Converter` + `Free`/`Online` (+ format like DOCX).
2. **H1 with the keyword** — e.g. "Free PDF to Word Converter".
3. **800–1,800 words** of useful content: intro, how-to steps, use cases, features,
   privacy/security, FAQ, related tools.
4. **Structured data** — `HowTo` + `FAQPage` + `WebApplication` + `BreadcrumbList`.
5. **Trust signals** — free, no sign-up, no watermark, secure, works on phone.
6. **Strong internal linking** between conversion pairs (`pdf-to-word` ↔ `word-to-pdf`)
   and hub pages.

## What ZevPdf had before
- Titles like `PDF to Word PDF Online Free` (unnatural, repeated "PDF").
- Templated descriptions shared across tools.
- Tool pages rendered the thin `toolContent` map (~3 generic steps / 3 FAQs) and did
  not use the richer `toolsContent` map, and had no `WebApplication`/breadcrumb schema.
- No PDF-tool keywords in the SEO bot's seed list; guide links only covered 3 tools.

## What was changed
### Tool pages
- Rewrote **titles + descriptions** for all 33 tool pages, keyword-first and unique
  (e.g. `PDF to Word Converter — Free Online`).
- `ToolHowTo` now renders the rich `toolsContent` (intro, detailed steps, FAQs,
  supplies/time) plus **Related PDF tools** links and a trust block.
- Structured data on every tool page: `HowTo`, `FAQPage`, `WebApplication`,
  `BreadcrumbList` (Home → Tools → tool).
- 33 tools covered; related links connect conversion pairs and top tools.

### SEO bot
- Added `TOOL_SEEDS` (37 PDF-tool head terms) with tool-specific modifiers
  (`free`, `online`, `converter`, `without email`, `on phone`, `to 100kb`) to
  `scripts/seo/lib.ts`; harvest now tracks all tool seeds even with no autocomplete.
- Broadened the transactional fit regex in `score.ts` so tool queries score high.
- `generate.ts`: internal-link list now includes all 30 tool pages, and the prompt
  adds a tool hint mapping the query to the right `/tools/<slug>` page (so each
  `/learn` tool guide features and links the matching tool).
- First run: **3,487 keywords tracked, 2,024 tool-related, 1,957 transactional
  TARGETED** — the bot now continuously publishes tool guides via DeepSeek, twice
  daily (04:15 and 16:15 server time).

## Next steps (content + authority)
1. Publish `/learn` guides for long-tail tool queries (how to compress to 100kb,
   convert on Android/iPhone, PDF to Word without email, etc.) — bot does this
   automatically now; check weekly that each guide links its tool page.
2. Add comparison/supporting pages ("Best free PDF to Word converters", "PDF vs DOCX").
3. Earn links: badge/embed, school pages, education blogs, tool directories.
4. Monitor GSC for tool queries entering positions 8–20 and expand those pages.
5. Keep tool pages fast and mobile-friendly — Core Web Vitals matter for these
   competitive queries.

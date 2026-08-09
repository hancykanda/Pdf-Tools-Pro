# Exam Editor — Fix Roadmap

> Goal: make Exam Editor header detection **content-driven** (not a fixed ~50% of
> the page), so the white-out/redraw covers exactly the real header and excludes
> the numbered instructions / atomic-masses / constants blocks.
>
> Status legend: `[ ]` not started · `[~]` in progress · `[x]` done.
> Priorities run **critical → high → verify**. Items 1–4 are the actual bug;
> 5–6 are required spec changes that ride along; 7–9 are the gate before "done".

---

## Critical — boundary detection (the core bug)

- [ ] **1. Replace `detectSafeZone` with sharp image-based boundary detection**
  `src/lib/examOcr.ts:74-120` currently uses tesseract TSV line boxes + a hard
  `Math.min(maxBottom + margin, height * 0.5)` clamp (`examOcr.ts:112`) and a
  `box.top < height * 0.5` filter (`examOcr.ts:99`). Replace with pure image
  processing (no OCR, no fixed %):
  1. Convert page-1 raster to grayscale via `sharp`.
  2. Scan row-by-row within the **top 40%** of page height.
  3. Signal (a): horizontal rule/line — a row where a high % of pixels across the
     width are dark (red rule under some exams, black rule under the date line).
  4. Signal (b): whitespace gap — the largest vertical run of mostly-white rows
     between two text blocks (e.g. Mustlead Chemistry: header ends with blank
     space before "1. This paper consists of…").
  5. Prefer (a); fall back to (b); only if neither, use a fixed **25–35%** last
     resort. Output the detected boundary `y` (px) + `%` of page height for logs.

- [ ] **2. Raise `MAX_EXPAND_FRACTION` so a tall header isn't re-clamped**
  `src/lib/examLayout.ts:17` (`0.6`) and its use at `:182` cap white-out growth
  at 60% of page height. Once detection correctly returns >50% for tall headers,
  this re-truncates them. Raise to **~0.85**.

- [ ] **3. Wire the new boundary into the extraction flow**
  `src/lib/examExtract.ts:76-94` already crops OCR to `headerRegion(width,
  zone.safeZonePx)` (`examOcr.ts:123`) — keep that. Just feed the new detector's
  `boundaryY`/`safeZoneFraction` through; the OCR region then automatically
  excludes body text once (1) lands.

- [ ] **4. Invalidate stale 50%-cached boundaries**
  Cache key is `exam-header:${sha256(page-1 png)}` (`src/lib/examCache.ts:25,31`).
  After (1), old cached 50% fractions would be returned for the same exam.
  Version the key (e.g. `exam-header:v2:${hash}`) so the new detection re-runs.

## High — model + field schema (required by spec)

- [ ] **5. Switch primary Groq model off the deprecated id**
  `GROQ_MODEL = 'llama-3.1-8b-instant'` at `src/lib/groq.ts:13` is still the
  primary (used by `examLlm.ts:55` + `test-ai`). Change to **`openai/gpt-oss-20b`**.
  Keep Gemini fallback `GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite'`
  (`examLlm.ts:17`).

- [ ] **6. Drop `instructions` from extraction + types**
  New spec extracts only: school_name, exam_title, subject, class_or_form, date,
  time_duration. Remove `instructions` from:
  - `extractHeaderFields` prompt + `coerceFields` (`src/lib/examLlm.ts:82-100,102-114`)
  - `HeaderFields` type (`src/lib/examLlm.ts`)
  - `HeaderFieldValues` (`src/lib/examLayouts.shared.ts:85-93`)
  - `buildEntryTexts` / `buildEntries` (`src/lib/examLayouts.shared.ts:147-157`,
    `src/lib/examLayout.ts:42-50`)
  - client `FIELD_DEFS` / `EMPTY_FIELDS` (`src/components/tools/exam-editor/ExamEditorClient.tsx:43-61`)
  - ensure regenerate route still passes the 6 fields through (`regenerate/route.ts:50-54`).

## Verify — gate before marking done

- [ ] **7. Test NECTA Geography sample**
  Boundary must land right after **"Monday, 30th October 2017 p.m."** + its rule
  line, **excluding "Instructions"**. Record detected `y` (px) and `%` of page
  height.

- [ ] **8. Test Mustlead Secondary Schools Chemistry test**
  Boundary must land right after **"8th Aug 2026"** (the date line), **excluding**
  the numbered instructions (1–7) and the atomic masses / constants block below
  them. Record detected `y` (px) and `%` of page height.

- [ ] **9. Build & lint**
  `npx tsc --noEmit`, `npx eslint .` (or scoped), `npm run build` all pass;
  dev server serves `/exam-editor` and the AI Providers admin tab.

---

## Notes (verified working in audit — no change needed)
- Edit form displays/edits/passes all fields (`ExamEditorClient.tsx:53-61,124,158-166`).
- 5 layout presets implemented; `logoPosition` is honored; recommendation logic real (`examLayouts.shared.ts`).
- Logo upload → embed at correct position (`examLayout.ts:128-142,200-207`); guard returns 400 if `requiresLogo && !logo`.
- White-out + redraw is **page-1 only**; other pages untouched (`examLayout.ts:188-197`, `regenerate/route.ts:57-58`).
- `HeaderExtraction` model written (`regenerate/route.ts:98-110`); cache-by-hash prevents repeat API calls (`examCache.ts`).
- Gating enforced: routes 401/403, page shows locked state, middleware matcher has `/exam-editor/:path*` (`src/proxy.ts`).

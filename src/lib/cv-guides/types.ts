/**
 * Ajira Portal guide content types.
 *
 * Pure types + constants, safe to import from server and client code.
 * The file format lives in `content/cv/ajira-guides/{slug}.json`:
 *
 * ```json
 * {
 *   "slug": "create-account",
 *   "status": "draft",
 *   "steps": [{ "title": "...", "text": "...", "image": "/cv/guides/create-account/01-....png" }],
 *   "localized": { "sw": { ... }, "en": { ... } }
 * }
 * ```
 *
 * `steps[].title/text` are the default (Swahili) step copy and carry the image
 * path. `localized.en.steps` overrides the copy for English; when it is absent
 * the file-level `steps` are used as-is. `localized.sw` intentionally has no
 * `steps` key so the Swahili text exists only once.
 *
 * `status` MUST be `"draft"` until every `steps[].image` file exists under
 * `public/`. See `public/cv/guides/README.md`.
 */

export const AJIRA_GUIDE_SLUGS = [
  'create-account',
  'upload-qualifications',
  'apply-vacancy',
  'track-application',
  'reset-password',
  'common-errors',
] as const;

export type AjiraGuideSlug = (typeof AJIRA_GUIDE_SLUGS)[number];

/** Only these two languages ship with the guides (Tanzania: sw default, en optional). */
export const AJIRA_GUIDE_LOCALES = ['sw', 'en'] as const;
export type AjiraGuideLocale = (typeof AJIRA_GUIDE_LOCALES)[number];

export type AjiraGuideStatus = 'draft' | 'published';

export interface AjiraGuideStep {
  /** Default (Swahili) step title. */
  title: string;
  /** Default (Swahili) step body. */
  text: string;
  /** Public path, e.g. `/cv/guides/create-account/01-open-portal.png`. */
  image: string;
}

/** Locale-neutral step copy (no image path). */
export interface AjiraGuideStepText {
  title: string;
  text: string;
}

export interface AjiraGuideFaq {
  q: string;
  a: string;
}

export interface AjiraGuideLocalized {
  title: string;
  description: string;
  intro: string;
  /** Overrides for the file-level `steps`. English supplies this; Swahili uses the file-level copy. */
  steps?: AjiraGuideStepText[];
  tips: string[];
  faqs: AjiraGuideFaq[];
}

export interface AjiraGuideFile {
  slug: AjiraGuideSlug;
  status: AjiraGuideStatus;
  steps: AjiraGuideStep[];
  localized: {
    sw: AjiraGuideLocalized;
    en: AjiraGuideLocalized;
  };
}

export function isAjiraGuideSlug(value: unknown): value is AjiraGuideSlug {
  return typeof value === 'string' && (AJIRA_GUIDE_SLUGS as readonly string[]).includes(value);
}

export function isAjiraGuideLocale(value: unknown): value is AjiraGuideLocale {
  return typeof value === 'string' && (AJIRA_GUIDE_LOCALES as readonly string[]).includes(value);
}

/** Normalises any requested language to one the guides actually ship with. */
export function pickAjiraGuideLocale(requested?: string | null): AjiraGuideLocale {
  return isAjiraGuideLocale(requested) ? requested : 'sw';
}

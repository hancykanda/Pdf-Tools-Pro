/**
 * Content schema for /cv/[country]/letters/[type] (CV Phase 2, Module 1).
 *
 * Every string a visitor reads in the guide lives in
 * `content/cv/formal-letters/{type}.json` under `localized[country][locale]`.
 * Components and the letter editor only ever render what the JSON provides.
 */
import { COUNTRY_CONFIG, CV_COUNTRIES, CV_LOCALES, type CvCountry, type CvLocale } from '@/lib/cv/countries';

/** The ten formal letter types, in the order they are listed on the index page. */
export const FORMAL_LETTER_TYPES = [
  'resignation',
  'leave-request',
  'introduction',
  'complaint',
  'reference',
  'apology',
  'school-leave',
  'school-transfer',
  'fee-extension',
  'travel-permission',
] as const;

export type FormalLetterType = (typeof FORMAL_LETTER_TYPES)[number];

export function isFormalLetterType(value: unknown): value is FormalLetterType {
  return typeof value === 'string' && (FORMAL_LETTER_TYPES as readonly string[]).includes(value);
}

export interface FormalFaqItem {
  q: string;
  a: string;
}

export interface FormalHowToStep {
  name: string;
  text: string;
}

export interface FormalHowTo {
  name: string;
  description: string;
  steps: FormalHowToStep[];
}

/** One localized guide + letter template for a (country, locale, type) triple. */
export interface FormalLetterEntry {
  /** Page <h1>. Country-specific, keyword-rich. */
  title: string;
  /** One lede paragraph shown under the title (≈40–70 words). */
  description: string;
  /** Metadata title (brand suffix is added by `pageMetadata`). */
  metaTitle: string;
  /** Metadata description (≈150–160 chars). */
  metaDescription: string;
  /** 4–5 question/answer pairs, mirrored into FAQPage JSON-LD. */
  faq: FormalFaqItem[];
  /** Step-by-step "write this letter" block (rendered as an ordered list). */
  howTo: FormalHowTo;
  /** The guide prose: 5–8 paragraphs of original advice. */
  body: string[];
  /**
   * Full letter body as plain text with `{{tokens}}`: subject line, greeting,
   * paragraphs, closing and signature block (paragraphs separated by blank lines).
   */
  sampleLetter: string;
  /** 5–7 concrete do/don't tips for this letter type in this country. */
  tips: string[];
}

export interface FormalLetterFile {
  localized: Partial<Record<CvCountry, Partial<Record<CvLocale, FormalLetterEntry>>>>;
}

/**
 * Minimum original words in the *guide* (description + body + faq + howTo +
 * tips) before a (country, locale) page may be published. The sample letter is
 * not counted. Deliberately stricter than `CV_MIN_WORDS` so no thin page ships.
 */
export const FORMAL_MIN_GUIDE_WORDS = 400;

/** Structural completeness check — a page is only generated for a passing entry. */
export function isCompleteEntry(value: unknown): value is FormalLetterEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<FormalLetterEntry>;
  return (
    typeof e.title === 'string' &&
    e.title.trim().length > 0 &&
    typeof e.description === 'string' &&
    e.description.trim().length > 0 &&
    typeof e.metaTitle === 'string' &&
    e.metaTitle.trim().length > 0 &&
    typeof e.metaDescription === 'string' &&
    e.metaDescription.trim().length > 40 &&
    typeof e.sampleLetter === 'string' &&
    e.sampleLetter.trim().length > 150 &&
    Array.isArray(e.body) &&
    e.body.length >= 4 &&
    e.body.every((p) => typeof p === 'string' && p.trim().length > 0) &&
    Array.isArray(e.tips) &&
    e.tips.length >= 5 &&
    Array.isArray(e.faq) &&
    e.faq.length >= 4 &&
    e.faq.every((f) => typeof f?.q === 'string' && typeof f?.a === 'string' && f.q.trim() && f.a.trim()) &&
    typeof e.howTo === 'object' &&
    e.howTo !== null &&
    typeof e.howTo.name === 'string' &&
    typeof e.howTo.description === 'string' &&
    Array.isArray(e.howTo.steps) &&
    e.howTo.steps.length >= 4 &&
    e.howTo.steps.every((s) => typeof s?.name === 'string' && typeof s?.text === 'string' && s.name.trim() && s.text.trim())
  );
}

/** JSON path (relative to `content/cv/`) for one formal-letter content file. */
export function formalLetterPath(type: FormalLetterType): string {
  return `formal-letters/${type}.json`;
}

/** Locales configured for a country, in the country's own order. */
export function configuredLocales(country: CvCountry): CvLocale[] {
  return [...(COUNTRY_CONFIG[country]?.locales ?? [])];
}

/** Country codes in canonical order (for static params). */
export const FORMAL_COUNTRIES: readonly CvCountry[] = CV_COUNTRIES;

export const ALL_LOCALES: readonly CvLocale[] = CV_LOCALES;

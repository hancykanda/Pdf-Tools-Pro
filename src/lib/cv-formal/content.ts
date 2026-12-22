/**
 * Server-only loaders for formal letter content (`content/cv/formal-letters/`).
 *
 * A (country, locale, type) page is published only when its JSON entry exists,
 * passes the structural check AND carries at least `FORMAL_MIN_GUIDE_WORDS`
 * original guide words. Everything else returns null and the page calls
 * `notFound()` — never a thin or machine-duplicated page.
 *
 * Do not import this file from client components: it reads the filesystem.
 */
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { countWords, loadCvJson } from '@/lib/cv/content';
import {
  FORMAL_LETTER_TYPES,
  FORMAL_MIN_GUIDE_WORDS,
  formalLetterPath,
  isCompleteEntry,
  isFormalLetterType,
  type FormalLetterEntry,
  type FormalLetterType,
} from './types';

export interface FormalLetterFile {
  localized: Partial<Record<CvCountry, Partial<Record<CvLocale, FormalLetterEntry>>>>;
}

/** Original guide words: description + body + faq + howTo + tips (sample letter excluded). */
export function guideWordCount(entry: FormalLetterEntry): number {
  const faqText = entry.faq.map((f) => `${f.q} ${f.a}`).join(' ');
  const howToText = [entry.howTo.name, entry.howTo.description, ...entry.howTo.steps.map((s) => `${s.name} ${s.text}`)].join(' ');
  return (
    countWords(entry.description) +
    countWords(entry.body.join(' ')) +
    countWords(faqText) +
    countWords(howToText) +
    countWords(entry.tips.join(' '))
  );
}

/** Total words of a localized entry, including the sample letter (reporting only). */
export function entryWordCount(entry: FormalLetterEntry): number {
  return guideWordCount(entry) + countWords(entry.sampleLetter);
}

/**
 * File-level cache: the JSON files are static build inputs, so one read per
 * type is enough for a whole request cycle. Safe because content files are
 * only changed by deploys.
 */
const fileCache = new Map<string, FormalLetterFile | null>();

async function loadFormalFile(type: FormalLetterType): Promise<FormalLetterFile | null> {
  const cached = fileCache.get(type);
  if (cached !== undefined) return cached;
  const data = await loadCvJson<FormalLetterFile>(formalLetterPath(type));
  fileCache.set(type, data);
  return data;
}

/** A publishable entry for (country, locale, type), or null. */
export async function formalEntry(
  country: CvCountry,
  locale: CvLocale,
  type: FormalLetterType,
): Promise<FormalLetterEntry | null> {
  if (!isFormalLetterType(type)) return null;
  const file = await loadFormalFile(type);
  const entry = file?.localized?.[country]?.[locale];
  if (!isCompleteEntry(entry)) return null;
  if (guideWordCount(entry) < FORMAL_MIN_GUIDE_WORDS) return null;
  return entry;
}

/** Locales of this country with a publishable entry for the type (config order). */
export async function formalLocalesFor(country: CvCountry, type: FormalLetterType): Promise<CvLocale[]> {
  const configured = COUNTRY_CONFIG[country]?.locales ?? [];
  const checks = await Promise.all(configured.map((locale) => formalEntry(country, locale, type)));
  return configured.filter((_, i) => checks[i] !== null);
}

/** Pick the requested locale, else the country default, else the first available. */
export function pickFormalLocale(
  available: CvLocale[],
  requested: CvLocale,
  defaultLocale: CvLocale,
): CvLocale | null {
  if (!available.length) return null;
  if (available.includes(requested)) return requested;
  if (available.includes(defaultLocale)) return defaultLocale;
  return available[0];
}

export interface ResolvedFormalLetter {
  entry: FormalLetterEntry;
  locale: CvLocale;
  available: CvLocale[];
}

/** Resolve a letter page: entry + chosen locale, or null when unpublished. */
export async function resolveFormalLetter(
  country: CvCountry,
  requested: CvLocale,
  type: FormalLetterType,
): Promise<ResolvedFormalLetter | null> {
  if (!COUNTRY_CONFIG[country] || !isFormalLetterType(type)) return null;
  const available = await formalLocalesFor(country, type);
  const locale = pickFormalLocale(available, requested, COUNTRY_CONFIG[country].defaultLocale);
  if (!locale) return null;
  const entry = await formalEntry(country, locale, type);
  if (!entry) return null;
  return { entry, locale, available };
}

export interface FormalTypeSummary {
  type: FormalLetterType;
  title: string;
  description: string;
}

/** Letter types with content for (country, locale), in canonical order. */
export async function formalTypesFor(country: CvCountry, locale: CvLocale): Promise<FormalTypeSummary[]> {
  const out: FormalTypeSummary[] = [];
  for (const type of FORMAL_LETTER_TYPES) {
    const entry = await formalEntry(country, locale, type);
    if (entry) out.push({ type, title: entry.title, description: entry.description });
  }
  return out;
}

/** Letter types with content in *any* locale of the country (for static params + index fallback). */
export async function formalTypesAnyLocale(country: CvCountry): Promise<FormalLetterType[]> {
  const out: FormalLetterType[] = [];
  for (const type of FORMAL_LETTER_TYPES) {
    const locales = await formalLocalesFor(country, type);
    if (locales.length) out.push(type);
  }
  return out;
}

/** Unique (country, type) pairs with publishable content — for generateStaticParams. */
export async function listFormalCombos(): Promise<{ country: CvCountry; type: FormalLetterType }[]> {
  const combos: { country: CvCountry; type: FormalLetterType }[] = [];
  for (const country of Object.keys(COUNTRY_CONFIG) as CvCountry[]) {
    for (const type of await formalTypesAnyLocale(country)) {
      combos.push({ country, type });
    }
  }
  return combos;
}

/** Every (country, locale, type) triple that publishes, for reporting and QA. */
export async function listPublishedFormalCombos(): Promise<
  { country: CvCountry; locale: CvLocale; type: FormalLetterType; guideWords: number; totalWords: number }[]
> {
  const rows: { country: CvCountry; locale: CvLocale; type: FormalLetterType; guideWords: number; totalWords: number }[] = [];
  for (const country of Object.keys(COUNTRY_CONFIG) as CvCountry[]) {
    for (const locale of COUNTRY_CONFIG[country].locales) {
      for (const type of FORMAL_LETTER_TYPES) {
        const entry = await formalEntry(country, locale, type);
        if (entry) {
          rows.push({
            country,
            locale,
            type,
            guideWords: guideWordCount(entry),
            totalWords: entryWordCount(entry),
          });
        }
      }
    }
  }
  return rows;
}

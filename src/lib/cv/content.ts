/**
 * Server-only JSON content loader for `content/cv/`.
 *
 * Do not import this file from client components. It reads the filesystem.
 *
 * A page is generated only when its JSON exists AND has at least
 * CV_MIN_WORDS words of text. Templates keep their localized body under
 * `localized[country][locale]`, so `hasCvContent(country, locale, 'templates', slug)`
 * checks that entry instead of the whole file.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { CV_COUNTRIES, CV_LOCALES, isCvCountry, type CvCountry, type CvLocale } from './countries';
import type { CvLocaleFile } from './locales';

const CONTENT_ROOT = path.resolve(process.cwd(), 'content', 'cv');
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

export const CV_MIN_WORDS = 120;

export type CvContentKind = 'letters' | 'questions' | 'checklist' | 'templates';

export interface CountryContentFile {
  code: CvCountry;
  name: string;
  letterNotes: string[];
  cvNotes: string[];
  portal: { name: string; urlHint: string; uploadNote: string };
  authorities: string[];
  /** Local search phrases (used for keyword and FAQ planning). */
  phrases: Partial<Record<CvLocale, string[]>>;
}

/** Loads a JSON file under `content/cv/`. Returns null when missing, invalid, or outside the root. */
export async function loadCvJson<T>(relPath: string): Promise<T | null> {
  if (!relPath || path.isAbsolute(relPath) || !relPath.endsWith('.json')) return null;
  const abs = path.resolve(CONTENT_ROOT, relPath);
  if (!abs.startsWith(CONTENT_ROOT + path.sep)) return null;

  let raw: string;
  try {
    raw = await fs.readFile(abs, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error(`[cv] failed to read content ${relPath}`, err);
    }
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    console.error(`[cv] invalid JSON in content ${relPath}`);
    return null;
  }
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Concatenates every string leaf in a JSON value. */
export function collectText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(collectText).join(' ');
  if (value && typeof value === 'object') return Object.values(value).map(collectText).join(' ');
  return '';
}

export function hasEnoughWords(text: string, minWords: number = CV_MIN_WORDS): boolean {
  return countWords(text) >= minWords;
}

/** Throws when `text` is thinner than `minWords`. Use it to guard generated page copy. */
export function assertNotThin(text: string, minWords: number = CV_MIN_WORDS): void {
  const count = countWords(text);
  if (count < minWords) {
    throw new Error(`Thin CV content: ${count} words (minimum ${minWords})`);
  }
}

function contentFile(
  country: CvCountry,
  locale: CvLocale,
  kind: CvContentKind,
  key?: string,
): string | null {
  switch (kind) {
    case 'letters':
    case 'questions':
      return key && SLUG_RE.test(key) ? `${kind}/${country}/${locale}/${key}.json` : null;
    case 'checklist':
      return `checklist/${country}/${locale}.json`;
    case 'templates':
      return key && SLUG_RE.test(key) ? `templates/${key}.json` : null;
  }
}

/** True when the content exists for (country, locale) and passes the word-count check. */
export async function hasCvContent(
  country: CvCountry,
  locale: CvLocale,
  kind: CvContentKind,
  key?: string,
): Promise<boolean> {
  if (!isCvCountry(country) || !CV_LOCALES.includes(locale)) return false;
  const rel = contentFile(country, locale, kind, key);
  if (!rel) return false;
  const json = await loadCvJson<unknown>(rel);
  if (json == null) return false;

  const scope =
    kind === 'templates'
      ? (json as { localized?: Record<string, Record<string, unknown>> }).localized?.[country]?.[locale]
      : json;
  if (scope == null) return false;
  return hasEnoughWords(collectText(scope));
}

/** Locales (in CV_LOCALES order) that have publishable content for this country and kind. */
export async function availableLocalesFor(
  country: CvCountry,
  kind: CvContentKind,
  key?: string,
): Promise<CvLocale[]> {
  const checks = await Promise.all(CV_LOCALES.map((locale) => hasCvContent(country, locale, kind, key)));
  return CV_LOCALES.filter((_, i) => checks[i]);
}

async function listJsonNames(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(path.join(CONTENT_ROOT, dir), { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith('.json'))
      .map((e) => e.name.slice(0, -'.json'.length))
      .filter((name) => SLUG_RE.test(name));
  } catch {
    return [];
  }
}

/** Template slugs with publishable content for (country, locale). */
export async function listTemplateSlugs(country: CvCountry, locale: CvLocale): Promise<string[]> {
  const slugs = await listJsonNames('templates');
  const checks = await Promise.all(slugs.map((slug) => hasCvContent(country, locale, 'templates', slug)));
  return slugs.filter((_, i) => checks[i]).sort();
}

/** Interview job slugs with publishable Q&A for (country, locale). */
export async function listInterviewJobs(country: CvCountry, locale: CvLocale): Promise<string[]> {
  const jobs = await listJsonNames(path.join('questions', country, locale));
  const checks = await Promise.all(jobs.map((job) => hasCvContent(country, locale, 'questions', job)));
  return jobs.filter((_, i) => checks[i]).sort();
}

export async function countryContent(country: CvCountry): Promise<CountryContentFile | null> {
  if (!CV_COUNTRIES.includes(country)) return null;
  return loadCvJson<CountryContentFile>(`countries/${country}.json`);
}

export async function localeContent(locale: CvLocale): Promise<CvLocaleFile | null> {
  if (!CV_LOCALES.includes(locale)) return null;
  return loadCvJson<CvLocaleFile>(`locales/${locale}.json`);
}

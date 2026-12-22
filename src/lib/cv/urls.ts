/**
 * CV URL builders and preference parsing. Pure, client-safe.
 *
 * Locale is carried as `?lang=` on every CV URL (the path has no language
 * segment). Country is a path segment: /cv/[country]/[tool].
 */
import {
  CV_LOCALES,
  isCvCountry,
  isCvLocale,
  type CvCountry,
  type CvLocale,
} from './countries';

export const CV_TOOLS = [
  'application-letter',
  'reference-letter',
  'cv-checker',
  'cv-builder',
  'cv-to-pdf',
  'passport-photo',
  'document-organizer',
  'interview-questions',
] as const;
export type CvTool = (typeof CV_TOOLS)[number];

export function isCvTool(value: unknown): value is CvTool {
  return typeof value === 'string' && (CV_TOOLS as readonly string[]).includes(value);
}

export const CV_PREF_COOKIE = 'cv-pref';
export const CV_PREF_MAX_AGE = 60 * 60 * 24 * 365;

/** Manual choice made with the switcher or ?country= / ?lang= query params. */
export interface CvPreference {
  country?: CvCountry;
  locale?: CvLocale;
}

type SearchParamsLike =
  | Record<string, string | string[] | undefined>
  | URLSearchParams
  | null
  | undefined;

function firstValue(source: SearchParamsLike, key: string): string | undefined {
  if (!source) return undefined;
  if (source instanceof URLSearchParams) return source.get(key) ?? undefined;
  const value = source[key];
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Parses the `cv-pref` cookie. Format: `c=tz|l=sw` (either part optional).
 * Invalid values are dropped rather than trusted.
 */
export function parseCvPref(value?: string | null): CvPreference {
  const pref: CvPreference = {};
  if (!value) return pref;
  for (const part of value.split('|')) {
    const [key, raw] = part.split('=');
    if (key === 'c' && isCvCountry(raw)) pref.country = raw;
    if (key === 'l' && isCvLocale(raw)) pref.locale = raw;
  }
  return pref;
}

export function encodeCvPref(pref: CvPreference): string {
  const parts: string[] = [];
  if (pref.country) parts.push(`c=${pref.country}`);
  if (pref.locale) parts.push(`l=${pref.locale}`);
  return parts.join('|');
}

/**
 * Reads the manual preference. Query params (`?country=`, `?lang=`) win over
 * the cookie, field by field. Invalid values are ignored.
 */
export function readCvPreference(searchParams: SearchParamsLike, cookieValue?: string | null): CvPreference {
  const fromCookie = parseCvPref(cookieValue);
  const queryCountry = firstValue(searchParams, 'country');
  const queryLang = firstValue(searchParams, 'lang');
  const country = isCvCountry(queryCountry) ? queryCountry : fromCookie.country;
  const locale = isCvLocale(queryLang) ? queryLang : fromCookie.locale;
  return { ...(country ? { country } : {}), ...(locale ? { locale } : {}) };
}

function withLang(path: string, locale?: CvLocale): string {
  return locale ? `${path}?lang=${locale}` : path;
}

export const CV_BASE = '/cv';

export function cvHubUrl(locale?: CvLocale): string {
  return withLang(CV_BASE, locale);
}

export function cvCountryUrl(country: CvCountry, locale?: CvLocale): string {
  return withLang(`${CV_BASE}/${country}`, locale);
}

/** Path form of the country landing page, without a query string. */
export function cvCountryPath(country: CvCountry): string {
  return `${CV_BASE}/${country}`;
}

export function cvToolUrl(country: CvCountry, tool: CvTool, locale?: CvLocale): string {
  return withLang(`${CV_BASE}/${country}/${tool}`, locale);
}

export function cvTemplateUrl(country: CvCountry, slug: string, locale?: CvLocale): string {
  return withLang(`${CV_BASE}/${country}/templates/${slug}`, locale);
}

export function cvInterviewUrl(country: CvCountry, job: string, locale?: CvLocale): string {
  return withLang(`${CV_BASE}/${country}/interview-questions/${job}`, locale);
}

export function cvCreditsUrl(): string {
  return `${CV_BASE}/about/credits`;
}

/**
 * Builds the hreflang map for `pageMetadata({ languages })`. `pathBuilder`
 * receives each locale and returns the path for that language.
 */
export function cvHreflangMap(
  pathBuilder: (locale: CvLocale) => string,
  locales: readonly CvLocale[] = CV_LOCALES,
): Record<string, string> {
  return Object.fromEntries(locales.map((locale) => [locale, pathBuilder(locale)]));
}

/** Alias of `cvHreflangMap` (architecture doc name). */
export const cvHreflangs = cvHreflangMap;

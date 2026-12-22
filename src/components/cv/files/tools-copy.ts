/**
 * Server-only resolver for `content/cv/tools/{country}/{locale}.json`.
 *
 * Resolution order per tool key: requested locale → country default → en,
 * tried for the route country first, then `intl` as a universal fallback.
 * A section counts as usable only when all headline fields exist and the
 * guide passes the 60-word floor (no thin pages).
 *
 * Do not import this from client components — it reads the filesystem.
 */
import {
  COUNTRY_CONFIG,
  defaultLocaleFor,
  isCvCountry,
  pickLocale,
  type CvCountry,
  type CvLocale,
} from '@/lib/cv/countries';
import { countWords, loadCvJson } from '@/lib/cv/content';
import type { CvToolSection, CvToolsFile, CvToolsKey } from './types';

const GUIDE_MIN_WORDS = 60;

/** Tiny request-scoped cache so generateMetadata + page share file reads. */
const fileCache = new Map<string, CvToolsFile | null>();

async function loadToolsFile(country: string, locale: string): Promise<CvToolsFile | null> {
  const rel = `tools/${country}/${locale}.json`;
  if (!fileCache.has(rel)) {
    fileCache.set(rel, await loadCvJson<CvToolsFile>(rel));
  }
  return fileCache.get(rel) ?? null;
}

function usableSection(file: CvToolsFile | null, key: CvToolsKey): CvToolSection | null {
  const section = file?.[key];
  if (!section) return null;
  if (!section.title || !section.description || !section.heading || !section.intro || !section.guide) {
    return null;
  }
  if (countWords(section.guide) < GUIDE_MIN_WORDS) return null;
  return section;
}

async function sectionFor(country: CvCountry, locale: CvLocale, key: CvToolsKey) {
  return usableSection(await loadToolsFile(country, locale), key);
}

export interface ResolvedToolCopy {
  country: CvCountry;
  /** Locale of the section actually rendered (may differ from the request). */
  locale: CvLocale;
  section: CvToolSection;
  /** Locales that have usable content for this country + tool (hreflang set). */
  availableLocales: CvLocale[];
}

export async function resolveToolCopy(
  countryParam: string,
  langParam: string | string[] | undefined,
  key: CvToolsKey,
): Promise<ResolvedToolCopy | null> {
  if (!isCvCountry(countryParam)) return null;
  const country = countryParam;
  const firstLang = Array.isArray(langParam) ? langParam[0] : langParam;
  const requested = pickLocale(country, firstLang);
  const candidates: CvLocale[] = Array.from(
    new Set<CvLocale>([requested, defaultLocaleFor(country), 'en']),
  );

  for (const source of [country, 'intl'] as const) {
    for (const locale of candidates) {
      const section = await sectionFor(source, locale, key);
      if (!section) continue;

      const available: CvLocale[] = [];
      for (const localeOption of COUNTRY_CONFIG[country].locales) {
        if (await sectionFor(country, localeOption, key)) available.push(localeOption);
      }
      return { country, locale, section, availableLocales: available };
    }
  }
  return null;
}

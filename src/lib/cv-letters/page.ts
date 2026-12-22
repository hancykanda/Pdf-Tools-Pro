/**
 * Server-only helpers shared by the two letter pages: locale resolution,
 * content loading (with minimum-content guard), metadata and hreflang.
 */

import type { Metadata } from 'next';
import { COUNTRY_CONFIG, CV_LOCALES, type CvLocale } from '@/lib/cv/countries';
import { loadCvJson } from '@/lib/cv/content';
import { cvToolUrl } from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import {
  letterContentPath,
  letterTypeMap,
  type LetterAddressing,
  type LetterContent,
  type LetterKind,
} from './types';

export const LETTER_TOOLS: Record<LetterKind, string> = {
  application: 'application-letter',
  reference: 'reference-letter',
};

/** CV_LOCALES may be a plain array or a config map depending on framework shape. */
export function allLocales(): CvLocale[] {
  const raw = CV_LOCALES as unknown;
  if (Array.isArray(raw)) return raw as CvLocale[];
  if (raw && typeof raw === 'object') {
    const codes = (raw as { codes?: unknown; locales?: unknown }).codes ?? (raw as { locales?: unknown }).locales;
    if (Array.isArray(codes)) return codes as CvLocale[];
    return Object.keys(raw) as CvLocale[];
  }
  return ['en', 'sw', 'fr'];
}

export function allCountries(): string[] {
  return Object.keys(COUNTRY_CONFIG as unknown as Record<string, unknown>);
}

/** A file only qualifies if it has real, complete content (no thin pages). */
function passesMinCheck(data: LetterContent | null | undefined): boolean {
  if (!data || typeof data !== 'object') return false;
  const types = Object.values(letterTypeMap(data));
  if (!data.title || !data.seoDescription) return false;
  if (!Array.isArray(data.intro) || data.intro.join(' ').split(/\s+/).length < 80) return false;
  if (!Array.isArray(data.faq) || data.faq.length < 3) return false;
  if (types.length < 1) return false;
  return types.every(
    (t) =>
      t.label &&
      Array.isArray(t.subjectLines) &&
      t.subjectLines.length >= 2 &&
      Array.isArray(t.openings) &&
      t.openings.length >= 2 &&
      Array.isArray(t.bodyParagraphs) &&
      t.bodyParagraphs.length >= 3 &&
      Array.isArray(t.closings) &&
      t.closings.length >= 1 &&
      Array.isArray(t.tips) &&
      t.tips.length >= 3,
  );
}

export async function localesFor(kind: LetterKind, country: string): Promise<CvLocale[]> {
  const results = await Promise.all(
    allLocales().map(async (locale) => {
      const json = await loadCvJson<LetterContent>(letterContentPath(kind, country, locale));
      return (Array.isArray(json) ? null : json) && passesMinCheck(json) ? locale : null;
    }),
  );
  return results.filter((l): l is CvLocale => l !== null);
}

/** Countries that have at least one locale with real content — used by generateStaticParams. */
export async function countriesWithContent(kind: LetterKind): Promise<string[]> {
  const checks = await Promise.all(allCountries().map(async (c) => ((await localesFor(kind, c)).length > 0 ? c : null)));
  return checks.filter((c): c is string => c !== null);
}

function pickString(obj: Record<string, unknown> | undefined, keys: string[]): string | undefined {
  if (!obj) return undefined;
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return undefined;
}

/** Merge country letter conventions from COUNTRY_CONFIG over the JSON addressing block. */
function mergeAddressing(country: string, base: LetterAddressing): LetterAddressing {
  const cfg = COUNTRY_CONFIG[country as keyof typeof COUNTRY_CONFIG] as unknown as Record<string, unknown>;
  const letter = (cfg?.letter ?? cfg) as Record<string, unknown> | undefined;
  const alt = Array.isArray(letter?.salutationLabels)
    ? (letter?.salutationLabels as unknown[]).map(String)
    : base.salutationLabels;
  return {
    salutationLabel: pickString(letter, ['salutationLabel', 'attention', 'attentionLabel', 'addressLabel']) ?? base.salutationLabel,
    salutationLabels: alt,
    dateLabel: pickString(letter, ['dateLabel']) ?? base.dateLabel,
    dateFormat: pickString(letter, ['dateFormat', 'date', 'datePattern']) ?? base.dateFormat,
    greetingDefault: pickString(letter, ['greetingDefault', 'greeting', 'salutation']) ?? base.greetingDefault,
    greetingNamed: pickString(letter, ['greetingNamed']) ?? base.greetingNamed,
    signatureLabel: pickString(letter, ['signatureLabel', 'closing', 'complimentaryClose']) ?? base.signatureLabel,
  };
}

function langFrom(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.trim() ? v.trim() : undefined;
}

export function resolveLocale(
  country: string,
  requested: string | string[] | undefined,
  available: CvLocale[],
): CvLocale | null {
  if (!available.length) return null;
  const wanted = langFrom(requested);
  if (wanted && (available as string[]).includes(wanted)) return wanted as CvLocale;
  const cfg = COUNTRY_CONFIG[country as keyof typeof COUNTRY_CONFIG] as unknown as Record<string, unknown>;
  const letter = (cfg?.letter ?? {}) as Record<string, unknown>;
  const candidates = [
    (pickString(cfg, ['defaultLocale', 'defaultLanguage', 'primaryLocale']) as CvLocale | undefined),
    (pickString(letter, ['defaultLocale']) as CvLocale | undefined),
    ...((Array.isArray(cfg?.locales) ? cfg.locales : []) as CvLocale[]),
  ].filter(Boolean) as CvLocale[];
  for (const c of candidates) {
    if ((available as string[]).includes(c)) return c as CvLocale;
  }
  return available[0];
}

function href(country: string, tool: string, locale?: CvLocale): string {
  return cvToolUrl(country as never, tool as never, locale);
}

/**
 * Load everything LetterPageView needs. Returns null when the (country, locale)
 * pair has no qualifying content — the page then calls notFound().
 */
export async function getLetterPageData(
  kind: LetterKind,
  country: string,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<{
  country: string;
  locale: CvLocale;
  content: LetterContent;
  currentToolHref: string;
  siblingToolHref: string;
  templatesHref: string;
  checkerHref: string;
  hubHref: string;
} | null> {
  if (!(country in (COUNTRY_CONFIG as unknown as Record<string, unknown>))) return null;
  const available = await localesFor(kind, country);
  const locale = resolveLocale(country, searchParams.lang ?? searchParams.locale, available);
  if (!locale) return null;
  const loaded = await loadCvJson<LetterContent>(letterContentPath(kind, country, locale));
  const raw = Array.isArray(loaded) ? null : loaded;
  if (!raw || !passesMinCheck(raw)) return null;
  const content: LetterContent = { ...raw, addressing: mergeAddressing(country, raw.addressing) };
  const siblingKind: LetterKind = kind === 'application' ? 'reference' : 'application';
  return {
    country,
    locale,
    content,
    currentToolHref: href(country, LETTER_TOOLS[kind], locale),
    siblingToolHref: href(country, LETTER_TOOLS[siblingKind], locale),
    templatesHref: href(country, 'templates', locale),
    checkerHref: href(country, 'cv-checker', locale),
    hubHref: `/cv/${country}`,
  };
}

export async function letterMetadata(
  kind: LetterKind,
  country: string,
  searchParams: Record<string, string | string[] | undefined>,
): Promise<Metadata> {
  const data = await getLetterPageData(kind, country, searchParams);
  const tool = LETTER_TOOLS[kind];
  if (!data) {
    return pageMetadata({
      title: kind === 'application' ? 'Application Letter Generator' : 'Reference Letter Generator',
      description:
        kind === 'application'
          ? 'Write a downloadable application letter with proper local addressing, free PDF export and an editable preview.'
          : 'Write a professional employer, teacher, character or scholarship reference letter and export it as PDF.',
      path: `/cv/${country}/${tool}`,
    });
  }
  const available = await localesFor(kind, country);
  const languages: Record<string, string> = Object.fromEntries(
    available.map((l) => [l, href(country, tool, l)]),
  );
  languages['x-default'] = href(country, tool);
  return pageMetadata({
    title: data.content.title,
    description: data.content.seoDescription,
    path: data.currentToolHref.split('?')[0],
    locale: data.locale === 'fr' ? 'fr_FR' : data.locale === 'sw' ? 'sw' : 'en_US',
    languages,
  });
}

/**
 * Server-side loader and accuracy validator for
 * `content/cv/portal-checklists/{portal}.json`.
 *
 * Accuracy policy (Module 3): a checklist only publishes when
 *   - every item carries an official-domain `sourceUrl` (`*.go.tz`, `*.go.ke`,
 *     `*.go.ug`, `*.gov.rw`) and an ISO `lastVerified` date,
 *   - every published locale has real copy of at least CHECKLIST_MIN_WORDS
 *     words, and
 *   - every FAQ answer cites an official domain too.
 * Anything weaker returns null and the page renders `notFound()`, so an
 * unverified requirement can never reach production.
 *
 * Do not import this file from client components. It reads the filesystem.
 */
import { COUNTRY_CONFIG, isCvCountry, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { countWords, loadCvJson } from '@/lib/cv/content';
import { isPortalSlug, PORTAL_META, type PortalMeta, type PortalSlug } from './portals';
import type { PortalChecklistCopy, PortalChecklistFile, PortalChecklistItem } from './types';

export const CHECKLIST_MIN_WORDS = 120;

const OFFICIAL_SOURCE_RE =
  /^https?:\/\/(?:[a-z0-9-]+\.)*(go\.tz|go\.ke|go\.ug|gov\.rw)(?::\d+)?(?:[/?#]|$)/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

const REQUIRED_COPY_FIELDS = [
  'title',
  'seoDescription',
  'intro',
  'accuracyNote',
  'checklistHeading',
  'progressLabel',
  'resetLabel',
  'allDoneLabel',
  'requiredLabel',
  'recommendedLabel',
  'sourceLabel',
  'verifiedLabel',
  'openPortalLabel',
  'howToHeading',
  'faqHeading',
  'relatedHeading',
] as const;

/** True when `url` points at an official government domain we accept as a source. */
export function isOfficialSourceUrl(url: unknown): boolean {
  return typeof url === 'string' && OFFICIAL_SOURCE_RE.test(url.trim());
}

export function isIsoDate(value: unknown): boolean {
  return typeof value === 'string' && ISO_DATE_RE.test(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Words of locale-specific prose: copy + every item label/help for that locale. */
export function checklistWordCount(file: PortalChecklistFile, locale: CvLocale): number {
  const copy = file.localized[file.country]?.[locale];
  if (!copy) return 0;
  const parts: string[] = [
    copy.title,
    copy.seoDescription,
    copy.intro,
    copy.accuracyNote,
    ...copy.sections.map((section) => section.heading),
    ...copy.howToSteps,
    ...copy.faqs.flatMap((faq) => [faq.q ?? '', faq.a ?? '']),
    ...file.items.flatMap((item) => [item.label[locale] ?? '', item.help[locale] ?? '']),
  ];
  return countWords(parts.join(' '));
}

function validateCopy(copy: unknown, file: PortalChecklistFile, locale: CvLocale, errors: string[]): void {
  if (!copy || typeof copy !== 'object') {
    errors.push(`localized.${file.country}.${locale}: missing copy`);
    return;
  }
  const value = copy as PortalChecklistCopy;
  for (const field of REQUIRED_COPY_FIELDS) {
    if (!isNonEmptyString(value[field])) errors.push(`localized.${file.country}.${locale}.${field}: empty`);
  }
  if (!Array.isArray(value.sections) || value.sections.length === 0) {
    errors.push(`localized.${file.country}.${locale}.sections: empty`);
  } else {
    for (const section of value.sections) {
      if (!section || !ID_RE.test(section.id ?? '') || !isNonEmptyString(section.heading)) {
        errors.push(`localized.${file.country}.${locale}.sections: invalid entry`);
      }
    }
  }
  if (!Array.isArray(value.howToSteps) || value.howToSteps.length < 3) {
    errors.push(`localized.${file.country}.${locale}.howToSteps: need at least 3 steps`);
  } else if (value.howToSteps.some((step) => !isNonEmptyString(step))) {
    errors.push(`localized.${file.country}.${locale}.howToSteps: empty step`);
  }
  if (!Array.isArray(value.faqs) || value.faqs.length < 1) {
    errors.push(`localized.${file.country}.${locale}.faqs: need at least 1 question`);
  } else {
    for (const [index, faq] of value.faqs.entries()) {
      if (!isNonEmptyString(faq?.q)) {
        errors.push(`localized.${file.country}.${locale}.faqs[${index}].q: empty`);
      }
      if (!isNonEmptyString(faq?.a)) {
        errors.push(`localized.${file.country}.${locale}.faqs[${index}].a: empty`);
      }
      if (!isOfficialSourceUrl(faq?.sourceUrl)) {
        errors.push(`localized.${file.country}.${locale}.faqs[${index}].sourceUrl: not an official domain`);
      }
    }
  }
  const words = checklistWordCount(file, locale);
  if (words < CHECKLIST_MIN_WORDS) {
    errors.push(`localized.${file.country}.${locale}: ${words} words (minimum ${CHECKLIST_MIN_WORDS})`);
  }
}

function validateItems(file: PortalChecklistFile, locales: CvLocale[], errors: string[]): void {
  if (!Array.isArray(file.items) || file.items.length === 0) {
    errors.push('items: empty');
    return;
  }
  const seen = new Set<string>();
  for (const [index, item] of file.items.entries()) {
    const at = `items[${index}]`;
    if (!item || typeof item !== 'object') {
      errors.push(`${at}: not an object`);
      continue;
    }
    const value = item as PortalChecklistItem;
    if (!ID_RE.test(value.id ?? '')) errors.push(`${at}.id: invalid`);
    else if (seen.has(value.id)) errors.push(`${at}.id: duplicate "${value.id}"`);
    else seen.add(value.id);

    if (!isNonEmptyString(value.section)) errors.push(`${at}.section: empty`);
    if (typeof value.required !== 'boolean') errors.push(`${at}.required: must be boolean`);
    if (!isOfficialSourceUrl(value.sourceUrl)) {
      errors.push(`${at}.sourceUrl: "${String(value.sourceUrl)}" is not an official domain`);
    }
    if (!isIsoDate(value.lastVerified)) errors.push(`${at}.lastVerified: must be YYYY-MM-DD`);

    for (const locale of locales) {
      if (!isNonEmptyString(value.label?.[locale])) errors.push(`${at}.label.${locale}: empty`);
      if (!isNonEmptyString(value.help?.[locale])) errors.push(`${at}.help.${locale}: empty`);
    }
  }
}

/**
 * Validates a parsed checklist file. Returns a list of problems; an empty list
 * means the file is safe to publish.
 */
export function validatePortalChecklist(file: unknown, slug?: string): string[] {
  const errors: string[] = [];
  if (!file || typeof file !== 'object') return ['file: not an object'];
  const value = file as PortalChecklistFile;

  if (slug !== undefined && value.portal !== slug) errors.push(`portal: expected "${slug}"`);
  if (!isCvCountry(value.country)) {
    errors.push('country: not a supported country');
    return errors;
  }
  if (slug !== undefined && PORTAL_META[slug as PortalSlug]?.country !== value.country) {
    errors.push(`country: "${value.country}" does not match portal "${slug}"`);
  }
  if (!isNonEmptyString(value.name)) errors.push('name: empty');
  if (!isNonEmptyString(value.authority)) errors.push('authority: empty');
  if (!isOfficialSourceUrl(value.officialUrl)) errors.push('officialUrl: not an official domain');
  if (!isIsoDate(value.lastVerified)) errors.push('lastVerified: must be YYYY-MM-DD');

  const countryCopy = value.localized?.[value.country];
  const locales = (COUNTRY_CONFIG[value.country].locales as readonly CvLocale[]).filter(
    (locale) => countryCopy?.[locale],
  );
  if (locales.length === 0) {
    errors.push(`localized.${value.country}: no locale copy`);
    return errors;
  }
  for (const locale of locales) validateCopy(countryCopy?.[locale], value, locale, errors);
  validateItems(value, locales, errors);

  // Section ids used by items must exist in every published locale.
  for (const locale of locales) {
    const sectionIds = new Set((countryCopy?.[locale]?.sections ?? []).map((section) => section.id));
    for (const [index, item] of (value.items ?? []).entries()) {
      if (item?.section && !sectionIds.has(item.section)) {
        errors.push(`items[${index}].section: "${item.section}" missing in ${locale}`);
      }
    }
  }
  return errors;
}

/** Loads and validates one portal checklist. Returns null when it must not publish. */
export async function loadPortalChecklist(slug: PortalSlug): Promise<PortalChecklistFile | null> {
  const file = await loadCvJson<PortalChecklistFile>(`portal-checklists/${slug}.json`);
  if (!file) return null;
  const errors = validatePortalChecklist(file, slug);
  if (errors.length > 0) {
    console.error(`[cv-checklists] ${slug}.json failed validation:`, errors);
    return null;
  }
  return file;
}

/** Locales (within the country's configured list) that have publishable copy. */
export function availableLocalesForPortal(file: PortalChecklistFile): CvLocale[] {
  return (COUNTRY_CONFIG[file.country].locales as readonly CvLocale[]).filter(
    (locale) => (file.localized[file.country]?.[locale] ?? null) !== null,
  );
}

export interface ResolvedPortalChecklist {
  file: PortalChecklistFile;
  copy: PortalChecklistCopy;
  locale: CvLocale;
  available: CvLocale[];
  meta: PortalMeta;
}

/**
 * Resolves `(country, portal, requestedLocale)`. The portal must belong to the
 * country; the locale falls back to the country default and then to any
 * publishable locale, so no page is ever rendered without real copy.
 */
export async function resolvePortalChecklist(
  country: CvCountry,
  slug: string,
  requested?: CvLocale | null,
): Promise<ResolvedPortalChecklist | null> {
  if (!isPortalSlug(slug)) return null;
  const meta = PORTAL_META[slug];
  if (meta.country !== country) return null;

  const file = await loadPortalChecklist(slug);
  if (!file) return null;

  const available = availableLocalesForPortal(file);
  if (available.length === 0) return null;

  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  const locale =
    requested && available.includes(requested)
      ? requested
      : available.includes(defaultLocale)
        ? defaultLocale
        : available[0];

  const copy = file.localized[file.country]?.[locale];
  if (!copy) return null;

  return { file, copy, locale, available, meta };
}

/** Portals of a country with publishable content (for the checklists index). */
export async function publishedPortalsForCountry(country: CvCountry): Promise<PortalMeta[]> {
  const metas = Object.values(PORTAL_META).filter((meta) => meta.country === country);
  const checks = await Promise.all(metas.map((meta) => loadPortalChecklist(meta.slug)));
  return metas.filter((_, index) => checks[index] !== null);
}

/** Unique `(country, portal)` pairs with publishable content (static params). */
export async function listPortalChecklistCombos(): Promise<{ country: CvCountry; portal: PortalSlug }[]> {
  const combos: { country: CvCountry; portal: PortalSlug }[] = [];
  for (const slug of Object.keys(PORTAL_META) as PortalSlug[]) {
    const file = await loadPortalChecklist(slug);
    if (file && availableLocalesForPortal(file).length > 0) {
      combos.push({ country: file.country, portal: slug });
    }
  }
  return combos;
}

/** Page copy for `/cv/[country]/checklists` (`content/cv/portal-checklists/_index.json`). */
export interface PortalChecklistIndexCopy {
  title: string;
  seoDescription: string;
  intro: string;
  portalsHeading: string;
  emptyNote: string;
}

const INDEX_FIELDS: (keyof PortalChecklistIndexCopy)[] = [
  'title',
  'seoDescription',
  'intro',
  'portalsHeading',
  'emptyNote',
];

export async function loadChecklistIndexCopy(
  country: CvCountry,
  locale: CvLocale,
): Promise<PortalChecklistIndexCopy | null> {
  const data = await loadCvJson<{
    localized?: Partial<Record<CvCountry, Partial<Record<CvLocale, PortalChecklistIndexCopy>>>>;
  }>('portal-checklists/_index.json');
  const copy = data?.localized?.[country]?.[locale];
  if (!copy) return null;
  for (const field of INDEX_FIELDS) {
    if (!isNonEmptyString(copy[field])) return null;
  }
  return copy;
}

/** Index copy in publishable order: requested locale, then the country default. */
export async function resolveChecklistIndexCopy(
  country: CvCountry,
  requested?: CvLocale | null,
): Promise<{ copy: PortalChecklistIndexCopy; locale: CvLocale } | null> {
  const locales = COUNTRY_CONFIG[country].locales as readonly CvLocale[];
  const order: CvLocale[] = [];
  if (requested && locales.includes(requested)) order.push(requested);
  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  if (locales.includes(defaultLocale)) order.push(defaultLocale);
  for (const locale of locales) if (!order.includes(locale)) order.push(locale);

  for (const locale of order) {
    const copy = await loadChecklistIndexCopy(country, locale);
    if (copy) return { copy, locale };
  }
  return null;
}

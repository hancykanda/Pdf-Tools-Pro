/**
 * Server-only loaders for the application-email guides.
 *
 * Content lives in `content/cv/application-emails/{job}.json` under
 * `localized[country][locale]`. A (country, locale, job) page is published
 * only when that entry exists AND passes the structural + word-count check —
 * missing or thin content returns null so the page can call notFound().
 *
 * Do not import this file from client components (it reads the filesystem).
 */
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { collectText, hasEnoughWords, loadCvJson } from '@/lib/cv/content';
import { EMAIL_JOBS, isJobSlug } from './jobs';
import type { ApplicationEmailContent, ApplicationEmailFile } from './types';

/** Minimum words of localized copy before a combo may be published. */
export const EMAIL_MIN_WORDS = 300;

export function emailContentPath(job: string): string {
  return `application-emails/${job}.json`;
}

/** Loads the whole job file (all countries/locales). Null when missing or invalid. */
export async function loadEmailFile(job: string): Promise<ApplicationEmailFile | null> {
  if (!isJobSlug(job)) return null;
  const json = await loadCvJson<ApplicationEmailFile>(emailContentPath(job));
  if (!json || typeof json !== 'object' || !json.localized) return null;
  return json;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown, min: number): value is string[] {
  return Array.isArray(value) && value.length >= min && value.every(isNonEmptyString);
}

/** Structural + minimum-content guard for one localized entry. */
export function isPublishableEmail(
  content: ApplicationEmailContent | null | undefined,
): content is ApplicationEmailContent {
  if (!content || typeof content !== 'object') return false;
  if (!isNonEmptyString(content.title)) return false;
  if (!isNonEmptyString(content.metaTitle)) return false;
  if (!isNonEmptyString(content.metaDescription) || content.metaDescription.trim().length < 80) {
    return false;
  }
  if (!isStringArray(content.description, 2)) return false;
  if (!isStringArray(content.subjectLines, 4)) return false;
  if (!isNonEmptyString(content.bodyTemplate) || !content.bodyTemplate.includes('{{')) return false;
  if (!Array.isArray(content.attachments) || content.attachments.length < 4) return false;
  if (
    !content.attachments.every(
      (item) => item && isNonEmptyString(item.file) && isNonEmptyString(item.note),
    )
  ) {
    return false;
  }
  const followUp = content.followUp;
  if (!followUp || typeof followUp !== 'object') return false;
  if (!isStringArray(followUp.timing, 2)) return false;
  if (!isNonEmptyString(followUp.subject) || !isNonEmptyString(followUp.body)) return false;
  if (!Array.isArray(content.faq) || content.faq.length < 3) return false;
  if (!content.faq.every((item) => item && isNonEmptyString(item.q) && isNonEmptyString(item.a))) {
    return false;
  }
  if (!isStringArray(content.tips, 4)) return false;
  return hasEnoughWords(collectText(content), EMAIL_MIN_WORDS);
}

/** The localized entry for a combo, or null when it does not exist/publish. */
export async function loadEmailContent(
  country: CvCountry,
  locale: CvLocale,
  job: string,
): Promise<ApplicationEmailContent | null> {
  const file = await loadEmailFile(job);
  const content = file?.localized?.[country]?.[locale];
  return isPublishableEmail(content) ? content : null;
}

/** Locales (within the country's configured list) with publishable content for a job. */
export async function emailLocalesFor(country: CvCountry, job: string): Promise<CvLocale[]> {
  if (!isJobSlug(job)) return [];
  const locales = [...COUNTRY_CONFIG[country].locales];
  const checks = await Promise.all(locales.map((locale) => loadEmailContent(country, locale, job)));
  return locales.filter((_, index) => checks[index] !== null);
}

export interface ResolvedEmail {
  data: ApplicationEmailContent;
  locale: CvLocale;
  available: CvLocale[];
}

/** Resolves the requested locale with fallback to any publishable locale. */
export async function resolveEmail(
  country: CvCountry,
  requested: CvLocale,
  job: string,
): Promise<ResolvedEmail | null> {
  const available = await emailLocalesFor(country, job);
  if (available.length === 0) return null;
  const config = COUNTRY_CONFIG[country];
  const locale = available.includes(requested)
    ? requested
    : available.includes(config.defaultLocale)
      ? config.defaultLocale
      : available[0];
  const data = await loadEmailContent(country, locale, job);
  if (!data) return null;
  return { data, locale, available };
}

export interface EmailJobEntry {
  job: string;
  locale: CvLocale;
  available: CvLocale[];
}

export interface ResolvedEmailIndex {
  jobs: EmailJobEntry[];
  locales: CvLocale[];
}

/** Jobs with publishable content for this country, plus a display locale each. */
export async function resolveEmailIndex(
  country: CvCountry,
  requested: CvLocale,
): Promise<ResolvedEmailIndex> {
  const configured = [...COUNTRY_CONFIG[country].locales];
  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  const lists = await Promise.all(configured.map((locale) => emailJobsFor(country, locale)));

  const byJob = new Map<string, Set<CvLocale>>();
  lists.forEach((jobs, index) => {
    const locale = configured[index];
    for (const job of jobs) {
      const set = byJob.get(job) ?? new Set<CvLocale>();
      set.add(locale);
      byJob.set(job, set);
    }
  });

  const order = new Map<string, number>(EMAIL_JOBS.map((job, index) => [job, index]));
  const sorted = [...byJob.keys()].sort((a, b) => {
    const oa = order.get(a) ?? 999;
    const ob = order.get(b) ?? 999;
    if (oa !== ob) return oa - ob;
    return a.localeCompare(b);
  });

  const jobs: EmailJobEntry[] = [];
  for (const job of sorted) {
    const available = configured.filter((locale) => byJob.get(job)?.has(locale));
    const locale = available.includes(requested)
      ? requested
      : available.includes(defaultLocale)
        ? defaultLocale
        : available[0];
    if (!locale) continue;
    jobs.push({ job, locale, available });
  }

  const locales = configured.filter((locale) => jobs.some((entry) => entry.available.includes(locale)));
  return { jobs, locales };
}

/** Job slugs with publishable content for one (country, locale), in catalogue order. */
export async function emailJobsFor(country: CvCountry, locale: CvLocale): Promise<string[]> {
  const checks = await Promise.all(EMAIL_JOBS.map((job) => loadEmailContent(country, locale, job)));
  return EMAIL_JOBS.filter((_, index) => checks[index] !== null);
}

/** Unique country/job pairs with content in at least one locale (generateStaticParams). */
export async function listEmailCombos(): Promise<{ country: CvCountry; job: string }[]> {
  const combos: { country: CvCountry; job: string }[] = [];
  for (const country of Object.keys(COUNTRY_CONFIG) as CvCountry[]) {
    const index = await resolveEmailIndex(country, COUNTRY_CONFIG[country].defaultLocale);
    for (const entry of index.jobs) combos.push({ country, job: entry.job });
  }
  return combos;
}

/** Path for one guide; `?lang=` is added for every non-default locale. */
export function emailPath(country: CvCountry, job: string, locale?: CvLocale): string {
  const base = `/cv/${country}/application-emails/${job}`;
  if (!locale || locale === COUNTRY_CONFIG[country].defaultLocale) return base;
  return `${base}?lang=${locale}`;
}

/** Path for the country's application-email index page. */
export function emailIndexPath(country: CvCountry, locale?: CvLocale): string {
  const base = `/cv/${country}/application-emails`;
  if (!locale || locale === COUNTRY_CONFIG[country].defaultLocale) return base;
  return `${base}?lang=${locale}`;
}

/**
 * Server-side loaders for interview Q&A and country guide JSON files.
 *
 * Uses the framework content directory conventions:
 *   content/cv/questions/{country}/{locale}/{job}.json
 *   content/cv/questions/guides/{country}/{locale}.json
 */
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import {
  collectText,
  hasCvContent,
  hasEnoughWords,
  listInterviewJobs,
  loadCvJson,
} from '@/lib/cv/content';
import { INTERVIEW_JOBS, isJobSlug } from './jobs';

export interface InterviewQuestion {
  q: string;
  a: string;
}

export interface InterviewQuestionFile {
  title: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  job: string;
  country: string;
  locale: string;
  questions: InterviewQuestion[];
  faqs: InterviewQuestion[];
  tips: string[];
}

export interface InterviewGuideSection {
  heading: string;
  body: string;
}

export interface InterviewGuideFile {
  title: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  sections: InterviewGuideSection[];
  tips: string[];
  faqs: InterviewQuestion[];
}

/** Accepted locales for a country, in its configured order. */
export function countryLocales(country: CvCountry): CvLocale[] {
  return [...COUNTRY_CONFIG[country].locales];
}

/** Locales (within the country's supported list) that have publishable Q&A for a job. */
export async function interviewLocalesFor(country: CvCountry, job: string): Promise<CvLocale[]> {
  if (!isJobSlug(job)) return [];
  const locales = countryLocales(country);
  const checks = await Promise.all(
    locales.map((locale) => hasCvContent(country, locale, 'questions', job)),
  );
  return locales.filter((_, index) => checks[index]);
}

export function pickContentLocale(
  locales: readonly CvLocale[],
  requested: CvLocale,
  defaultLocale: CvLocale,
): CvLocale | null {
  if (locales.includes(requested)) return requested;
  if (locales.includes(defaultLocale)) return defaultLocale;
  return locales[0] ?? null;
}

export async function loadInterviewQuestions(
  country: CvCountry,
  locale: CvLocale,
  job: string,
): Promise<InterviewQuestionFile | null> {
  if (!isJobSlug(job)) return null;
  const rel = `questions/${country}/${locale}/${job}.json`;
  const data = await loadCvJson<InterviewQuestionFile>(rel);
  if (!data) return null;
  if (!Array.isArray(data.questions) || !Array.isArray(data.faqs) || !Array.isArray(data.tips)) {
    return null;
  }
  return data;
}

export interface ResolvedInterviewQuestions {
  data: InterviewQuestionFile;
  locale: CvLocale;
  available: CvLocale[];
}

/** Resolves the requested locale with fallback to any publishable locale. */
export async function resolveInterviewQuestions(
  country: CvCountry,
  requested: CvLocale,
  job: string,
): Promise<ResolvedInterviewQuestions | null> {
  const available = await interviewLocalesFor(country, job);
  if (available.length === 0) return null;
  const locale = pickContentLocale(available, requested, COUNTRY_CONFIG[country].defaultLocale);
  if (!locale) return null;
  const data = await loadInterviewQuestions(country, locale, job);
  if (!data) return null;
  return { data, locale, available };
}

export interface InterviewJobEntry {
  job: string;
  locale: CvLocale;
  available: CvLocale[];
}

export interface ResolvedInterviewIndex {
  jobs: InterviewJobEntry[];
  locales: CvLocale[];
}

/** Jobs with content in at least one locale for this country, plus a display locale for each. */
export async function resolveInterviewIndex(
  country: CvCountry,
  requested: CvLocale,
): Promise<ResolvedInterviewIndex> {
  const configured = countryLocales(country);
  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  const lists = await Promise.all(
    configured.map((locale) => listInterviewJobs(country, locale)),
  );

  const byJob = new Map<string, Set<CvLocale>>();
  lists.forEach((jobs, index) => {
    const locale = configured[index];
    for (const job of jobs) {
      if (!isJobSlug(job)) continue;
      const set = byJob.get(job) ?? new Set<CvLocale>();
      set.add(locale);
      byJob.set(job, set);
    }
  });

  const order = new Map<string, number>(INTERVIEW_JOBS.map((job, index) => [job, index]));
  const sortedJobs = [...byJob.keys()].sort((a, b) => {
    const oa = order.get(a) ?? 999;
    const ob = order.get(b) ?? 999;
    if (oa !== ob) return oa - ob;
    return a.localeCompare(b);
  });

  const jobs: InterviewJobEntry[] = [];
  for (const job of sortedJobs) {
    const available = configured.filter((locale) => byJob.get(job)?.has(locale));
    const locale = pickContentLocale(available, requested, defaultLocale);
    if (!locale) continue;
    jobs.push({ job, locale, available });
  }

  const locales = configured.filter((locale) => jobs.some((job) => job.available.includes(locale)));
  return { jobs, locales };
}

export async function loadInterviewGuide(
  country: CvCountry,
  locale: CvLocale,
): Promise<InterviewGuideFile | null> {
  const rel = `questions/guides/${country}/${locale}.json`;
  const data = await loadCvJson<InterviewGuideFile>(rel);
  if (!data) return null;
  if (!Array.isArray(data.sections) || !Array.isArray(data.tips) || !Array.isArray(data.faqs)) {
    return null;
  }
  if (!hasEnoughWords(collectText(data), 300)) return null;
  return data;
}

export async function guideLocalesFor(country: CvCountry): Promise<CvLocale[]> {
  const locales = countryLocales(country);
  const guides = await Promise.all(locales.map((locale) => loadInterviewGuide(country, locale)));
  return locales.filter((_, index) => guides[index] !== null);
}

export interface ResolvedGuide {
  guide: InterviewGuideFile;
  locale: CvLocale;
  available: CvLocale[];
}

export async function resolveInterviewGuide(
  country: CvCountry,
  requested: CvLocale,
): Promise<ResolvedGuide | null> {
  const available = await guideLocalesFor(country);
  if (available.length === 0) return null;
  const locale = pickContentLocale(available, requested, COUNTRY_CONFIG[country].defaultLocale);
  if (!locale) return null;
  const guide = await loadInterviewGuide(country, locale);
  if (!guide) return null;
  return { guide, locale, available };
}

/** Unique country/job pairs with content in at least one locale (for static params). */
export async function listInterviewCombos(): Promise<{ country: CvCountry; job: string }[]> {
  const combos: { country: CvCountry; job: string }[] = [];
  for (const country of Object.keys(COUNTRY_CONFIG) as CvCountry[]) {
    const index = await resolveInterviewIndex(country, COUNTRY_CONFIG[country].defaultLocale);
    for (const entry of index.jobs) {
      combos.push({ country, job: entry.job });
    }
  }
  return combos;
}

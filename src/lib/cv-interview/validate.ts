/**
 * Shape validation for admin-edited interview Q&A JSON. Pure and reusable by
 * the API route and the admin editor.
 */
import { CV_COUNTRIES, CV_LOCALES, isCvCountry, isCvLocale } from '@/lib/cv/countries';
import { isJobSlug } from './jobs';

export interface ValidatedQuestionFile {
  title: string;
  seoTitle?: string;
  seoDescription?: string;
  intro?: string;
  job: string;
  country: string;
  locale: string;
  questions: { q: string; a: string }[];
  faqs?: { q: string; a: string }[];
  tips?: string[];
  [key: string]: unknown;
}

export type ValidationResult =
  | { ok: true; data: ValidatedQuestionFile }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQaArray(value: unknown, min: number): value is { q: string; a: string }[] {
  if (!Array.isArray(value) || value.length < min) return false;
  return value.every(
    (item) =>
      isRecord(item) &&
      typeof item.q === 'string' &&
      item.q.trim().length > 0 &&
      typeof item.a === 'string' &&
      item.a.trim().length > 0,
  );
}

export function isValidQuestionKey(value: unknown): value is string {
  return isJobSlug(value);
}

export function validateInterviewFile(
  country: unknown,
  locale: unknown,
  job: unknown,
  raw: unknown,
): ValidationResult {
  if (!isCvCountry(country)) {
    return { ok: false, error: `country must be one of: ${CV_COUNTRIES.join(', ')}` };
  }
  if (!isCvLocale(locale)) {
    return { ok: false, error: `locale must be one of: ${CV_LOCALES.join(', ')}` };
  }
  if (!isJobSlug(job)) {
    return { ok: false, error: 'job must be a lowercase slug such as "teacher" or "graduate"' };
  }
  if (!isRecord(raw)) {
    return { ok: false, error: 'data must be a JSON object' };
  }
  if (typeof raw.title !== 'string' || raw.title.trim().length === 0) {
    return { ok: false, error: 'title is required and must be a non-empty string' };
  }
  if (!isQaArray(raw.questions, 1)) {
    return { ok: false, error: 'questions must be a non-empty array of { q, a } string pairs' };
  }
  if (raw.faqs !== undefined && !isQaArray(raw.faqs, 0)) {
    return { ok: false, error: 'faqs must be an array of { q, a } string pairs' };
  }
  if (raw.tips !== undefined) {
    if (!Array.isArray(raw.tips) || !raw.tips.every((tip) => typeof tip === 'string')) {
      return { ok: false, error: 'tips must be an array of strings' };
    }
  }
  for (const key of ['seoTitle', 'seoDescription', 'intro'] as const) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') {
      return { ok: false, error: `${key} must be a string when provided` };
    }
  }

  return {
    ok: true,
    data: {
      ...raw,
      title: raw.title.trim(),
      job,
      country,
      locale,
      questions: raw.questions.map((item) => ({ q: item.q.trim(), a: item.a.trim() })),
      ...(raw.faqs
        ? { faqs: raw.faqs.map((item) => ({ q: item.q.trim(), a: item.a.trim() })) }
        : {}),
      ...(raw.tips ? { tips: raw.tips } : {}),
    },
  };
}

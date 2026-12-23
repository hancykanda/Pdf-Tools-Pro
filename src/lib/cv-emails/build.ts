/**
 * Pure helpers for the email composer. Client-safe: no filesystem, no fetch.
 *
 * Placeholders use the double-brace form `{{key}}` in body templates and the
 * single-brace form `{key}` in some subject lines shipped in the content
 * JSON (both forms appear across locales). Both forms are honoured so a
 * subject never leaks a raw `{position}` into the copied email. A placeholder
 * with no value stays visible in the preview so the applicant can see exactly
 * what still has to be replaced before sending.
 */
import type { ApplicationEmailContent } from './types';

export const PLACEHOLDER_RE = /\{\{(\w+)\}\}|\{(\w+)\}/g;

/** Placeholder keys in order of first appearance. Duplicates are removed. */
export function extractPlaceholders(text: string): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER_RE)) {
    const key = match[1] ?? match[2];
    if (key && !seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
  }
  return keys;
}

/**
 * Replaces `{{key}}` / `{key}` with its value. Empty or unknown keys stay
 * exactly as written (`{key}` or `{{key}}`) so the preview shows what is left.
 */
export function fillPlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(PLACEHOLDER_RE, (match, doubleKey: string | undefined, singleKey: string | undefined) => {
    const key = doubleKey ?? singleKey;
    if (!key) return match;
    const value = values[key];
    return value && value.trim() ? value.trim() : match;
  });
}

export type EmailTab = 'email' | 'followUp';

export interface ComposedEmail {
  subject: string;
  body: string;
  /** `Subject: …` plus a blank line and the body — what the copy button writes. */
  plain: string;
}

/** Builds the subject + body for the selected tab with the current field values. */
export function composeEmail(
  content: ApplicationEmailContent,
  values: Record<string, string>,
  options: { subjectIndex?: number; tab?: EmailTab } = {},
): ComposedEmail {
  const tab = options.tab ?? 'email';
  const subjectIndex = options.subjectIndex ?? 0;
  const source =
    tab === 'followUp'
      ? { subject: content.followUp.subject, body: content.followUp.body }
      : {
          subject: content.subjectLines[subjectIndex] ?? content.subjectLines[0] ?? '',
          body: content.bodyTemplate,
        };
  const subject = fillPlaceholders(source.subject, values);
  const body = fillPlaceholders(source.body, values);
  return { subject, body, plain: `Subject: ${subject}\n\n${body}` };
}

/** True while any placeholder (either brace form) is still unfilled. */
export function hasUnfilledPlaceholders(text: string): boolean {
  return /\{\{(\w+)\}\}|\{(\w+)\}/.test(text);
}

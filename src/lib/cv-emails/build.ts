/**
 * Pure helpers for the email composer. Client-safe: no filesystem, no fetch.
 *
 * Placeholders use the double-brace form `{{key}}`. A placeholder with no
 * value stays visible in the preview (`{{key}}`) so the applicant can see
 * exactly what still has to be replaced before sending.
 */
import type { ApplicationEmailContent } from './types';

export const PLACEHOLDER_RE = /\{\{(\w+)\}\}/g;

/** Placeholder keys in order of first appearance. Duplicates are removed. */
export function extractPlaceholders(text: string): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER_RE)) {
    const key = match[1];
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
  }
  return keys;
}

/** Replaces `{{key}}` with its value; empty or unknown keys stay as `{{key}}`. */
export function fillPlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(PLACEHOLDER_RE, (match, key: string) => {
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

/** True while any placeholder in the composed email is still unfilled. */
export function hasUnfilledPlaceholders(text: string): boolean {
  return /\{\{(\w+)\}\}/.test(text);
}

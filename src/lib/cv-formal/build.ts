/**
 * Pure helpers for the formal letter editor: token extraction, placeholder
 * filling and building the printable / exportable document. Server- and
 * client-safe (no Node APIs).
 */
import type { FormalAddressing } from './addressing';
import type { FormalLetterEntry } from './types';

/** Header fields always shown in the form (rendered above the body). */
export const HEADER_TOKENS = ['date', 'recipientName', 'recipientTitle', 'recipientAddress', 'greetingName'] as const;

/** Tokens derived by the builder rather than typed by the visitor. */
const DERIVED_TOKENS = new Set(['date', 'greeting', 'recipientName', 'recipientTitle', 'recipientAddress', 'greetingName']);

/** Ordered, unique `{{tokens}}` of a sample letter, minus header/derived ones. */
export function extractTokens(sampleLetter: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const match of sampleLetter.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) {
    const key = match[1];
    if (DERIVED_TOKENS.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/** HTML-escape a value before it is injected into markup. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

/**
 * Replace `{{token}}` placeholders with plain-text values. Empty tokens
 * collapse cleanly: no dangling commas, brackets or double spaces.
 */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template
    .replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => (values[key] ?? '').trim())
    .replace(/[ \t]{2,}/g, ' ')
    // Tidy spacing left behind by empty tokens (never across newlines), but
    // keep the space before ':' that French typography requires.
    .replace(/[ \t]+([,.;])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/[([]\s*[)\]]/g, '')
    .trim();
}

const PAD = (n: number) => String(n).padStart(2, '0');

/** Format today's date with the country's letter date pattern. */
export function formatDate(date: Date, pattern: string): string {
  return pattern
    .replace(/YYYY/g, String(date.getFullYear()))
    .replace(/MM/g, PAD(date.getMonth() + 1))
    .replace(/\bDD\b/g, PAD(date.getDate()));
}

export interface FormalFormValues {
  date: string;
  recipientName: string;
  recipientTitle: string;
  recipientAddress: string;
  greetingName: string;
  [token: string]: string;
}

/** The greeting line: named recipients get the respectful addressed form. */
export function greetingFor(addressing: FormalAddressing, values: FormalFormValues): string {
  const name = (values.greetingName ?? '').trim();
  return name ? fillTemplate(addressing.greetingNamed, { greetingName: name }) : addressing.greetingDefault;
}

/** Fill the sample letter with the current form values → the editable body. */
export function buildFormalBody(
  entry: FormalLetterEntry,
  addressing: FormalAddressing,
  values: FormalFormValues,
): string {
  return fillTemplate(entry.sampleLetter, {
    ...values,
    greeting: greetingFor(addressing, values),
  }).trim();
}

function lines(escaped: string): string {
  return escaped.split('\n').join('<br>');
}

export interface FormalHtmlOptions {
  country: string;
  locale: string;
  entry: FormalLetterEntry;
  addressing: FormalAddressing;
  values: FormalFormValues;
  /** Editable body (plain text, paragraphs separated by blank lines). */
  body: string;
}

const SERIF = "Georgia, 'Times New Roman', 'Noto Serif', serif";

/**
 * Standalone HTML document for /api/cv/render-pdf and /api/cv/render-docx.
 * Every user-provided value is escaped here — the single place escaping is
 * applied, so all callers may pass raw text.
 */
export function buildFormalHtml(opts: FormalHtmlOptions): string {
  const { locale, entry, addressing, values, body } = opts;
  const esc = escapeHtml;
  const senderName = esc((values.senderName ?? '').trim());
  const org = esc((values.organization ?? '').trim());
  const addr = esc((values.senderAddress ?? '').trim());
  const contact = esc((values.senderContact ?? '').trim());
  const dateLine = addressing.dateLabel
    ? `${esc(addressing.dateLabel)} ${esc((values.date ?? '').trim())}`.trim()
    : esc((values.date ?? '').trim());
  const recipientLines = [
    `${addressing.salutationLabel} ${[values.recipientName, values.recipientTitle].map((p) => (p ?? '').trim()).filter(Boolean).join(', ')}`.trim(),
    (values.recipientAddress ?? '').trim(),
  ]
    .filter(Boolean)
    .map(esc)
    .join('<br>');

  const blocks = (body ?? '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => esc(p).split('\n').join('<br>'));

  const subjectHtml = blocks.length
    ? `<p class="subject">${blocks[0]}</p>${blocks.slice(1).map((p) => `<p>${p}</p>`).join('')}`
    : '';

  return `<!DOCTYPE html>
<html lang="${esc(locale)}">
<head>
<meta charset="utf-8">
<title>${esc(entry.title)}</title>
<style>
  @page { size: A4; margin: 20mm 18mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: ${SERIF}; font-size: 12pt; line-height: 1.55; color: #111; }
  .lh-name { font-size: 15pt; font-weight: 700; margin: 0; }
  .lh-sub { font-size: 10pt; color: #333; }
  hr.lh-rule { border: none; border-top: 1.5pt solid #450425; margin: 8pt 0 16pt; }
  .date { margin-bottom: 12pt; }
  .recipient { margin-bottom: 16pt; }
  p { margin: 0 0 10pt; text-align: justify; }
  p.subject { font-weight: 700; text-align: left; }
</style>
</head>
<body>
  <div class="lh">
    <p class="lh-name">${senderName}</p>
    ${org ? `<div class="lh-sub">${org}</div>` : ''}
    ${addr ? `<div class="lh-sub">${addr}</div>` : ''}
    ${contact ? `<div class="lh-sub">${contact}</div>` : ''}
  </div>
  <hr class="lh-rule">
  <div class="date">${dateLine}</div>
  <div class="recipient">${recipientLines}</div>
  ${subjectHtml}
</body>
</html>`;
}

/** Plain-text version used for "Copy". */
export function buildFormalPlain(opts: Omit<FormalHtmlOptions, 'locale' | 'entry'>): string {
  const { addressing, values, body } = opts;
  const sender = [values.senderName, values.organization, values.senderAddress, values.senderContact]
    .map((v) => (v ?? '').trim())
    .filter(Boolean)
    .join('\n');
  const header = [
    addressing.dateLabel ? `${addressing.dateLabel} ${values.date ?? ''}`.trim() : (values.date ?? '').trim(),
    '',
    `${addressing.salutationLabel} ${[values.recipientName, values.recipientTitle].map((p) => (p ?? '').trim()).filter(Boolean).join(', ')}`.trim(),
    (values.recipientAddress ?? '').trim(),
  ]
    .filter((line, index, arr) => line !== '' || arr[index - 1] !== '')
    .join('\n');
  return `${sender}\n\n${header}\n\n${body}\n`;
}

/** Download filename: `formal-{type}-{country}-{name-slug}`. */
export function formalFilename(type: string, country: string, name: string): string {
  const slug = (name ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${type}-letter-${country}${slug ? `-${slug}` : ''}`;
}

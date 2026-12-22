/**
 * Pure helpers for the CV letter generators: placeholder filling (with HTML
 * escaping at render time) and building the printable / exportable letter.
 * Server- and client-safe (no Node APIs).
 */

import type { LetterAddressing, LetterContent, LetterKind, LetterTypeEntry } from './types';

/** Field keys used by the application-letter form. */
export const APPLICATION_FIELDS = [
  'fullName',
  'address',
  'phone',
  'email',
  'date',
  'recipient',
  'recipientAddress',
  'authority',
  'greetingName',
  'jobTitle',
  'refNumber',
  'experience',
  'skills',
] as const;

/** Field keys used by the reference-letter form. */
export const REFERENCE_FIELDS = [
  'fullName',
  'refereeTitle',
  'refereeOrg',
  'address',
  'contact',
  'date',
  'recipient',
  'recipientAddress',
  'greetingName',
  'candidateName',
  'role',
  'company',
  'relationship',
  'duration',
  'achievement',
] as const;

export type LetterFieldKey = (typeof APPLICATION_FIELDS)[number] | (typeof REFERENCE_FIELDS)[number];

export function fieldKeysFor(kind: LetterKind): readonly string[] {
  return kind === 'application' ? APPLICATION_FIELDS : REFERENCE_FIELDS;
}

/** HTML-escape a value before it is injected into any markup. */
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
 * Replace `{{token}}` placeholders with (already-plain-text) values.
 * Unknown or empty tokens collapse to nothing and surrounding
 * double-spaces / dangling commas are tidied up.
 */
export function fillTemplate(template: string, values: Record<string, string>): string {
  return template
    .replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => values[key] ?? '')
    .replace(/[ \t]{2,}/g, ' ')
    // Keep a space before ':' — French typography requires "Objet : ...".
    .replace(/[ \t]+([,.;])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/[([（]\s*[)\]）]/g, '')
    .trim();
}

const PAD = (n: number) => String(n).padStart(2, '0');

/** Format a date with the country's letter date pattern. */
export function formatDate(date: Date, pattern: string): string {
  return pattern
    .replace(/YYYY/g, String(date.getFullYear()))
    .replace(/MM/g, PAD(date.getMonth() + 1))
    .replace(/DD/g, PAD(date.getDate()))
    .replace(/\bDD\b/, PAD(date.getDate()));
}

/** Map raw form fields to the placeholder tokens used by the JSON banks. */
export function tokenValues(
  kind: LetterKind,
  fields: Record<string, string>,
): Record<string, string> {
  const clean = (v: string | undefined) => (v ?? '').trim();
  const base: Record<string, string> = {
    name: clean(fields.fullName),
    date: clean(fields.date),
    address: clean(fields.address),
    phone: clean(fields.phone),
    email: clean(fields.email),
    recipient: clean(fields.recipient),
    recipientAddress: clean(fields.recipientAddress),
    authority: clean(fields.authority),
    greetingName: clean(fields.greetingName),
    company: clean(fields.company || fields.recipient),
  };
  if (kind === 'application') {
    return {
      ...base,
      jobTitle: clean(fields.jobTitle),
      refNumber: clean(fields.refNumber),
      experience: clean(fields.experience),
      skills: clean(fields.skills),
    };
  }
  return {
    ...base,
    refereeName: clean(fields.fullName),
    refereeTitle: clean(fields.refereeTitle),
    refereeOrg: clean(fields.refereeOrg),
    candidateName: clean(fields.candidateName),
    relationship: clean(fields.relationship),
    duration: clean(fields.duration),
    role: clean(fields.role),
    achievement: clean(fields.achievement),
    contact: clean(fields.contact) || [clean(fields.phone), clean(fields.email)].filter(Boolean).join(' · '),
  };
}

/**
 * Build the editable letter body (everything below the date/recipient block):
 * subject, salutation, paragraphs, closing and signature block.
 * `variant` rotates subject / opening / closing picks.
 */
export function buildLetterBody(
  kind: LetterKind,
  addressing: LetterAddressing,
  entry: LetterTypeEntry,
  fields: Record<string, string>,
  variant = 0,
  subjectVariant = variant,
): string {
  const values = tokenValues(kind, fields);
  const pick = <T,>(arr: T[]): T | undefined => (arr && arr.length ? arr[variant % arr.length] : undefined);
  const subjects = entry.subjectLines ?? [];
  const subject = fillTemplate(subjects.length ? subjects[subjectVariant % subjects.length] : '', values);
  const opening = fillTemplate(pick(entry.openings) ?? '', values);
  const closing = fillTemplate(pick(entry.closings) ?? '', values);
  const greeting = values.greetingName
    ? fillTemplate(addressing.greetingNamed, values)
    : addressing.greetingDefault;

  const blocks: string[] = [
    subject,
    greeting,
    opening,
    ...entry.bodyParagraphs.map((p) => fillTemplate(p, values)),
    closing,
    addressing.signatureLabel,
    kind === 'application'
      ? [values.name, values.jobTitle && `— ${values.jobTitle}`].filter(Boolean).join('\n')
      : [values.refereeName, values.refereeTitle, values.refereeOrg].filter(Boolean).join('\n'),
  ];

  return blocks
    .map((b) => b.trim())
    .filter(Boolean)
    .join('\n\n');
}

/** The recipient/date header rendered above the editable body. */
export function buildHeaderPlain(addressing: LetterAddressing, fields: Record<string, string>): string {
  const values = addressing.salutationLabel;
  const lines = [
    addressing.dateLabel ? `${addressing.dateLabel} ${(fields.date ?? '').trim()}`.trim() : (fields.date ?? '').trim(),
    '',
    `${values} ${(fields.recipient ?? '').trim()}`.trim(),
    (fields.recipientAddress ?? '').trim(),
  ];
  return lines.join('\n').trim();
}

export interface LetterHtmlOptions {
  kind: LetterKind;
  locale: string;
  content: LetterContent;
  fields: Record<string, string>;
  /** Editable body text (plain text, paragraphs separated by blank lines). */
  body: string;
  letterhead: 'classic' | 'modern' | 'minimal';
  accent: string;
}

const SERIF = "Georgia, 'Times New Roman', 'Noto Serif', serif";
const SANS = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

function lines(escaped: string): string {
  return escaped.split('\n').join('<br>');
}

/**
 * Full standalone HTML document for /api/cv/render-pdf and /api/cv/render-docx.
 * Every user-provided value is HTML-escaped here — the only place escaping is
 * applied, so all callers may pass raw text.
 */
export function buildLetterHtml(opts: LetterHtmlOptions): string {
  const { kind, locale, content, fields, body, letterhead, accent } = opts;
  const a = content.addressing;
  const v = tokenValues(kind, fields);
  const name = escapeHtml(v.name || v.refereeName || '');
  const title = escapeHtml(kind === 'application' ? '' : v.refereeTitle);
  const org = escapeHtml(kind === 'application' ? '' : v.refereeOrg);
  const addr = escapeHtml(v.address);
  const contact =
    kind === 'application'
      ? escapeHtml([v.phone, v.email].filter(Boolean).join('  ·  '))
      : escapeHtml(v.contact || [v.phone, v.email].filter(Boolean).join('  ·  '));
  const dateLine = a.dateLabel
    ? `${escapeHtml(a.dateLabel)} ${escapeHtml((fields.date ?? '').trim())}`
    : escapeHtml((fields.date ?? '').trim());
  const recipientBlock = [
    `${escapeHtml(a.salutationLabel)} ${escapeHtml((fields.recipient ?? '').trim())}`.trim(),
    escapeHtml((fields.recipientAddress ?? '').trim()),
  ]
    .filter(Boolean)
    .join('<br>');

  let senderBlock: string;
  if (letterhead === 'classic') {
    senderBlock =
      `<div class="lh classic"><h1 class="lh-name">${name}</h1>` +
      [title, org].filter(Boolean).map((t) => `<div class="lh-sub">${t}</div>`).join('') +
      (addr ? `<div class="lh-sub">${addr}</div>` : '') +
      (contact ? `<div class="lh-sub">${contact}</div>` : '') +
      `</div><hr class="lh-rule">`;
  } else if (letterhead === 'modern') {
    senderBlock =
      `<div class="lh modern"><div><div class="lh-name">${name}</div>` +
      [title, org].filter(Boolean).map((t) => `<div class="lh-sub">${t}</div>`).join('') +
      `</div><div class="lh-right">${lines([addr, contact].filter(Boolean).join('\n'))}</div></div>` +
      `<hr class="lh-rule">`;
  } else {
    senderBlock =
      `<div class="lh minimal"><div class="lh-name">${name}</div>` +
      lines([title, org, addr, contact].filter(Boolean).join('\n')) +
      `</div>`;
  }

  const blocks = (body ?? '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const subjectHtml = blocks.length
    ? `<p class="subject">${escapeHtml(blocks[0]).split('\n').join('<br>')}</p>` +
      blocks
        .slice(1)
        .map((p) => `<p>${escapeHtml(p).split('\n').join('<br>')}</p>`)
        .join('')
    : '';

  const paper = letterhead === 'minimal' ? SANS : SERIF;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(locale)}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(content.title)}</title>
<style>
  @page { size: A4; margin: 20mm 18mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: ${paper}; font-size: 12pt; line-height: 1.55; color: #111; }
  .lh { margin: 0 0 6pt; }
  .lh.classic { text-align: center; }
  .lh.classic .lh-name { font-size: 20pt; letter-spacing: 0.5pt; }
  .lh.modern { display: flex; justify-content: space-between; gap: 12pt; align-items: flex-end; border-left: 5pt solid ${accent}; padding-left: 10pt; }
  .lh.modern .lh-name { color: ${accent}; }
  .lh.modern .lh-right { text-align: right; font-size: 9.5pt; color: #333; }
  .lh.minimal .lh-name { font-weight: 700; }
  .lh.minimal { font-size: 10.5pt; margin-bottom: 14pt; }
  .lh-name { font-size: 15pt; font-weight: 700; margin: 0; }
  .lh-sub { font-size: 10pt; color: #333; }
  hr.lh-rule { border: none; border-top: 1.5pt solid ${accent}; margin: 8pt 0 16pt; }
  .date { margin-bottom: 12pt; }
  .recipient { margin-bottom: 16pt; white-space: normal; }
  .recipient .salutation { font-weight: 600; }
  p { margin: 0 0 10pt; text-align: justify; }
  p.subject { font-weight: 700; text-align: left; }
</style>
</head>
<body>
  ${senderBlock}
  <div class="date">${dateLine}</div>
  <div class="recipient">${recipientBlock}</div>
  ${subjectHtml}
</body>
</html>`;
}

/** Plain-text version used for "Copy" and for the on-screen textarea header. */
export function buildLetterPlain(opts: Omit<LetterHtmlOptions, 'letterhead' | 'accent'>): string {
  const { kind, content, fields, body } = opts;
  const a = content.addressing;
  const v = tokenValues(kind, fields);
  const sender = [
    v.name || v.refereeName,
    kind === 'reference' ? v.refereeTitle : '',
    kind === 'reference' ? v.refereeOrg : '',
    v.address,
    kind === 'application'
      ? [v.phone, v.email].filter(Boolean).join(' · ')
      : v.contact || [v.phone, v.email].filter(Boolean).join(' · '),
  ]
    .filter(Boolean)
    .join('\n');
  return [sender, '', buildHeaderPlain(a, fields), '', body].join('\n').trim() + '\n';
}

export function filenameFor(kind: LetterKind, country: string, name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${kind}-letter-${country}${slug ? `-${slug}` : ''}`;
}

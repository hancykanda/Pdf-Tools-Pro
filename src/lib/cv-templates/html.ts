/**
 * Generic, dependency-free resume document HTML builder.
 *
 * Every template composes these section renderers into a full HTML document
 * with print CSS (@page A4/Letter + margins) and inline <style> rules that
 * Puppeteer can render without any network access. All user-supplied text is
 * HTML-escaped; the only raw HTML allowed is the optional photo data URL,
 * which is validated before use.
 */
import { cvLabels, type CvLabels } from './labels';
import type {
  CvData,
  CvFont,
  CvPaper,
  CvRenderOptions,
} from './types';

export type SectionKey =
  | 'personal'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'languages'
  | 'certifications'
  | 'referees';

export type HeaderVariant = 'classic' | 'left' | 'minimal' | 'band';

const DEFAULT_ACCENT = '#1f4e79';

const FONT_STACKS: Record<CvFont, string> = {
  sans: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", Times, serif',
  modern: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif',
  classic: 'Tahoma, Geneva, Verdana, sans-serif',
};

/** Escape text for safe interpolation into HTML. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      default: return '&#39;';
    }
  });
}

/** Only accept a plain hex colour; anything else falls back to the default. */
export function safeColor(value: string | undefined, fallback = DEFAULT_ACCENT): string {
  if (value && /^#[0-9a-fA-F]{3,8}$/.test(value.trim())) return value.trim();
  return fallback;
}

/** Only accept raster data URLs for the optional photo. */
export function safePhotoDataUrl(value: string | undefined): string | null {
  if (!value) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)) return value;
  return null;
}

export function fontStack(font: CvFont | undefined): string {
  return FONT_STACKS[font ?? 'sans'] ?? FONT_STACKS.sans;
}

export function paperSize(paper: CvPaper | undefined): 'A4' | 'letter' {
  return paper === 'letter' ? 'letter' : 'A4';
}

/** Base print stylesheet shared by every template. */
export function baseCss(options: CvRenderOptions, accent: string): string {
  const size = paperSize(options.paper);
  return `
@page { size: ${size}; margin: 14mm 16mm 16mm 16mm; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: ${fontStack(options.font)};
  font-size: 10.5pt;
  line-height: 1.42;
  color: #1a1a1a;
  background: #ffffff;
}
a { color: inherit; text-decoration: none; }
.cv-header { margin-bottom: 10pt; }
.cv-name { font-size: 21pt; font-weight: 700; line-height: 1.15; margin: 0; color: #111111; }
.cv-jobtitle { font-size: 11.5pt; margin: 2pt 0 0; color: ${accent}; font-weight: 600; }
.cv-contact { margin-top: 5pt; font-size: 9.5pt; color: #333333; }
.cv-contact span { white-space: nowrap; }
.cv-contact .sep { color: #999999; padding: 0 4pt; }
.cv-header-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 12pt; }
.cv-photo { width: 32mm; height: 40mm; object-fit: cover; border: 0.75pt solid #cccccc; flex-shrink: 0; }
.cv-section { margin-top: 11pt; }
.cv-section-title {
  font-size: 10.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em;
  color: ${accent}; border-bottom: 1pt solid ${accent};
  padding-bottom: 2pt; margin: 0 0 6pt;
}
.cv-item { margin-bottom: 8pt; break-inside: avoid; page-break-inside: avoid; }
.cv-item:last-child { margin-bottom: 0; }
.cv-item-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8pt; }
.cv-role { font-weight: 700; font-size: 10.5pt; }
.cv-org { color: #333333; }
.cv-dates { white-space: nowrap; font-size: 9.5pt; color: #555555; }
.cv-place { font-size: 9.5pt; color: #555555; }
ul.cv-bullets { margin: 3pt 0 0; padding-left: 14pt; }
ul.cv-bullets li { margin-bottom: 2pt; }
.cv-summary { margin: 0; text-align: left; }
ul.cv-skills { margin: 0; padding-left: 14pt; columns: 2; column-gap: 18pt; }
ul.cv-skills li { margin-bottom: 2pt; break-inside: avoid; }
.cv-kv { margin: 0; }
.cv-kv div { display: flex; gap: 6pt; margin-bottom: 2pt; }
.cv-kv dt { font-weight: 700; min-width: 42mm; margin: 0; }
.cv-kv dd { margin: 0; }
.cv-referees { display: flex; flex-wrap: wrap; gap: 10pt 24pt; }
.cv-referee { min-width: 55mm; break-inside: avoid; }
.cv-referee .cv-role { font-size: 10pt; }
.cv-referee div { font-size: 9.5pt; color: #333333; }
.cv-lang-list { margin: 0; padding-left: 14pt; }
.cv-note { font-size: 9.5pt; color: #555555; }
.cv-band { background: ${accent}; color: #ffffff; padding: 10pt 12pt; margin: -4pt -4pt 10pt; }
.cv-band .cv-name { color: #ffffff; }
.cv-band .cv-jobtitle { color: #ffffff; opacity: 0.92; }
.cv-band .cv-contact { color: #ffffff; opacity: 0.92; }
.cv-band .cv-contact .sep { color: #ffffff; opacity: 0.6; }
@media print {
  .cv-item, .cv-referee { break-inside: avoid; }
}
`;
}

function contactLine(data: CvData, labels: CvLabels): string {
  const parts: string[] = [];
  if (data.address) parts.push(`<span>${escapeHtml(data.address)}</span>`);
  if (data.phone) parts.push(`<span>${escapeHtml(labels.phone)}: ${escapeHtml(data.phone)}</span>`);
  if (data.email) parts.push(`<span>${escapeHtml(labels.email)}: ${escapeHtml(data.email)}</span>`);
  if (data.website) parts.push(`<span>${escapeHtml(data.website)}</span>`);
  if (data.linkedin) parts.push(`<span>${escapeHtml(data.linkedin)}</span>`);
  return parts.join('<span class="sep">•</span>');
}

export function renderHeader(
  data: CvData,
  options: CvRenderOptions,
  variant: HeaderVariant,
  showPhoto: boolean,
): string {
  const labels = cvLabels(options.locale);
  const photo = showPhoto ? safePhotoDataUrl(data.photo) : null;
  const name = escapeHtml(data.fullName || '—');
  const jobTitle = data.jobTitle ? `<p class="cv-jobtitle">${escapeHtml(data.jobTitle)}</p>` : '';
  const registration = data.registrationNumber
    ? `<div class="cv-contact">${escapeHtml(labels.registration)}: ${escapeHtml(data.registrationNumber)}</div>`
    : '';
  const contact = `<div class="cv-contact">${contactLine(data, labels)}</div>`;
  const photoHtml = photo ? `<img class="cv-photo" src="${photo}" alt="${escapeHtml(data.fullName)}" />` : '';

  if (variant === 'band') {
    return `<header class="cv-header cv-band">
      <div class="cv-header-row"><div><h1 class="cv-name">${name}</h1>${jobTitle}</div>${photoHtml}</div>
      ${contact}${registration}
    </header>`;
  }
  if (variant === 'classic') {
    return `<header class="cv-header" style="text-align:center">
      ${photo ? `<div style="margin-bottom:6pt">${photoHtml}</div>` : ''}
      <h1 class="cv-name">${name}</h1>${jobTitle}${contact}${registration}
    </header>`;
  }
  if (variant === 'minimal') {
    return `<header class="cv-header" style="border-bottom:0.75pt solid #cccccc;padding-bottom:8pt">
      <div class="cv-header-row"><div><h1 class="cv-name" style="font-weight:600">${name}</h1>${jobTitle}</div>${photoHtml}</div>
      ${contact}${registration}
    </header>`;
  }
  // left (default)
  return `<header class="cv-header">
    <div class="cv-header-row"><div><h1 class="cv-name">${name}</h1>${jobTitle}</div>${photoHtml}</div>
    ${contact}${registration}
  </header>`;
}

export function renderPersonal(data: CvData, options: CvRenderOptions): string {
  const labels = cvLabels(options.locale);
  const rows: string[] = [];
  const row = (label: string, value: string | undefined) => {
    if (value) rows.push(`<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`);
  };
  row(labels.dateOfBirth, data.dateOfBirth);
  row(labels.maritalStatus, data.maritalStatus);
  row(labels.nationality, data.nationality);
  if (rows.length === 0) return '';
  return section(labels.personal, `<dl class="cv-kv">${rows.join('')}</dl>`);
}

export function section(title: string, inner: string): string {
  if (!inner) return '';
  return `<section class="cv-section"><h2 class="cv-section-title">${escapeHtml(title)}</h2>${inner}</section>`;
}

export function renderSummary(data: CvData, options: CvRenderOptions): string {
  if (!data.summary?.trim()) return '';
  return section(cvLabels(options.locale).summary, `<p class="cv-summary">${escapeHtml(data.summary)}</p>`);
}

export function renderExperience(data: CvData, options: CvRenderOptions): string {
  const labels = cvLabels(options.locale);
  const items = (data.experience ?? [])
    .filter((job) => job.role || job.employer)
    .map((job) => {
      const dates = [job.start, job.end || (job.start ? labels.present : '')].filter(Boolean).join(' – ');
      const bullets = (job.bullets ?? []).filter((b) => b.trim());
      return `<div class="cv-item">
        <div class="cv-item-head">
          <div><span class="cv-role">${escapeHtml(job.role)}</span>${job.employer ? ` <span class="cv-org">— ${escapeHtml(job.employer)}</span>` : ''}</div>
          ${dates ? `<span class="cv-dates">${escapeHtml(dates)}</span>` : ''}
        </div>
        ${job.location ? `<div class="cv-place">${escapeHtml(job.location)}</div>` : ''}
        ${bullets.length ? `<ul class="cv-bullets">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
      </div>`;
    })
    .join('');
  return section(labels.experience, items);
}

export function renderEducation(data: CvData, options: CvRenderOptions): string {
  const labels = cvLabels(options.locale);
  const items = (data.education ?? [])
    .filter((ed) => ed.qualification || ed.institution)
    .map((ed) => {
      const dates = [ed.start, ed.end].filter(Boolean).join(' – ');
      return `<div class="cv-item">
        <div class="cv-item-head">
          <div><span class="cv-role">${escapeHtml(ed.qualification)}</span>${ed.institution ? ` <span class="cv-org">— ${escapeHtml(ed.institution)}</span>` : ''}</div>
          ${dates ? `<span class="cv-dates">${escapeHtml(dates)}</span>` : ''}
        </div>
        ${ed.location ? `<div class="cv-place">${escapeHtml(ed.location)}</div>` : ''}
        ${ed.details ? `<div class="cv-note">${escapeHtml(ed.details)}</div>` : ''}
      </div>`;
    })
    .join('');
  return section(labels.education, items);
}

export function renderSkills(data: CvData, options: CvRenderOptions): string {
  const skills = (data.skills ?? []).filter((s) => s.trim());
  if (skills.length === 0) return '';
  return section(
    cvLabels(options.locale).skills,
    `<ul class="cv-skills">${skills.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>`,
  );
}

export function renderLanguages(data: CvData, options: CvRenderOptions): string {
  const langs = (data.languages ?? []).filter((l) => l.name.trim());
  if (langs.length === 0) return '';
  return section(
    cvLabels(options.locale).languages,
    `<ul class="cv-lang-list">${langs.map((l) => `<li>${escapeHtml(l.name)}${l.level ? ` — ${escapeHtml(l.level)}` : ''}</li>`).join('')}</ul>`,
  );
}

export function renderCertifications(data: CvData, options: CvRenderOptions): string {
  const certs = (data.certifications ?? []).filter((c) => c.name.trim());
  if (certs.length === 0) return '';
  const items = certs
    .map(
      (c) => `<div class="cv-item"><div class="cv-item-head">
        <span class="cv-role">${escapeHtml(c.name)}</span>
        ${c.year ? `<span class="cv-dates">${escapeHtml(c.year)}</span>` : ''}
      </div>${c.issuer ? `<div class="cv-place">${escapeHtml(c.issuer)}</div>` : ''}</div>`,
    )
    .join('');
  return section(cvLabels(options.locale).certifications, items);
}

export function renderReferees(data: CvData, options: CvRenderOptions): string {
  const referees = (data.referees ?? []).filter((r) => r.name.trim());
  if (referees.length === 0) return '';
  const items = referees
    .map(
      (r) => `<div class="cv-referee">
        <div class="cv-role">${escapeHtml(r.name)}</div>
        ${r.title ? `<div>${escapeHtml(r.title)}</div>` : ''}
        ${r.organization ? `<div>${escapeHtml(r.organization)}</div>` : ''}
        ${r.phone ? `<div>${escapeHtml(r.phone)}</div>` : ''}
        ${r.email ? `<div>${escapeHtml(r.email)}</div>` : ''}
      </div>`,
    )
    .join('');
  return section(cvLabels(options.locale).referees, `<div class="cv-referees">${items}</div>`);
}

export const SECTION_RENDERERS: Record<
  SectionKey,
  (data: CvData, options: CvRenderOptions) => string
> = {
  personal: renderPersonal,
  summary: renderSummary,
  experience: renderExperience,
  education: renderEducation,
  skills: renderSkills,
  languages: renderLanguages,
  certifications: renderCertifications,
  referees: renderReferees,
};

/** Assemble a complete HTML document from a header, ordered sections and CSS. */
export function wrapDocument(args: {
  title: string;
  lang: string;
  css: string;
  body: string;
}): string {
  return `<!doctype html>
<html lang="${escapeHtml(args.lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(args.title)}</title>
<style>${args.css}</style>
</head>
<body>
${args.body}
</body>
</html>`;
}

/**
 * Convenience composer used by the single-column templates:
 * header variant + ordered section list + optional extra CSS.
 */
export function composeDocument(args: {
  data: CvData;
  options: CvRenderOptions;
  header: HeaderVariant;
  sections: SectionKey[];
  showPhoto?: boolean;
  extraCss?: string;
  accent?: string;
}): string {
  const accent = safeColor(args.options.palette, args.accent ?? DEFAULT_ACCENT);
  const labels = cvLabels(args.options.locale);
  const body = [
    renderHeader(args.data, args.options, args.header, Boolean(args.showPhoto)),
    ...args.sections.map((key) => SECTION_RENDERERS[key](args.data, args.options)),
  ]
    .filter(Boolean)
    .join('\n');
  return wrapDocument({
    title: `${args.data.fullName || 'CV'} — ${labels.summary}`,
    lang: args.options.locale,
    css: baseCss(args.options, accent) + (args.extraCss ?? ''),
    body,
  });
}
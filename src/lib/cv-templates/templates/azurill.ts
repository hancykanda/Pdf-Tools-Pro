/**
 * Azurill-inspired template: two-column layout with a coloured sidebar.
 *
 * Layout adapted from Reactive Resume's "Azurill" template concept.
 * Reactive Resume is MIT licensed — Copyright (c) 2026 Amruth Pillai.
 * See /cv/about/credits and the NOTICE file for the full attribution.
 * This implementation is an original HTML/CSS rendering, not copied code.
 */
import {
  baseCss,
  escapeHtml,
  renderEducation,
  renderExperience,
  renderReferees,
  renderSummary,
  safeColor,
  safePhotoDataUrl,
  wrapDocument,
} from '../html';
import { cvLabels } from '../labels';
import type { CvTemplate } from '../types';

export const azurill: CvTemplate = {
  slug: 'azurill',
  name: 'Azurill Sidebar',
  description:
    'Two-column CV with a coloured sidebar for contact details, skills and languages. Inspired by Reactive Resume (MIT).',
  roles: ['design', 'marketing', 'general'],
  atsFriendly: false,
  photo: true,
  twoColumn: true,
  premium: true,
  source: 'reactive-resume',
  renderCvHtml(data, options) {
    const accent = safeColor(options.palette, '#2d5b8e');
    const labels = cvLabels(options.locale);
    const photo = safePhotoDataUrl(data.photo);

    const contactRows = [
      data.phone && `<div><strong>${escapeHtml(labels.phone)}</strong><br/>${escapeHtml(data.phone)}</div>`,
      data.email && `<div><strong>${escapeHtml(labels.email)}</strong><br/>${escapeHtml(data.email)}</div>`,
      data.address && `<div><strong>${escapeHtml(labels.address)}</strong><br/>${escapeHtml(data.address)}</div>`,
      data.website && `<div>${escapeHtml(data.website)}</div>`,
      data.linkedin && `<div>${escapeHtml(data.linkedin)}</div>`,
    ]
      .filter(Boolean)
      .join('');

    const skills = (data.skills ?? []).filter((s) => s.trim());
    const langs = (data.languages ?? []).filter((l) => l.name.trim());
    const certs = (data.certifications ?? []).filter((c) => c.name.trim());

    const sideSection = (title: string, inner: string) =>
      inner ? `<div class="az-side-section"><h2>${escapeHtml(title)}</h2>${inner}</div>` : '';

    const sidebar = `
      <aside class="az-side">
        ${photo ? `<img class="az-photo" src="${photo}" alt="${escapeHtml(data.fullName)}" />` : ''}
        <h1 class="az-name">${escapeHtml(data.fullName || '—')}</h1>
        ${data.jobTitle ? `<p class="az-jobtitle">${escapeHtml(data.jobTitle)}</p>` : ''}
        ${data.registrationNumber ? `<p class="az-reg">${escapeHtml(labels.registration)}: ${escapeHtml(data.registrationNumber)}</p>` : ''}
        ${sideSection(labels.phone, contactRows ? `<div class="az-contact">${contactRows}</div>` : '')}
        ${sideSection(
          labels.skills,
          skills.length ? `<ul>${skills.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>` : '',
        )}
        ${sideSection(
          labels.languages,
          langs.length
            ? `<ul>${langs.map((l) => `<li>${escapeHtml(l.name)}${l.level ? ` — ${escapeHtml(l.level)}` : ''}</li>`).join('')}</ul>`
            : '',
        )}
        ${sideSection(
          labels.certifications,
          certs.length
            ? `<ul>${certs.map((c) => `<li>${escapeHtml(c.name)}${c.year ? ` (${escapeHtml(c.year)})` : ''}</li>`).join('')}</ul>`
            : '',
        )}
      </aside>`;

    const main = `
      <main class="az-main">
        ${renderSummary(data, options)}
        ${renderExperience(data, options)}
        ${renderEducation(data, options)}
        ${renderReferees(data, options)}
      </main>`;

    const extraCss = `
.az-layout { display: flex; gap: 0; align-items: stretch; }
.az-side {
  width: 33%; flex-shrink: 0; background: ${accent}; color: #ffffff;
  padding: 12pt 10pt;
}
.az-main { flex: 1; padding-left: 14pt; }
.az-photo { width: 30mm; height: 37mm; object-fit: cover; border: 1pt solid #ffffff; margin-bottom: 8pt; }
.az-name { font-size: 16pt; line-height: 1.2; margin: 0; color: #ffffff; }
.az-jobtitle { font-size: 10pt; margin: 3pt 0 0; opacity: 0.92; }
.az-reg { font-size: 8.5pt; margin: 3pt 0 0; opacity: 0.85; }
.az-side-section { margin-top: 12pt; break-inside: avoid; }
.az-side-section h2 {
  font-size: 9.5pt; text-transform: uppercase; letter-spacing: 0.08em;
  border-bottom: 0.75pt solid rgba(255,255,255,0.55); padding-bottom: 2pt; margin: 0 0 5pt; color: #ffffff;
}
.az-side ul { margin: 0; padding-left: 12pt; font-size: 9pt; }
.az-side li { margin-bottom: 2.5pt; }
.az-contact div { font-size: 9pt; margin-bottom: 5pt; word-break: break-word; }
.az-main .cv-section-title { color: ${accent}; border-color: ${accent}; }
`;

    return wrapDocument({
      title: `${data.fullName || 'CV'} — Azurill`,
      lang: options.locale,
      css: baseCss(options, accent) + extraCss,
      body: `<div class="az-layout">${sidebar}${main}</div>`,
    });
  },
};


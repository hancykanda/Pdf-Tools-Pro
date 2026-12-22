/**
 * ATS Classic — original ZevPdf design.
 * Plain single-column layout, one font family, real selectable text and no
 * tables or graphics that confuse applicant tracking systems.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const atsClassic = makeSingleColumnTemplate({
  meta: {
    slug: 'ats-classic',
    name: 'ATS Classic',
    description:
      'Plain single-column CV built for applicant tracking systems: real text, one font, standard section headings.',
    roles: ['general', 'administration', 'customer-service'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'classic',
  sections: ['summary', 'experience', 'education', 'skills', 'certifications', 'referees'],
  accent: '#111111',
  extraCss: `
.cv-section-title { color: #111111; border-bottom: 0.75pt solid #111111; }
ul.cv-skills { columns: 1; }
`,
});
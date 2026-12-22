/**
 * EN-ATS — original ZevPdf design.
 * Strict English ATS variant: always renders English headings regardless of
 * the page locale, single column, no photo, no personal details, one font.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const enAts = makeSingleColumnTemplate({
  meta: {
    slug: 'en-ats',
    name: 'English ATS',
    description:
      'Strict English ATS CV: standard headings, single column, no photo or personal details. For international applications.',
    roles: ['ats', 'international', 'english'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'experience', 'education', 'skills', 'referees'],
  accent: '#111111',
  forceLocale: 'en',
  extraCss: `
.cv-section-title { color: #111111; border-bottom: 0.75pt solid #111111; }
ul.cv-skills { columns: 1; }
`,
});
/**
 * Accountant — original ZevPdf design.
 * Experience-led layout with a dedicated certifications block for CPA/ACCA
 * progress and a compact, scannable skills list.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const accountant = makeSingleColumnTemplate({
  meta: {
    slug: 'accountant',
    name: 'Accountant',
    description:
      'Accountant CV with experience-led layout, certifications block for CPA/ACCA and clear, quantified achievements.',
    roles: ['accountant', 'finance', 'audit'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'experience', 'education', 'certifications', 'skills', 'referees'],
  accent: '#1f4e79',
});
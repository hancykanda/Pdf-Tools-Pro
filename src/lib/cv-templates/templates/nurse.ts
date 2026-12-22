/**
 * Nurse — original ZevPdf design.
 * Licences and clinical certifications sit directly under the summary so
 * registration status is visible before any work history.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const nurse = makeSingleColumnTemplate({
  meta: {
    slug: 'nurse',
    name: 'Nurse',
    description:
      'Nursing CV with registration number, licences and clinical certifications up front, followed by ward experience.',
    roles: ['nurse', 'healthcare', 'clinical'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'certifications', 'experience', 'education', 'skills', 'referees'],
  accent: '#0e7490',
});
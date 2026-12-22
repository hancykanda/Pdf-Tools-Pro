/**
 * Teacher — original ZevPdf design.
 * Leads with qualifications and registration details, the order most school
 * and public-service recruiters in East Africa read first.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const teacher = makeSingleColumnTemplate({
  meta: {
    slug: 'teacher',
    name: 'Teacher',
    description:
      'Teacher CV that puts qualifications, registration number and classroom experience first. Works for TSC and public-service applications.',
    roles: ['teacher', 'education', 'tutor'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'education', 'experience', 'certifications', 'skills', 'referees'],
  accent: '#0f766e',
});
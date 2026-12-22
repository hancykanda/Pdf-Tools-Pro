/**
 * TZ Public — original ZevPdf design for Tanzania public-sector applications.
 * Includes the photo, date of birth, marital status, nationality and three
 * referees that Ajira/TSC-style forms commonly expect. Other countries can
 * use it too; the personal-details block only prints fields that are filled.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const tzPublic = makeSingleColumnTemplate({
  meta: {
    slug: 'tz-public',
    name: 'Tanzania Public Sector',
    description:
      'Public-sector CV with photo, date of birth, marital status, nationality and referees — the format many Ajira/TSC forms expect.',
    roles: ['public-sector', 'government', 'tanzania'],
    atsFriendly: false,
    photo: true,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'classic',
  sections: ['personal', 'summary', 'experience', 'education', 'skills', 'referees'],
  showPhoto: true,
  accent: '#1f4e79',
});
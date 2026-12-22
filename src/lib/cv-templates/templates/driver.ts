/**
 * Driver — original ZevPdf design.
 * Compact layout that surfaces the driving licence class and safety courses
 * immediately, then route/delivery experience.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const driver = makeSingleColumnTemplate({
  meta: {
    slug: 'driver',
    name: 'Driver',
    description:
      'Driver CV that shows licence class, defensive-driving courses and a clean record before work history.',
    roles: ['driver', 'logistics', 'delivery'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'certifications', 'experience', 'education', 'skills', 'referees'],
  accent: '#7c2d12',
});
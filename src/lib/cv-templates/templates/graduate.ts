/**
 * Graduate — original ZevPdf design.
 * Education-first layout for candidates with little formal work history;
 * internships and volunteering count as experience.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const graduate = makeSingleColumnTemplate({
  meta: {
    slug: 'graduate',
    name: 'Graduate',
    description:
      'Graduate CV that leads with education and treats internships, attachments and volunteering as real experience.',
    roles: ['graduate', 'intern', 'entry-level'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'education', 'experience', 'skills', 'certifications', 'referees'],
  accent: '#4f46e5',
});
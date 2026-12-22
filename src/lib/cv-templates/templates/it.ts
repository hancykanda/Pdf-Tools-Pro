/**
 * IT — original ZevPdf design.
 * Skills-first single-column layout for technical roles; keywords stay as
 * plain text so ATS parsers and human readers see the same stack.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const it = makeSingleColumnTemplate({
  meta: {
    slug: 'it',
    name: 'IT & Software',
    description:
      'IT CV with a skills-first layout for support, networking and development roles. Plain-text keywords for ATS.',
    roles: ['it', 'software', 'support'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'skills', 'experience', 'education', 'certifications', 'referees'],
  accent: '#1d4ed8',
});
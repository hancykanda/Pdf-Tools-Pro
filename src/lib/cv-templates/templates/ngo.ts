/**
 * NGO — original ZevPdf design.
 * Programme/field-work layout with a languages section, which development
 * employers in the region routinely screen for.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const ngo = makeSingleColumnTemplate({
  meta: {
    slug: 'ngo',
    name: 'NGO & Development',
    description:
      'NGO CV for programme, field and M&E roles, with donor-reporting achievements and a languages section.',
    roles: ['ngo', 'development', 'community'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'original',
  },
  header: 'left',
  sections: ['summary', 'experience', 'education', 'skills', 'languages', 'referees'],
  accent: '#15803d',
});
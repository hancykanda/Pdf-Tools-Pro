/**
 * Swahili UI strings for the schools directory.
 *
 * These are used only by the `/sw/*` route tree. We translate the interface
 * chrome deliberately (headings, labels, calls to action) — never facts.
 * School names, fee strings and NECTA figures are data and stay as published.
 */

/** Swahili display name for a school type value stored in the database. */
export function schoolTypeSw(type: string): string {
  switch (type) {
    case 'Nursery & Primary':
      return 'Shule za Msingi';
    case 'Secondary':
      return 'Shule za Sekondari';
    case 'Vocational':
      return 'Shule za Ufundi';
    case 'University':
      return 'Vyuo Vikuu';
    case 'International':
      return 'Shule za Kimataifa';
    case 'Boarding':
      return 'Shule za Bweni';
    case 'Religious':
      return 'Shule za Dini';
    default:
      return type;
  }
}

export const sw = {
  home: 'Mwanzo',
  schools: 'Shule',
  allSchoolsIn: (region: string) => `Shule zote ${region}`,
  schoolsInRegion: (region: string) => `Shule ${region}`,
  browseByCategory: 'Vinjari kwa aina',
  nearbyRegions: 'Shule katika mikoa ya karibu',
  districtsIn: (region: string) => `Wilaya za ${region}`,
  viewProfile: 'Ona wasifu',
  verified: 'Imethibitishwa',
  newSchool: 'Mpya',
  schoolsWord: 'shule',
  feesFrom: 'Ada kuanzia',
  page: (p: number, total: number) => `Ukurasa ${p} kati ya ${total}`,
  previous: 'Nyuma',
  next: 'Mbele',
  noSchoolsTitle: (region: string) => `Hakuna shule zilizoorodheshwa ${region} bado`,
  noSchoolsBody:
    'Hakuna shule iliyochapishwa kwa eneo hili. Wasifu mpya huongezwa kadri muda unavyopita — kwa sasa vinjari mikoa ya karibu au aina nyingine.',
  browseAll: 'Vinjari shule zote',
};

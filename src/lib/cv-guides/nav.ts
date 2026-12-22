/**
 * Ajira guide navigation helpers. Pure and client-safe (no filesystem).
 *
 * The four internal links below are required on every guide page and on the
 * guides landing page: they connect the guides to the rest of the CV suite and
 * to the job board.
 */
import type { AjiraGuideLocale, AjiraGuideSlug } from './types';

function withLang(path: string, locale: AjiraGuideLocale): string {
  return locale === 'sw' ? path : `${path}?lang=${locale}`;
}

/** Landing page of the guides section (only renders once a guide is published). */
export function ajiraGuidesIndexHref(locale: AjiraGuideLocale): string {
  return withLang('/cv/tanzania/guides', locale);
}

export function ajiraGuideHref(slug: AjiraGuideSlug, locale: AjiraGuideLocale): string {
  return withLang(`/cv/tanzania/guides/${slug}`, locale);
}

export interface AjiraGuideNavLink {
  href: string;
  label: { sw: string; en: string };
  note: { sw: string; en: string };
}

/** Internal destinations that every guide page links to. */
export const AJIRA_GUIDE_NAV_LINKS: AjiraGuideNavLink[] = [
  {
    href: '/cv/tanzania',
    label: { sw: 'Mwongozo wa CV Tanzania', en: 'Tanzania CV guide' },
    note: {
      sw: 'Muundo wa CV, picha ya pasipoti na tariehe kwa maombi ya Tanzania.',
      en: 'CV format, passport photo and dates expected in Tanzania.',
    },
  },
  {
    href: '/cv/tanzania/checklists/ajira',
    label: { sw: 'Orodha ya nyaraka za Ajira', en: 'Ajira document checklist' },
    note: {
      sw: 'Nyaraka zinazohitajika kwa maombi ya umma na mahitaji yake.',
      en: 'Documents required for public service applications and their rules.',
    },
  },
  {
    href: '/cv/tanzania/application-emails/government',
    label: { sw: 'Barua pepe za maombi serikalini', en: 'Government application emails' },
    note: {
      sw: 'Mifano ya barua pepe za maombi, vichwa vya habari na orodha za kiambatisho.',
      en: 'Sample application emails with subject lines and attachment lists.',
    },
  },
  {
    href: '/jobs',
    label: { sw: 'Nafasi za kazi zilizotangazwa', en: 'Latest job vacancies' },
    note: {
      sw: 'Nafasi mpya za kazi kutoka Tanzania na nchi za Afrika Mashariki.',
      en: 'New vacancies from Tanzania and East Africa.',
    },
  },
];

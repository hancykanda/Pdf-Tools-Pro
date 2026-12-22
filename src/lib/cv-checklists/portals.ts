/**
 * Registry of the five portal checklists (Module 3 of the CV suite).
 *
 * Pure, client-safe data: a portal always belongs to exactly one country, so
 * `/cv/[country]/checklists/[portal]` only resolves when the two match.
 */
import { isCvCountry, type CvCountry } from '@/lib/cv/countries';

export const PORTAL_SLUGS = ['ajira', 'tsc', 'psckjobs', 'uganda-psc', 'mifotra'] as const;

export type PortalSlug = (typeof PORTAL_SLUGS)[number];

export interface PortalMeta {
  slug: PortalSlug;
  country: CvCountry;
  /** Short display name used before (and alongside) the JSON `name`. */
  name: string;
  /** Official portal or authority home page. */
  officialUrl: string;
}

export const PORTAL_META: Record<PortalSlug, PortalMeta> = {
  ajira: {
    slug: 'ajira',
    country: 'tz',
    name: 'Ajira Portal',
    officialUrl: 'https://www.ajira.go.tz/',
  },
  tsc: {
    slug: 'tsc',
    country: 'tz',
    name: 'Teachers Service Commission (TSC)',
    officialUrl: 'https://www.tsc.go.tz/',
  },
  psckjobs: {
    slug: 'psckjobs',
    country: 'ke',
    name: 'PSC Kenya Recruitment Portal',
    officialUrl: 'https://www.psckjobs.go.ke/',
  },
  'uganda-psc': {
    slug: 'uganda-psc',
    country: 'ug',
    name: 'Uganda Public Service Commission',
    officialUrl: 'https://psc.go.ug/',
  },
  mifotra: {
    slug: 'mifotra',
    country: 'rw',
    name: 'MIFOTRA e-recruitment',
    officialUrl: 'https://www.mifotra.gov.rw/',
  },
};

export function isPortalSlug(value: unknown): value is PortalSlug {
  return typeof value === 'string' && (PORTAL_SLUGS as readonly string[]).includes(value);
}

export function portalMeta(slug: string): PortalMeta | null {
  return isPortalSlug(slug) ? PORTAL_META[slug] : null;
}

/** Portals belonging to a country (in registry order). */
export function portalsForCountry(country: CvCountry): PortalMeta[] {
  return PORTAL_SLUGS.map((slug) => PORTAL_META[slug]).filter((meta) => meta.country === country);
}

/** True when `portal` is published for `country`. */
export function portalMatchesCountry(portal: string, country: string): boolean {
  const meta = portalMeta(portal);
  return meta !== null && isCvCountry(country) && meta.country === country;
}

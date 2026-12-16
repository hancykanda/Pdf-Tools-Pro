import type { Metadata } from 'next';

export const SITE_URL = 'https://zevpdf.com';

/**
 * Build metadata for an indexable page.
 *
 * `path` must start with '/' (or be '/' for the homepage). The canonical and
 * og:url are absolute, self-referencing URLs derived from `path`, so no page is
 * mistakenly treated as a copy of the homepage. The root title template adds
 * "| ZevPdf" exactly once — callers pass the bare title without the brand.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  locale = 'en_US',
  languages,
}: {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  locale?: string;
  languages?: Record<string, string>;
}): Metadata {
  const canonical = path === '/' ? SITE_URL : `${SITE_URL}${path}`;
  return {
    title,
    description,
    alternates: {
      canonical,
      ...(languages
        ? {
            languages: Object.fromEntries(
              Object.entries(languages).map(([code, p]) => [code, `${SITE_URL}${p}`]),
            ),
          }
        : {}),
    },
    openGraph: {
      title,
      description,
      type,
      url: canonical,
      siteName: 'ZevPdf',
      locale,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZevPdf — Past papers, notes and free PDF tools' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og-image.png'],
    },
  };
}

/** Metadata for private / account pages that must not be indexed. */
export function noIndexMetadata(): Metadata {
  return { robots: { index: false, follow: false } };
}

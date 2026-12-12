import { SITE_URL } from '@/lib/seo';

/** Injects JSON-LD using only data already visible on the page. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export function articleJsonLd({
  headline,
  description,
  datePublished,
  author,
  path,
}: {
  headline: string;
  description: string;
  datePublished: string;
  author: string;
  path: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    datePublished,
    author: { '@type': 'Person', name: author },
    mainEntityOfPage: `${SITE_URL}${path}`,
    publisher: { '@type': 'Organization', name: 'ZevPdf' },
  };
}

/**
 * JSON-LD builders for CV pages. Pure functions; safe in server and client code.
 * Render with `cvJsonLd()` inside `<script type="application/ld+json">`.
 */
import { SITE_URL } from '@/lib/seo';

const CONTEXT = 'https://schema.org';

export interface CvBreadcrumbItem {
  name: string;
  /** Site-relative path starting with '/' */
  path: string;
}

function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`;
}

export function cvBreadcrumbSchema(items: CvBreadcrumbItem[]) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function cvFaqSchema(faqs: { question: string; answer: string }[]) {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function cvHowToSchema(
  steps: { name: string; text: string }[],
  options: { name?: string; description?: string } = {},
) {
  return {
    '@context': CONTEXT,
    '@type': 'HowTo',
    name: options.name ?? 'How to complete this CV step by step',
    ...(options.description ? { description: options.description } : {}),
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

/** Serialises JSON-LD safely for an inline script tag (escapes `<`). */
export function cvJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

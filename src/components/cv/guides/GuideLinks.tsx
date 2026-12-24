import Link from 'next/link';
import { AJIRA_GUIDE_NAV_LINKS } from '@/lib/cv-guides/nav';
import type { AjiraGuideLocale } from '@/lib/cv-guides/types';

/**
 * Cross-links at the bottom of every Ajira guide: the four required internal
 * destinations plus any other published guides.
 *
 * Rendering only published guides matters: a draft guide must never be linked
 * as if it were live (its URL returns 404).
 */
export function GuideLinks({
  locale,
  related,
  heading,
  relatedHeading,
  relatedNote,
}: {
  locale: AjiraGuideLocale;
  related: { href: string; title: string }[];
  heading: string;
  relatedHeading: string;
  relatedNote: string;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="guide-links-heading" className="rounded-xl border bg-white p-5">
        <h2 id="guide-links-heading" className="font-display text-lg font-bold text-brand-dark">
          {heading}
        </h2>
        <ul className="mt-3 space-y-3">
          {AJIRA_GUIDE_NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="block rounded-lg border border-transparent p-2 -m-2 transition-colors hover:border-gray-200 hover:bg-gray-50"
              >
                <span className="block font-medium text-primary">{link.label[locale]}</span>
                <span className="mt-0.5 block text-sm text-gray-600">{link.note[locale]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="guide-related-heading" className="rounded-xl border bg-white p-5">
        <h2 id="guide-related-heading" className="font-display text-lg font-bold text-brand-dark">
          {relatedHeading}
        </h2>
        {related.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {related.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded-lg border border-transparent p-2 -m-2 font-medium text-primary transition-colors hover:border-gray-200 hover:bg-gray-50"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-gray-600">{relatedNote}</p>
        )}
      </section>
    </div>
  );
}

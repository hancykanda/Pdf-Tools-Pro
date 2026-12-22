'use client';

import Link from 'next/link';
import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import { CV_TOOLS, cvToolUrl, type CvTool } from '@/lib/cv/urls';
import { useCvClientPreference } from './CvSwitcher';

/**
 * Horizontal links to every CV tool for the active country and language.
 *
 * Without props it reads the selection on the client and renders nothing until
 * a country is known (path, ?country= or cv-pref cookie), so it never links to
 * a guessed country. Pass `country`/`locale`/`current` to render it on a page
 * that already knows them.
 */
export function CvToolNav({
  country: countryProp,
  locale: localeProp,
  current,
  className = '',
}: {
  country?: CvCountry;
  locale?: CvLocale;
  /** Active tool slug, for highlighting. Defaults to the tool in the URL path. */
  current?: CvTool;
  className?: string;
}) {
  const { pathname, country, effectiveCountry, effectiveLocale } = useCvClientPreference();
  const activeCountry = countryProp ?? effectiveCountry;
  if (!countryProp && !country) return null;

  const locale = localeProp ?? effectiveLocale;
  const ui = cvUi(locale);
  const activeTool = current ?? pathname.split('/')[3];

  return (
    <nav aria-label={ui.toolNav.label} className={`-mx-1 overflow-x-auto ${className}`}>
      <ul className="flex min-w-max gap-1.5 px-1 pb-1">
        {CV_TOOLS.map((tool) => {
          const active = activeTool === tool;
          return (
            <li key={tool}>
              <Link
                href={cvToolUrl(activeCountry, tool, locale)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center whitespace-nowrap rounded-full border px-3 py-1 text-sm transition-colors ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-gray-300 bg-white text-gray-700 hover:border-primary hover:text-primary'
                }`}
              >
                {ui.tools[tool].name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

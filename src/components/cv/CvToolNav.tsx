'use client';

import Link from 'next/link';
import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import { CV_TOOLS, cvToolUrl, type CvTool } from '@/lib/cv/urls';
import { CV_TOOL_ICONS } from './CvShell';
import { useCvClientPreference } from './CvSwitcher';

/**
 * Tool navigation bar for every CV page: a sticky, bordered strip with one
 * pill per tool (icon + label), wrapping cleanly on small screens.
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
    <nav
      aria-label={ui.toolNav.label}
      className={`sticky top-16 z-30 -mx-4 border-y border-[#ecd8e1] bg-white/95 px-4 py-2.5 shadow-[0_2px_10px_rgba(92,6,50,0.06)] backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 ${className}`}
    >
      <ul className="flex flex-wrap items-center gap-1.5">
        {CV_TOOLS.map((tool) => {
          const active = activeTool === tool;
          const Icon = CV_TOOL_ICONS[tool];
          return (
            <li key={tool}>
              <Link
                href={cvToolUrl(activeCountry, tool, locale)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border-[#5c0632] bg-[#5c0632] text-white shadow-sm'
                    : 'border-[#dcc3cf] bg-white text-[#3a2030] hover:border-[#c8a45c] hover:bg-[#fbf2f5] hover:text-[#5c0632]'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#f3d9a4]' : 'text-[#8a6b7b]'}`} aria-hidden="true" />
                {ui.tools[tool].name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

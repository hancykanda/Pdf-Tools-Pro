'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import { CV_TOOLS, cvToolUrl, type CvTool } from '@/lib/cv/urls';
import { CV_TOOL_ICONS } from './CvShell';
import { useCvClientPreference } from './CvSwitcher';

/**
 * Tool navigation bar for every CV page: a sticky, bordered strip with one
 * pill per tool (icon + label) in a single horizontally scrollable row, so
 * the stuck bar stays one row tall (~60px) on every screen size and never
 * covers more than a thin band of the content below it.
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
  const locale = localeProp ?? effectiveLocale;
  const ui = cvUi(locale);
  const activeTool = current ?? pathname.split('/')[3];

  // Single-row scrollable bar: keep the active pill visible without scrolling the page.
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const activeLink = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !activeLink) return;
    const left = activeLink.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft - 12;
    list.scrollTo({ left: Math.max(0, left) });
  }, [activeTool]);

  if (!countryProp && !country) return null;

  return (
    <nav
      aria-label={ui.toolNav.label}
      className={`sticky top-16 z-30 rounded-2xl border border-[#ecd8e1] bg-white/95 px-2 py-2 shadow-[0_2px_10px_rgba(92,6,50,0.06)] backdrop-blur sm:px-3 ${className}`}
    >
      <ul
        ref={listRef}
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CV_TOOLS.map((tool) => {
          const active = activeTool === tool;
          const Icon = CV_TOOL_ICONS[tool];
          return (
            <li key={tool} className="shrink-0">
              <Link
                href={cvToolUrl(activeCountry, tool, locale)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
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

'use client';

import { useSyncExternalStore } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Globe } from 'lucide-react';
import {
  COUNTRY_CONFIG,
  CV_COUNTRIES,
  LOCALE_CONFIG,
  isCvCountry,
  isCvLocale,
  pickLocale,
  type CvCountry,
  type CvLocale,
} from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import {
  CV_BASE,
  CV_PREF_COOKIE,
  CV_PREF_MAX_AGE,
  cvCountryUrl,
  cvToolUrl,
  encodeCvPref,
  isCvTool,
  parseCvPref,
  type CvPreference,
} from '@/lib/cv/urls';

function cookieValue(cookieString: string, name: string): string | null {
  const match = cookieString.split('; ').find((part) => part.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : null;
}

function subscribeNoop() {
  return () => {};
}

function readCvCookie(): CvPreference {
  return parseCvPref(cookieValue(document.cookie, CV_PREF_COOKIE));
}

function writeCvPref(pref: CvPreference) {
  const value = encodeCvPref(pref);
  document.cookie = `${CV_PREF_COOKIE}=${value}; path=/; max-age=${CV_PREF_MAX_AGE}; samesite=lax`;
}

/**
 * Current CV selection, read on the client.
 * Priority: country in the path, then ?country=, then cv-pref cookie.
 * `country` and `locale` are null when the visitor has made no manual choice.
 */
export function useCvClientPreference() {
  const pathname = usePathname();
  const search = useSearchParams();
  const cookieString = useSyncExternalStore(subscribeNoop, () => document.cookie, () => '');
  const cookie = parseCvPref(cookieValue(cookieString, CV_PREF_COOKIE));

  const segments = pathname.split('/');
  const pathCountry = segments[1] === 'cv' && isCvCountry(segments[2]) ? segments[2] : undefined;
  const queryCountry = search.get('country');
  const queryLang = search.get('lang');

  const country: CvCountry | null =
    pathCountry ?? (isCvCountry(queryCountry) ? queryCountry : cookie.country ?? null);
  const requestedLocale = isCvLocale(queryLang) ? queryLang : cookie.locale;
  const effectiveCountry: CvCountry = country ?? 'intl';
  const effectiveLocale = pickLocale(effectiveCountry, requestedLocale);
  const locale: CvLocale | null = requestedLocale ?? null;

  return { pathname, pathCountry, country, locale, effectiveCountry, effectiveLocale };
}

export function CvSwitcher({ className = '' }: { className?: string }) {
  const router = useRouter();
  const { pathname, pathCountry, country, effectiveCountry, effectiveLocale } = useCvClientPreference();
  const ui = cvUi(effectiveLocale);
  const localeOptions = COUNTRY_CONFIG[effectiveCountry].locales;

  function navigate(path: string, params: URLSearchParams) {
    params.delete('country');
    const query = params.toString();
    router.push(query ? `${path}?${query}` : path);
    router.refresh();
  }

  function changeCountry(value: string) {
    const current = readCvCookie();
    const params = new URLSearchParams(window.location.search);

    if (!isCvCountry(value)) {
      // "Auto-detect": drop the manual country and go back to the hub.
      writeCvPref({ ...(current.locale ? { locale: current.locale } : {}) });
      navigate(CV_BASE, params);
      return;
    }

    const locale = pickLocale(value, effectiveLocale);
    writeCvPref({ country: value, locale });
    params.set('lang', locale);

    if (pathCountry) {
      const rest = pathname.split('/').slice(3).join('/');
      const target = isCvTool(rest) ? cvToolUrl(value, rest, locale) : cvCountryUrl(value, locale);
      const [targetPath] = target.split('?');
      navigate(targetPath, params);
      return;
    }
    navigate(CV_BASE, params);
  }

  function changeLocale(value: string) {
    if (!isCvLocale(value)) return;
    const current = readCvCookie();
    writeCvPref({ ...current, locale: value });
    const params = new URLSearchParams(window.location.search);
    params.set('lang', value);
    navigate(pathname, params);
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`}>
      <Globe className="size-4 text-[#e8c88a]" aria-hidden="true" />
      <select
        aria-label={ui.switcher.country}
        title={ui.switcher.country}
        value={country ?? ''}
        onChange={(event) => changeCountry(event.target.value)}
        className="h-9 min-w-0 max-w-[12rem] rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {!pathCountry && <option value="">{ui.switcher.auto}</option>}
        {CV_COUNTRIES.map((code) => (
          <option key={code} value={code}>
            {COUNTRY_CONFIG[code].name}
          </option>
        ))}
      </select>
      <select
        aria-label={ui.switcher.language}
        title={ui.switcher.language}
        value={effectiveLocale}
        onChange={(event) => changeLocale(event.target.value)}
        className="h-9 min-w-0 max-w-[10rem] rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {localeOptions.map((code) => (
          <option key={code} value={code} lang={LOCALE_CONFIG[code].htmlLang}>
            {LOCALE_CONFIG[code].nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
}

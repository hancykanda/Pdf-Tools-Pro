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

  // Pre-hydration fallback: native listeners attached by an inline script so the
  // selects respond immediately on slow phones (React handlers take over after).
  const fallbackScript = `(function(){function init(){var c=document.getElementById('cv-country-select'),l=document.getElementById('cv-language-select');if(!c||!l||c.dataset.zvBound)return;c.dataset.zvBound='1';function pref(country,locale){var v=[];if(country)v.push('c='+country);if(locale)v.push('l='+locale);document.cookie='cv-pref='+v.join('|')+'; path=/; max-age=31536000; samesite=lax';}c.addEventListener('change',function(){var val=c.value;var loc=l.value;pref(val||undefined,loc);var path=location.pathname;var seg=path.split('/');var rest=seg.slice(3).join('/');var tools=['application-letter','reference-letter','cv-checker','cv-builder','cv-to-pdf','passport-photo','document-organizer','interview-questions'];var target;if(!val){target='/cv?lang='+encodeURIComponent(loc);}else if(seg[1]==='cv'&&seg[2]&&tools.indexOf(rest)>-1){target='/cv/'+val+'/'+rest+'?lang='+encodeURIComponent(loc);}else{target='/cv/'+val+'?lang='+encodeURIComponent(loc);}location.href=target;});l.addEventListener('change',function(){var loc=l.value;var cur='';try{cur=(document.cookie.match(/(?:^|; )cv-pref=([^;]*)/)||[])[1]||'';}catch(e){}var parts=cur.split('|');var country='';for(var i=0;i<parts.length;i++){if(parts[i].indexOf('c=')===0)country=parts[i].slice(2);}pref(country||undefined,loc);var u=new URL(location.href);u.searchParams.set('lang',loc);location.href=u.toString();});}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}})();`;

  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-2 text-sm max-[479px]:w-full ${className}`}>
      <script dangerouslySetInnerHTML={{ __html: fallbackScript }} />
      <Globe className="size-4 shrink-0 text-[#e8c88a]" aria-hidden="true" />
      <select
        id="cv-country-select"
        aria-label={ui.switcher.country}
        title={ui.switcher.country}
        value={country ?? ''}
        onChange={(event) => changeCountry(event.target.value)}
        className="h-10 min-w-0 max-w-[12rem] flex-1 basis-[8rem] cursor-pointer touch-manipulation rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none sm:basis-auto"
      >
        {!pathCountry && <option value="">{ui.switcher.auto}</option>}
        {CV_COUNTRIES.map((code) => (
          <option key={code} value={code}>
            {COUNTRY_CONFIG[code].name}
          </option>
        ))}
      </select>
      <select
        id="cv-language-select"
        aria-label={ui.switcher.language}
        title={ui.switcher.language}
        value={effectiveLocale}
        onChange={(event) => changeLocale(event.target.value)}
        className="h-10 min-w-0 max-w-[10rem] flex-1 basis-[8rem] cursor-pointer touch-manipulation rounded-md border border-gray-300 bg-white px-2 text-sm text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none sm:basis-auto"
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

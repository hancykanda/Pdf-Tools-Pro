/**
 * Server-side country and language detection for CV pages.
 *
 * Order of precedence:
 *   1. Manual preference (path country, ?country=, ?lang=, cv-pref cookie)
 *   2. Cloudflare `cf-ipcountry` header
 *   3. IPinfo lookup via `visitorCountry()` (only when no header is present)
 *   4. `intl` fallback
 *
 * Client components must not import this file (it pulls in geoip). Use
 * `@/lib/cv/urls` for client-side preference parsing.
 */
import { visitorCountry } from '@/lib/geoip';
import {
  CV_LOCALES,
  COUNTRY_CONFIG,
  countryFromIso2,
  isCvCountry,
  pickLocale,
  type CvCountry,
  type CvLocale,
} from './countries';
import type { CvPreference } from './urls';

export interface CvContext {
  country: CvCountry;
  locale: CvLocale;
  /** True when the country came from IP geolocation rather than a manual choice. */
  detected: boolean;
}

function fromCloudflare(headers: Headers): string | null {
  const code = headers.get('cf-ipcountry')?.trim().toUpperCase() ?? '';
  // XX = unknown, T1 = Tor exit node. Neither is a usable country.
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : null;
}

/** Picks the first supported language from Accept-Language, or null when none match. */
function localeFromAcceptLanguage(header: string | null): CvLocale | null {
  if (!header) return null;
  const tags = header
    .split(',')
    .map((part) => part.split(';')[0].trim().toLowerCase().split('-')[0])
    .filter(Boolean);
  for (const tag of tags) {
    const match = CV_LOCALES.find((locale) => locale === tag);
    if (match) return match;
  }
  return null;
}

/**
 * Resolves the CV country and locale for a request.
 *
 * Pass the path country in `pref.country` on country-scoped pages so it
 * overrides IP detection. A manual `pref.locale` is honoured only when the
 * country supports it; otherwise the country default is used.
 */
export async function detectCvContext(headers: Headers, pref: CvPreference = {}): Promise<CvContext> {
  let country: CvCountry;
  let detected = false;

  if (pref.country && isCvCountry(pref.country)) {
    country = pref.country;
  } else {
    let iso2 = fromCloudflare(headers);
    if (!iso2) {
      const geo = await visitorCountry(headers);
      iso2 = geo?.code ?? null;
    }
    if (iso2) {
      detected = true;
      country = countryFromIso2(iso2);
    } else {
      country = 'intl';
    }
  }

  const config = COUNTRY_CONFIG[country];
  let locale: CvLocale;
  if (pref.locale) {
    locale = pickLocale(country, pref.locale);
  } else if (country === 'intl') {
    locale = localeFromAcceptLanguage(headers.get('accept-language')) ?? config.defaultLocale;
  } else {
    locale = config.defaultLocale;
  }

  return { country, locale, detected };
}

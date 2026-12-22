import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import FormalLetterView from '@/components/cv/formal/FormalLetterView';
import { COUNTRY_CONFIG, countryFromSlug, type CvLocale } from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import {
  CV_PREF_COOKIE,
  cvHreflangMap,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import { formalAddressing } from '@/lib/cv-formal/addressing';
import {
  formalTypesFor,
  listFormalCombos,
  resolveFormalLetter,
} from '@/lib/cv-formal/content';
import { isFormalLetterType, type FormalLetterType } from '@/lib/cv-formal/types';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string; type: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateStaticParams() {
  try {
    const combos = await listFormalCombos();
    return combos.map(({ country, type }) => ({ country, type }));
  } catch {
    return [];
  }
}

/** Locale from ?lang= + cv-pref cookie, clamped to what the country supports. */
async function requestedLocale(country: string, searchParams: SearchParams): Promise<CvLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country: country as never });
  return ctx.locale;
}

function letterPath(country: string, type: string, locale: CvLocale, defaultLocale: CvLocale): string {
  const base = `/cv/${country}/letters/${type}`;
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug, type } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isFormalLetterType(type)) {
    return pageMetadata({
      title: 'Formal letter not found',
      description: 'This formal letter template is not available.',
      path: '/cv',
    });
  }
  const config = COUNTRY_CONFIG[country];
  const resolved = await resolveFormalLetter(country, await requestedLocale(country, await searchParams), type);
  if (!resolved) {
    return pageMetadata({
      title: 'Formal letter not found',
      description: 'This formal letter template is not available.',
      path: `/cv/${country}/letters`,
    });
  }
  const { entry, locale, available } = resolved;
  const languages: Record<string, string> = {
    ...cvHreflangMap((l) => letterPath(country, type, l, config.defaultLocale), available),
    'x-default': `/cv/${country}/letters/${type}`,
  };
  return pageMetadata({
    title: entry.metaTitle,
    description: entry.metaDescription,
    path: letterPath(country, type, locale, config.defaultLocale),
    type: 'article',
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages,
  });
}

export default async function FormalLetterPage({ params, searchParams }: Props) {
  const { country: slug, type } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isFormalLetterType(type)) notFound();

  const config = COUNTRY_CONFIG[country];
  const locale = await requestedLocale(country, await searchParams);
  const resolved = await resolveFormalLetter(country, locale, type as FormalLetterType);
  if (!resolved) notFound();

  const { entry, locale: contentLocale, available } = resolved;
  const siblings = (await formalTypesFor(country, contentLocale)).filter((t) => t.type !== type);

  return (
    <FormalLetterView
      country={country}
      locale={contentLocale}
      defaultLocale={config.defaultLocale}
      type={type as FormalLetterType}
      entry={entry}
      addressing={formalAddressing(country, contentLocale)}
      available={available}
      siblings={siblings}
    />
  );
}

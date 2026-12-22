import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import EmailIndexView from '@/components/cv/emails/EmailIndexView';
import { countryFromSlug, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import {
  CV_PREF_COOKIE,
  cvCountryPath,
  cvHreflangMap,
  cvToolUrl,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import {
  emailIndexPath,
  listEmailCombos,
  resolveEmailIndex,
} from '@/lib/cv-emails/content';
import { localizedCountryName } from '@/lib/cv-emails/jobs';
import { emailUi, fillCopy } from '@/lib/cv-emails/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateStaticParams() {
  try {
    const combos = await listEmailCombos();
    const seen = new Set<string>();
    return combos
      .filter((combo) => (seen.has(combo.country) ? false : (seen.add(combo.country), true)))
      .map((combo) => ({ country: combo.country }));
  } catch {
    return [];
  }
}

async function requestedLocale(country: CvCountry, searchParams: SearchParams): Promise<CvLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

function pickDisplayLocale(locales: readonly CvLocale[], requested: CvLocale): CvLocale {
  return locales.includes(requested) ? requested : locales[0];
}

function ogLocale(locale: CvLocale): string {
  return locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US';
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) {
    return pageMetadata({
      title: 'Application email guides',
      description: 'Job application email guides by country.',
      path: '/cv',
    });
  }
  const requested = await requestedLocale(country, await searchParams);
  const index = await resolveEmailIndex(country, requested);
  if (index.jobs.length === 0) {
    return pageMetadata({
      title: 'Application email guides not found',
      description: 'Application email guides for this country are not available.',
      path: cvCountryPath(country),
    });
  }
  const locale = pickDisplayLocale(index.locales, requested);
  const ui = emailUi(locale);
  const countryName = localizedCountryName(country, locale);
  return pageMetadata({
    title: fillCopy(ui.metaIndexTitle, { country: countryName }),
    description: fillCopy(ui.metaIndexDescription, { country: countryName }),
    path: emailIndexPath(country, locale),
    type: 'article',
    locale: ogLocale(locale),
    languages: {
      ...cvHreflangMap((loc) => emailIndexPath(country, loc), index.locales),
      'x-default': emailIndexPath(country),
    },
  });
}

export default async function ApplicationEmailIndexPage({ params, searchParams }: Props) {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) notFound();

  const requested = await requestedLocale(country, await searchParams);
  const index = await resolveEmailIndex(country, requested);
  if (index.jobs.length === 0) notFound();

  const locale = pickDisplayLocale(index.locales, requested);
  const ui = emailUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: cvCountryPath(country) },
    { name: ui.breadcrumbEmails, path: emailIndexPath(country) },
  ];

  const relatedLinks = [
    { href: cvToolUrl(country, 'application-letter', locale), label: ui.job.letterCta },
    { href: cvToolUrl(country, 'document-organizer', locale), label: ui.job.organizerCta },
    { href: cvToolUrl(country, 'cv-checker', locale), label: ui.job.checkerCta },
    { href: '/jobs', label: ui.job.jobsCta },
  ];

  return (
    <EmailIndexView
      country={country}
      locale={locale}
      jobs={index.jobs}
      locales={index.locales}
      breadcrumbs={breadcrumbs}
      relatedLinks={relatedLinks}
    />
  );
}

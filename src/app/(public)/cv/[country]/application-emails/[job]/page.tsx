import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import EmailPageView from '@/components/cv/emails/EmailPageView';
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
  emailPath,
  listEmailCombos,
  resolveEmail,
  resolveEmailIndex,
} from '@/lib/cv-emails/content';
import { isJobSlug, localizedCountryName } from '@/lib/cv-emails/jobs';
import { emailUi } from '@/lib/cv-emails/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string; job: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateStaticParams() {
  try {
    return await listEmailCombos();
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

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug, job } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isJobSlug(job)) {
    return pageMetadata({
      title: 'Application email guide not found',
      description: 'This job application email guide is not available.',
      path: '/cv',
    });
  }
  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveEmail(country, requested, job);
  if (!resolved) {
    return pageMetadata({
      title: 'Application email guide not found',
      description: 'This job application email guide is not available.',
      path: emailIndexPath(country),
    });
  }
  const { data, locale, available } = resolved;
  const languages: Record<string, string> = {
    ...cvHreflangMap((loc) => emailPath(country, job, loc), available),
    'x-default': emailPath(country, job),
  };
  return pageMetadata({
    title: data.metaTitle,
    description: data.metaDescription,
    path: emailPath(country, job, locale),
    type: 'article',
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages,
  });
}

export default async function ApplicationEmailPage({ params, searchParams }: Props) {
  const { country: slug, job } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isJobSlug(job)) notFound();

  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveEmail(country, requested, job);
  if (!resolved) notFound();

  const { data, locale, available } = resolved;
  const ui = emailUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);

  const index = await resolveEmailIndex(country, locale);
  const relatedJobs = index.jobs
    .filter((entry) => entry.job !== job)
    .map((entry) => ({
      job: entry.job,
      locale: entry.available.includes(locale) ? locale : entry.locale,
      available: entry.available,
    }));

  const indexHref = emailIndexPath(country, locale);
  const basePath = `/cv/${country}/application-emails/${job}`;
  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: cvCountryPath(country) },
    { name: ui.breadcrumbEmails, path: indexHref },
    { name: data.title, path: basePath },
  ];

  const relatedLinks = [
    { href: cvToolUrl(country, 'application-letter', locale), label: ui.job.letterCta },
    { href: cvToolUrl(country, 'document-organizer', locale), label: ui.job.organizerCta },
    { href: cvToolUrl(country, 'cv-checker', locale), label: ui.job.checkerCta },
    { href: '/jobs', label: ui.job.jobsCta },
  ];

  return (
    <EmailPageView
      country={country}
      locale={locale}
      job={job}
      content={data}
      available={available}
      breadcrumbs={breadcrumbs}
      relatedLinks={relatedLinks}
      relatedJobs={relatedJobs}
    />
  );
}

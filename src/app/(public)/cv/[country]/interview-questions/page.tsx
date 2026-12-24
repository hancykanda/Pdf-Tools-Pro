import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvHero } from '@/components/cv/CvShell';
import { COUNTRY_CONFIG, LOCALE_CONFIG, countryFromSlug, type CvCountry } from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import { cvHreflangMap } from '@/lib/cv/urls';
import {
  CV_PREF_COOKIE,
  cvCountryPath,
  cvCreditsUrl,
  cvInterviewUrl,
  cvToolUrl,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import {
  loadInterviewQuestions,
  pickContentLocale,
  resolveInterviewIndex,
} from '@/lib/cv-interview/content';
import {
  jobDescription,
  jobLabel,
  localizedCountryName,
} from '@/lib/cv-interview/jobs';
import { fillCopy, interviewUi } from '@/lib/cv-interview/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
};

async function requestedLocale(country: CvCountry, searchParams: SearchParams) {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

function indexPath(country: CvCountry, locale: string, defaultLocale: string) {
  const base = `${cvCountryPath(country)}/interview-questions`;
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) {
    return pageMetadata({
      title: 'Interview questions not found',
      description: 'This interview question index is not available.',
      path: '/cv',
    });
  }
  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const index = await resolveInterviewIndex(country, requested);
  const locale =
    pickContentLocale(index.locales, requested, config.defaultLocale) ??
    pickContentLocale(config.locales, requested, config.defaultLocale) ??
    config.defaultLocale;
  const ui = interviewUi(locale);
  const countryName = localizedCountryName(country, locale);
  return pageMetadata({
    title: fillCopy(ui.metaIndexTitle, { country: countryName }),
    description: fillCopy(ui.metaIndexDescription, { country: countryName }),
    path: indexPath(country, locale, config.defaultLocale),
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: index.locales.length
      ? cvHreflangMap((loc) => cvToolUrl(country, 'interview-questions', loc), index.locales)
      : undefined,
  });
}

export default async function InterviewIndexPage({ params, searchParams }: Props) {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) notFound();

  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const index = await resolveInterviewIndex(country, requested);
  const locale =
    pickContentLocale(index.locales, requested, config.defaultLocale) ??
    pickContentLocale(config.locales, requested, config.defaultLocale) ??
    config.defaultLocale;
  const ui = interviewUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);

  const loaded = await Promise.all(
    index.jobs.map((entry) => loadInterviewQuestions(country, entry.locale, entry.job)),
  );

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: cvCountryPath(country) },
    { name: ui.breadcrumbInterview, path: `${cvCountryPath(country)}/interview-questions` },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} current="interview-questions" />

      <CvHero
        eyebrow={`${chrome.sectionTitle} · ${countryName}`}
        title={fillCopy(ui.indexTitle, { country: countryName })}
      >
        <p className="max-w-3xl text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{fillCopy(ui.indexIntro, { country: countryName })}</p>
        <p className="mt-3 text-sm text-[#e8c8d8]">
          {fillCopy(ui.jobsAvailable, {
            count: index.jobs.length,
            language: LOCALE_CONFIG[locale].nativeLabel,
          })}
        </p>
      </CvHero>

      <CvAdSlot format="responsive" />

      {index.jobs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-gray-600">
          {ui.empty}
        </p>
      ) : (
        <section aria-labelledby="cv-interview-jobs-heading" className="space-y-4">
          <h2 id="cv-interview-jobs-heading" className="text-2xl font-semibold text-brand-dark">
            {ui.jobsHeading}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {index.jobs.map((entry, i) => {
              const file = loaded[i];
              return (
                <li key={entry.job}>
                  <Link
                    href={cvInterviewUrl(country, entry.job, entry.locale)}
                    className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary hover:shadow-sm"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {file
                        ? fillCopy(ui.questionCount, { count: file.questions.length })
                        : ui.breadcrumbInterview}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-brand-dark">
                      {jobLabel(entry.job, locale)}
                    </h3>
                    <p className="mt-2 text-sm text-gray-600">
                      {jobDescription(entry.job, locale)}
                    </p>
                    <span className="mt-auto pt-4 text-sm font-medium text-primary">
                      {ui.readQuestions} →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-brand-dark">{chrome.hub.resourcesHeading}</h2>
        <ul className="flex flex-wrap gap-4 text-sm">
          <li>
            <Link
              href={`${cvCountryPath(country)}/templates`}
              className="inline-flex min-h-10 items-center font-medium text-primary hover:underline"
            >
              {fillCopy(ui.job.templatesCta, { country: countryName })}
            </Link>
          </li>
          <li>
            <Link
              href={cvToolUrl(country, 'application-letter', locale)}
              className="inline-flex min-h-10 items-center font-medium text-primary hover:underline"
            >
              {ui.job.letterCta}
            </Link>
          </li>
          <li>
            <Link href="/jobs" className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
              {ui.job.jobsCta}
            </Link>
          </li>
          <li>
            <Link href="/tools" className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
              {ui.job.toolsCta}
            </Link>
          </li>
          <li>
            <Link href={cvCreditsUrl()} className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
              {chrome.hub.creditsLink}
            </Link>
          </li>
        </ul>
      </section>
    </main>
  );
}

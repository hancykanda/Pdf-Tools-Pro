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
import { cvFaqSchema, cvJsonLd } from '@/lib/cv/schema';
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
  listInterviewCombos,
  resolveInterviewIndex,
  resolveInterviewQuestions,
} from '@/lib/cv-interview/content';
import {
  isJobSlug,
  jobDescription,
  jobLabel,
  localizedCountryName,
} from '@/lib/cv-interview/jobs';
import { fillCopy, interviewUi } from '@/lib/cv-interview/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string; job: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateStaticParams() {
  try {
    return await listInterviewCombos();
  } catch {
    return [];
  }
}

async function requestedLocale(country: CvCountry, searchParams: SearchParams) {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

function jobPath(country: CvCountry, job: string, locale: string, defaultLocale: string) {
  const base = `${cvCountryPath(country)}/interview-questions/${job}`;
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug, job } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isJobSlug(job)) {
    return pageMetadata({
      title: 'Interview questions not found',
      description: 'This interview question guide is not available.',
      path: '/cv',
    });
  }
  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveInterviewQuestions(country, requested, job);
  if (!resolved) {
    return pageMetadata({
      title: 'Interview questions not found',
      description: 'This interview question guide is not available.',
      path: `${cvCountryPath(country)}/interview-questions`,
    });
  }
  const { data, locale, available } = resolved;
  const path = jobPath(country, job, locale, config.defaultLocale);
  return pageMetadata({
    title: data.seoTitle || data.title,
    description: data.seoDescription || data.intro.slice(0, 155),
    path,
    type: 'article',
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: Object.fromEntries(
      available.map((loc) => [loc, jobPath(country, job, loc, config.defaultLocale)]),
    ),
  });
}

export default async function InterviewJobPage({ params, searchParams }: Props) {
  const { country: slug, job } = await params;
  const country = countryFromSlug(slug);
  if (!country || !isJobSlug(job)) notFound();

  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveInterviewQuestions(country, requested, job);
  if (!resolved) notFound();

  const { data, locale, available } = resolved;
  const ui = interviewUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);

  const index = await resolveInterviewIndex(country, locale);
  const related = index.jobs.filter((entry) => entry.job !== job);
  const questionCount = data.questions.length;

  const indexHref = cvToolUrl(country, 'interview-questions', locale);
  const basePath = `${cvCountryPath(country)}/interview-questions/${job}`;
  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: cvCountryPath(country) },
    { name: ui.breadcrumbInterview, path: indexHref },
    { name: jobLabel(job, locale), path: basePath },
  ];

  const faqLd = cvFaqSchema(data.faqs.map((faq) => ({ question: faq.q, answer: faq.a })));

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(faqLd) }}
      />

      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} current="interview-questions" />

      <CvHero eyebrow={`${chrome.sectionTitle} · ${countryName}`} title={data.title}>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{data.intro}</p>
        <p className="mt-3 text-sm text-[#e8c8d8]">{ui.job.answerNote}</p>
        {available.length > 1 && (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[#f5e3ec]">
            <span>{ui.landing.viewIn}</span>
            {available.map((loc) => {
              const target = jobPath(country, job, loc, config.defaultLocale);
              return (
                <Link
                  key={loc}
                  href={target}
                  lang={LOCALE_CONFIG[loc].htmlLang}
                  aria-current={loc === locale ? 'page' : undefined}
                  className={`inline-flex min-h-10 items-center rounded-full border px-3.5 py-2 ${
                    loc === locale
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-gray-300 bg-white hover:border-primary hover:text-primary'
                  }`}
                >
                  {LOCALE_CONFIG[loc].nativeLabel}
                </Link>
              );
            })}
          </p>
        )}
      </CvHero>

      <CvAdSlot format="responsive" />

      <section aria-labelledby="cv-questions-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="cv-questions-heading" className="text-2xl font-semibold text-brand-dark">
            {ui.job.questionsHeading}
          </h2>
          <span className="text-sm text-gray-600">
            {fillCopy(ui.questionCount, { count: questionCount })}
          </span>
        </div>
        <p className="text-sm text-gray-600">{ui.job.showAnswersHint}</p>
        <div className="space-y-3">
          {data.questions.map((item, indexNum) => (
            <details
              key={item.q}
              open
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand-dark">
                <span className="mr-2 shrink-0 text-primary">{indexNum + 1}.</span>
                {item.q}
              </summary>
              <p className="mt-3 leading-relaxed text-gray-700">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="cv-tips-heading" className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 id="cv-tips-heading" className="text-xl font-semibold text-brand-dark">
          {ui.job.tipsHeading}
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">
          {data.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cv-job-faq-heading" className="space-y-4">
        <h2 id="cv-job-faq-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.job.faqHeading}
        </h2>
        <div className="space-y-3">
          {data.faqs.map((faq) => (
            <details key={faq.q} open className="rounded-xl border border-gray-200 bg-white p-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand-dark">{faq.q}</summary>
              <p className="mt-2 text-gray-700">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="cv-related-heading" className="space-y-4">
        <h2 id="cv-related-heading" className="text-2xl font-semibold text-brand-dark">
          {fillCopy(ui.job.relatedHeading, { country: countryName })}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {related.map((entry) => (
            <li key={entry.job}>
              <Link
                href={cvInterviewUrl(country, entry.job, entry.locale)}
                className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
              >
                <span className="font-semibold text-brand-dark">
                  {jobLabel(entry.job, locale)}
                </span>
                <span className="mt-1 text-sm text-gray-600">
                  {jobDescription(entry.job, locale)}
                </span>
              </Link>
            </li>
          ))}
          {related.length === 0 && (
            <li className="text-sm text-gray-600">
              <Link href={indexHref} className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
                {ui.breadcrumbInterview} →
              </Link>
            </li>
          )}
        </ul>
      </section>

      <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-brand-dark">{ui.job.otherJobs}</h2>
        <ul className="flex flex-wrap gap-4 text-sm">
          <li>
            <Link href={indexHref} className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
              {ui.breadcrumbInterview}
            </Link>
          </li>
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

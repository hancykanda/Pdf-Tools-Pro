import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvHero, CvSectionHeading, CvToolGrid } from '@/components/cv/CvShell';
import { COUNTRY_CONFIG, LOCALE_CONFIG, countryFromSlug } from '@/lib/cv/countries';
import { listTemplateSlugs } from '@/lib/cv/content';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import { cvFaqSchema, cvJsonLd } from '@/lib/cv/schema';
import {
  CV_PREF_COOKIE,
  CV_TOOLS,
  cvCountryPath,
  cvCountryUrl,
  cvCreditsUrl,
  cvHreflangMap,
  cvInterviewUrl,
  cvTemplateUrl,
  cvToolUrl,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import {
  resolveInterviewGuide,
  resolveInterviewIndex,
} from '@/lib/cv-interview/content';
import { jobLabel, localizedCountryName } from '@/lib/cv-interview/jobs';
import { fillCopy, interviewUi } from '@/lib/cv-interview/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
};

async function requestedLocale(country: NonNullable<ReturnType<typeof countryFromSlug>>, searchParams: SearchParams) {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

function localeUrl(country: NonNullable<ReturnType<typeof countryFromSlug>>, locale: string, defaultLocale: string) {
  const path = cvCountryPath(country);
  return locale === defaultLocale ? path : `${path}?lang=${locale}`;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) {
    return pageMetadata({
      title: 'CV guide not found',
      description: 'This CV country guide is not available.',
      path: '/cv',
    });
  }
  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveInterviewGuide(country, requested);
  if (!resolved) {
    return pageMetadata({
      title: `CV guide for ${config.name}`,
      description: `CV and job application guidance for ${config.name}.`,
      path: localeUrl(country, config.defaultLocale, config.defaultLocale),
    });
  }
  const { guide, locale, available } = resolved;
  return pageMetadata({
    title: guide.seoTitle || guide.title,
    description: guide.seoDescription,
    path: localeUrl(country, locale, config.defaultLocale),
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: cvHreflangMap(
      (loc) => localeUrl(country, loc, config.defaultLocale),
      available,
    ),
  });
}

export default async function CvCountryGuidePage({ params, searchParams }: Props) {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) notFound();

  const config = COUNTRY_CONFIG[country];
  const requested = await requestedLocale(country, await searchParams);
  const resolved = await resolveInterviewGuide(country, requested);
  if (!resolved) notFound();

  const { guide, locale, available } = resolved;
  const ui = interviewUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);

  const [index, templateSlugs] = await Promise.all([
    resolveInterviewIndex(country, locale),
    listTemplateSlugs(country, locale),
  ]);
  let templateLocale = locale;
  let templates = templateSlugs;
  if (templates.length === 0) {
    for (const alt of available) {
      if (alt === locale) continue;
      const altSlugs = await listTemplateSlugs(country, alt);
      if (altSlugs.length > 0) {
        templates = altSlugs;
        templateLocale = alt;
        break;
      }
    }
  }

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: cvCountryPath(country) },
  ];

  const conventionValue = (value: 'expected' | 'optional' | 'discouraged') =>
    value === 'expected' ? ui.landing.expected : value === 'optional' ? ui.landing.optional : ui.landing.discouraged;

  const conventionRows = [
    { label: ui.landing.photo, value: conventionValue(config.cv.photo) },
    { label: ui.landing.dob, value: conventionValue(config.cv.dob) },
    { label: ui.landing.marital, value: conventionValue(config.cv.maritalStatus) },
    { label: ui.landing.referees, value: conventionValue(config.cv.referees) },
    {
      label: ui.landing.length,
      value: fillCopy(ui.landing.lengthValue, {
        min: config.cv.lengthPages.min,
        max: config.cv.lengthPages.max,
      }),
    },
    { label: ui.landing.paper, value: config.paper },
    { label: ui.landing.dateFormat, value: `${config.dateFormat} (${config.dateExample})` },
    { label: ui.landing.portal, value: config.portal.name },
    {
      label: ui.landing.uploadLimit,
      value: fillCopy(ui.landing.uploadValue, { mb: config.portal.maxUploadMb }),
    },
  ];

  const faqLd = cvFaqSchema(guide.faqs.map((f) => ({ question: f.q, answer: f.a })));

  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(faqLd) }}
      />

      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} />

      <CvHero eyebrow={`${chrome.sectionTitle} · ${countryName}`} title={guide.title}>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{guide.intro}</p>
        {resolved.locale !== requested && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {fillCopy(ui.landing.langNotice, {
              language: LOCALE_CONFIG[resolved.locale].nativeLabel,
            })}
          </p>
        )}
        {available.length > 1 && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{ui.landing.viewIn}</span>
            {available.map((loc) => (
              <Link
                key={loc}
                href={cvCountryUrl(country, loc)}
                lang={LOCALE_CONFIG[loc].htmlLang}
                aria-current={loc === locale ? 'page' : undefined}
                className={`inline-flex min-h-10 cursor-pointer touch-manipulation items-center rounded-full border px-3.5 py-2 ${
                  loc === locale
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-gray-300 bg-white hover:border-primary hover:text-primary'
                }`}
              >
                {LOCALE_CONFIG[loc].nativeLabel}
              </Link>
            ))}
          </p>
        )}
      </CvHero>

      <section aria-labelledby="cv-conventions-heading" className="space-y-4">
        <CvSectionHeading id="cv-conventions-heading" title={fillCopy(ui.landing.conventionsHeading, { country: countryName })} />
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {conventionRows.map((row) => (
            <div key={row.label} className="rounded-2xl border border-[#ecd8e1] bg-white p-4 shadow-sm">
              <dt className="text-xs font-bold uppercase tracking-wide text-[#8a6b7b]">{row.label}</dt>
              <dd className="mt-1 text-sm font-semibold text-[#450425]">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-gray-600">{config.portal.note}</p>
      </section>

      <CvAdSlot format="responsive" />

      <div className="space-y-6">
        {guide.sections.map((section) => (
          <section key={section.heading} className="rounded-2xl border border-[#ecd8e1] bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-extrabold text-[#450425]">{section.heading}</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">{section.body}</p>
          </section>
        ))}
      </div>

      <section aria-labelledby="cv-tools-heading">
        <CvSectionHeading id="cv-tools-heading" title={fillCopy(ui.landing.toolsHeading, { country: countryName })} />
        <CvToolGrid tools={[...CV_TOOLS]} country={countryName} locale={locale} ui={chrome} hrefFor={(tool) => cvToolUrl(country, tool, locale)} />
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="cv-templates-heading" className="space-y-4">
          <h2 id="cv-templates-heading" className="text-2xl font-semibold text-brand-dark">
            {fillCopy(ui.landing.templatesHeading, { country: countryName })}
          </h2>
          {templates.length > 0 ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {templates.map((slug) => (
                <li key={slug}>
                  <Link
                    href={cvTemplateUrl(country, slug, templateLocale)}
                    className="flex min-h-11 cursor-pointer touch-manipulation items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-800 hover:border-primary hover:text-primary"
                  >
                    <span>{slug.replace(/-/g, ' ')}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-600">
              {ui.landing.templatesEmpty}
            </p>
          )}
          <Link
            href={`${cvCountryPath(country)}/templates`}
            className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center text-sm font-medium text-primary hover:underline"
          >
            {fillCopy(ui.job.templatesCta, { country: countryName })} →
          </Link>
        </section>

        <section aria-labelledby="cv-interviews-heading" className="space-y-4">
          <h2 id="cv-interviews-heading" className="text-2xl font-semibold text-brand-dark">
            {ui.landing.interviewHeading}
          </h2>
          {index.jobs.length > 0 ? (
            <ul className="grid gap-2">
              {index.jobs.map((entry) => (
                <li key={entry.job}>
                  <Link
                    href={cvInterviewUrl(country, entry.job, entry.locale)}
                    className="flex min-h-11 cursor-pointer touch-manipulation items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-800 hover:border-primary hover:text-primary"
                  >
                    <span>{jobLabel(entry.job, locale)}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-gray-300 bg-white p-4 text-sm text-gray-600">
              {ui.landing.interviewEmpty}
            </p>
          )}
          <Link
            href={cvToolUrl(country, 'interview-questions', locale)}
            className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center text-sm font-medium text-primary hover:underline"
          >
            {chrome.tools['interview-questions'].name} →
          </Link>
        </section>
      </div>

      <section aria-labelledby="cv-tips-heading" className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 id="cv-tips-heading" className="text-xl font-semibold text-brand-dark">
          {ui.job.tipsHeading}
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">
          {guide.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cv-guide-faq-heading" className="space-y-4">
        <h2 id="cv-guide-faq-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.job.faqHeading}
        </h2>
        <div className="space-y-3">
          {guide.faqs.map((faq) => (
            <details
              key={faq.q}
              open
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <summary className="flex min-h-10 cursor-pointer touch-manipulation items-center font-semibold text-brand-dark">{faq.q}</summary>
              <p className="mt-2 text-gray-700">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap gap-x-4 text-sm">
        <Link href="/jobs" className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center px-1 font-medium text-primary hover:underline">
          {ui.landing.jobsCta}
        </Link>
        <Link href="/tools" className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center px-1 font-medium text-primary hover:underline">
          {ui.landing.toolsCta}
        </Link>
        <Link href={cvCreditsUrl()} className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center px-1 font-medium text-primary hover:underline">
          {chrome.hub.creditsLink}
        </Link>
      </section>
    </main>
  );
}

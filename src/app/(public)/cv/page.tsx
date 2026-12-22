import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvUpgradeNote } from '@/components/cv/CvUpgradeNote';
import { CV_COUNTRIES, COUNTRY_CONFIG, CV_LOCALES, LOCALE_CONFIG } from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi, fillTemplate } from '@/lib/cv/locales';
import {
  CV_PREF_COOKIE,
  CV_TOOLS,
  cvCountryUrl,
  cvCreditsUrl,
  cvHreflangMap,
  cvHubUrl,
  cvToolUrl,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Free CV Tools for Africa: Application Letters, CV Checker, Passport Photos',
  description:
    'Free CV and job application tools for Tanzania, Kenya, Uganda, Rwanda, Nigeria and South Africa. Write application letters, check your CV, resize passport photos and combine documents into one PDF.',
  path: '/cv',
  languages: cvHreflangMap((locale) => cvHubUrl(locale), CV_LOCALES),
});

type SearchParams = Record<string, string | string[] | undefined>;

export default async function CvHubPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [params, jar, requestHeaders] = await Promise.all([searchParams, cookies(), headers()]);
  const pref = readCvPreference(params, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, pref);
  const ui = cvUi(ctx.locale);
  const countryName = COUNTRY_CONFIG[ctx.country].name;

  const breadcrumbs = [
    { name: ui.breadcrumbHome, path: '/' },
    { name: ui.sectionTitle, path: '/cv' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav />

      <header className="max-w-3xl space-y-3">
        <h1 className="text-3xl font-bold text-brand-dark">{ui.hub.title}</h1>
        <p className="text-gray-700">{ui.hub.intro}</p>
        <p className="text-sm text-gray-600">
          {ctx.detected
            ? fillTemplate(ui.hub.detected, {
                country: countryName,
                language: LOCALE_CONFIG[ctx.locale].nativeLabel,
              })
            : ui.hub.defaultNote}
        </p>
      </header>

      <section aria-labelledby="cv-hub-countries" className="space-y-3">
        <h2 id="cv-hub-countries" className="text-xl font-semibold text-brand-dark">
          {ui.hub.countriesHeading}
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {CV_COUNTRIES.map((code) => {
            const active = code === ctx.country;
            return (
              <li key={code}>
                <Link
                  href={cvCountryUrl(code, COUNTRY_CONFIG[code].defaultLocale)}
                  className={`flex h-full items-center justify-center rounded-lg border px-3 py-2 text-center text-sm font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-gray-300 bg-white text-gray-800 hover:border-primary hover:text-primary'
                  }`}
                >
                  {COUNTRY_CONFIG[code].name}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="cv-hub-tools" className="space-y-4">
        <h2 id="cv-hub-tools" className="text-xl font-semibold text-brand-dark">
          {ui.hub.toolsHeading}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CV_TOOLS.map((tool) => (
            <li key={tool}>
              <Link
                href={cvToolUrl(ctx.country, tool, ctx.locale)}
                className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary hover:shadow-sm"
              >
                <h3 className="font-semibold text-brand-dark">{ui.tools[tool].name}</h3>
                <p className="mt-2 text-sm text-gray-600">{ui.tools[tool].description}</p>
                <span className="mt-auto pt-4 text-sm font-medium text-primary">{ui.buttons.openTool} →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CvUpgradeNote locale={ctx.locale} />

      <CvAdSlot format="responsive" />

      <section aria-labelledby="cv-hub-more" className="space-y-3">
        <h2 id="cv-hub-more" className="text-xl font-semibold text-brand-dark">
          {ui.hub.resourcesHeading}
        </h2>
        <ul className="flex flex-wrap gap-3 text-sm">
          <li>
            <Link href="/jobs" className="font-medium text-primary hover:underline">
              {ui.hub.jobsLink}
            </Link>
          </li>
          <li>
            <Link href="/tools" className="font-medium text-primary hover:underline">
              {ui.hub.toolsLink}
            </Link>
          </li>
          <li>
            <Link href={cvCreditsUrl()} className="font-medium text-primary hover:underline">
              {ui.hub.creditsLink}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}

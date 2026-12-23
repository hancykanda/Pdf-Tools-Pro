import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvUpgradeNote } from '@/components/cv/CvUpgradeNote';
import { CvHero, CvSectionHeading, CvToolGrid } from '@/components/cv/CvShell';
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
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-14 pt-6 sm:px-6 lg:px-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav />

      <CvHero eyebrow={ui.sectionTitle} title={ui.hub.title}>
        <p className="max-w-3xl text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{ui.hub.intro}</p>
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-[#e8c8d8] sm:text-sm">
          {ctx.detected
            ? fillTemplate(ui.hub.detected, {
                country: countryName,
                language: LOCALE_CONFIG[ctx.locale].nativeLabel,
              })
            : ui.hub.defaultNote}
        </p>
      </CvHero>

      <section aria-labelledby="cv-hub-countries" className="space-y-4">
        <CvSectionHeading id="cv-hub-countries" title={ui.hub.countriesHeading} />
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {CV_COUNTRIES.map((code) => {
            const active = code === ctx.country;
            return (
              <li key={code}>
                <Link
                  href={cvCountryUrl(code, COUNTRY_CONFIG[code].defaultLocale)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-11 cursor-pointer touch-manipulation items-center justify-center rounded-xl border px-3 py-2.5 text-center text-sm font-bold shadow-sm transition ${
                    active
                      ? 'border-[#5c0632] bg-[#5c0632] text-white ring-2 ring-[#c8a45c]/70'
                      : 'border-[#ecd8e1] bg-white text-[#450425] hover:border-[#c8a45c] hover:bg-[#fbf2f5]'
                  }`}
                >
                  {COUNTRY_CONFIG[code].name}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="cv-hub-tools">
        <CvSectionHeading id="cv-hub-tools" title={ui.hub.toolsHeading} />
        <CvToolGrid tools={[...CV_TOOLS]} country={countryName} locale={ctx.locale} ui={ui} hrefFor={(tool) => cvToolUrl(ctx.country, tool, ctx.locale)} />
      </section>

      <CvUpgradeNote locale={ctx.locale} />

      <CvAdSlot format="responsive" />

      <section aria-labelledby="cv-hub-more" className="rounded-2xl border border-[#ecd8e1] bg-white p-5 shadow-sm sm:p-6">
        <CvSectionHeading id="cv-hub-more" title={ui.hub.resourcesHeading} />
        <ul className="flex flex-wrap gap-2.5">
          <li>
            <Link href="/jobs" className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center rounded-full border border-[#dcc3cf] bg-[#fdf9fb] px-4 py-2 text-sm font-semibold text-[#5c0632] transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]">
              {ui.hub.jobsLink}
            </Link>
          </li>
          <li>
            <Link href="/tools" className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center rounded-full border border-[#dcc3cf] bg-[#fdf9fb] px-4 py-2 text-sm font-semibold text-[#5c0632] transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]">
              {ui.hub.toolsLink}
            </Link>
          </li>
          <li>
            <Link href={cvCreditsUrl()} className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center rounded-full border border-[#dcc3cf] bg-[#fdf9fb] px-4 py-2 text-sm font-semibold text-[#5c0632] transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]">
              {ui.hub.creditsLink}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}

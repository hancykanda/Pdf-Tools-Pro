import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { ArrowRight, FileSignature } from 'lucide-react';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { COUNTRY_CONFIG, CV_COUNTRIES, LOCALE_CONFIG, countryFromSlug, type CvLocale } from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import { CV_PREF_COOKIE, readCvPreference } from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import { formalTypesFor } from '@/lib/cv-formal/content';
import { fillIndexCopy, formalUi, localizedCountryName } from '@/lib/cv-formal/ui';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateStaticParams() {
  return CV_COUNTRIES.map((country) => ({ country }));
}

async function requestedLocale(country: string, searchParams: SearchParams): Promise<CvLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country: country as never });
  return ctx.locale;
}

function indexPath(country: string, locale: CvLocale, defaultLocale: CvLocale): string {
  const base = `/cv/${country}/letters`;
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) {
    return pageMetadata({
      title: 'Formal letter templates',
      description: 'Formal letter templates and guides.',
      path: '/cv',
    });
  }
  const config = COUNTRY_CONFIG[country];
  const locale = await requestedLocale(country, await searchParams);
  const ui = formalUi(locale);
  const countryName = localizedCountryName(country, locale);

  const available = (
    await Promise.all(config.locales.map((l) => formalTypesFor(country, l)))
  )
    .map((types, i) => ({ locale: config.locales[i], count: types.length }))
    .filter((row) => row.count > 0)
    .map((row) => row.locale);

  return pageMetadata({
    title: fillIndexCopy(ui.index.title, { country: countryName }),
    description: fillIndexCopy(ui.index.metaDescription, { country: countryName }),
    path: indexPath(country, locale, config.defaultLocale),
    type: 'article',
    locale: locale === 'fr' ? 'fr_FR' : locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: Object.fromEntries(
      available.map((l) => [l, indexPath(country, l, config.defaultLocale)]),
    ),
  });
}

export default async function LettersIndexPage({ params, searchParams }: Props) {
  const { country: slug } = await params;
  const country = countryFromSlug(slug);
  if (!country) notFound();

  const config = COUNTRY_CONFIG[country];
  const locale = await requestedLocale(country, await searchParams);
  const types = await formalTypesFor(country, locale);
  if (types.length === 0) notFound();

  const ui = formalUi(locale);
  const chrome = cvUi(locale);
  const countryName = localizedCountryName(country, locale);
  const basePath = `/cv/${country}/letters`;
  const langSuffix = locale === config.defaultLocale ? '' : `?lang=${locale}`;

  const available = (
    await Promise.all(config.locales.map((l) => formalTypesFor(country, l)))
  )
    .map((row, i) => ({ locale: config.locales[i], count: row.length }))
    .filter((row) => row.count > 0)
    .map((row) => row.locale);

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: countryName, path: `/cv/${country}` },
    { name: ui.links.lettersIndex, path: basePath },
  ];

  const related = [
    { href: `/cv/${country}/application-letter${langSuffix}`, label: ui.links.applicationLetter },
    { href: `/cv/${country}/reference-letter${langSuffix}`, label: ui.links.referenceLetter },
    { href: `/cv/${country}/document-organizer${langSuffix}`, label: ui.links.organizer },
    { href: `/cv/${country}/application-emails${langSuffix}`, label: ui.links.emails },
    { href: `/cv/${country}/checklists${langSuffix}`, label: ui.links.checklists },
    { href: '/jobs', label: ui.links.jobs },
  ];

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <CvBreadcrumbs items={breadcrumbs} />
        <CvToolNav country={country} locale={locale} />

        <header className="mb-8 mt-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#450425]/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c0632]">
            <FileSignature className="h-3.5 w-3.5" />
            {ui.badge}
          </div>
          <h1 className="font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
            {fillIndexCopy(ui.index.title, { country: countryName })}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-600">
            {fillIndexCopy(ui.index.description, { country: countryName })}
          </p>

          {available.length > 1 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span>{ui.labels.availableIn}</span>
              {available.map((loc) => (
                <Link
                  key={loc}
                  href={indexPath(country, loc, config.defaultLocale)}
                  lang={LOCALE_CONFIG[loc].htmlLang}
                  aria-current={loc === locale ? 'page' : undefined}
                  className={`rounded-full border px-3 py-1 ${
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
        </header>

        <CvAdSlot format="responsive" />

        <section aria-labelledby="cv-letters-list" className="mt-8">
          <h2 id="cv-letters-list" className="font-display text-2xl font-bold text-brand-dark">
            {ui.index.heading}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {types.map((entry) => (
              <Link
                key={entry.type}
                href={`/cv/${country}/letters/${entry.type}${langSuffix}`}
                className="group flex h-full flex-col rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-[#450425]"
              >
                <span className="font-semibold text-brand-dark">{entry.title}</span>
                <span className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">
                  {entry.description.slice(0, 150)}
                  {entry.description.length > 150 ? '…' : ''}
                </span>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#450425]">
                  {ui.headings.guide} <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="cv-letters-related" className="mt-12">
          <h2 id="cv-letters-related" className="font-display text-2xl font-bold text-brand-dark">
            {ui.labels.relatedHeading}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="group flex items-center justify-between rounded-lg border border-gray-200 p-4 text-sm font-semibold text-gray-800 transition-colors hover:border-[#450425] hover:bg-[#450425]/5"
              >
                <span>{l.label}</span>
                <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
            <Link
              href={`/cv${langSuffix}`}
              className="group flex items-center justify-between rounded-lg border border-gray-200 p-4 text-sm font-semibold text-gray-800 transition-colors hover:border-[#450425] hover:bg-[#450425]/5"
            >
              <span>{ui.links.hub}</span>
              <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

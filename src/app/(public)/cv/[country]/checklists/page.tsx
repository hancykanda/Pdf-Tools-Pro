import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { ArrowRight, Briefcase, FilePenLine, Inbox, LayoutTemplate, Mail, Send, ShieldCheck } from 'lucide-react';
import {
  COUNTRY_CONFIG,
  LOCALE_CONFIG,
  CV_COUNTRIES,
  countryFromSlug,
  type CvCountry,
  type CvLocale,
} from '@/lib/cv/countries';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import {
  CV_PREF_COOKIE,
  cvCountryPath,
  cvCountryUrl,
  cvHreflangMap,
  cvToolUrl,
  readCvPreference,
} from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvHero } from '@/components/cv/CvShell';
import {
  publishedPortalsForCountry,
  resolveChecklistIndexCopy,
  resolvePortalChecklist,
} from '@/lib/cv-checklists/content';

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
};

const FORMAL_LETTER_LABEL: Record<CvLocale, string> = {
  en: 'Formal letter templates',
  sw: 'Mifano ya barua rasmi',
  fr: 'Modèles de lettres formelles',
};

const APPLICATION_EMAIL_LABEL: Record<CvLocale, string> = {
  en: 'Job application email templates',
  sw: 'Mifano ya barua pepe za maombi',
  fr: "Modèles d’e-mail de candidature",
};

function indexPath(country: CvCountry, locale: CvLocale, defaultLocale: CvLocale) {
  const base = cvCountryPath(country) + '/checklists';
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

function ogLocaleFor(country: CvCountry, locale: CvLocale): string {
  if (locale === 'fr') return 'fr_FR';
  if (locale === 'sw') {
    if (country === 'ke') return 'sw_KE';
    if (country === 'ug') return 'sw_UG';
    return 'sw_TZ';
  }
  return 'en_US';
}

async function requestedLocale(country: CvCountry, searchParams: SearchParams): Promise<CvLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

export async function generateStaticParams(): Promise<{ country: string }[]> {
  try {
    const checks = await Promise.all(CV_COUNTRIES.map((country) => publishedPortalsForCountry(country)));
    return CV_COUNTRIES.filter((_, index) => checks[index].length > 0).map((country) => ({ country }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: countrySlug } = await params;
  const country = countryFromSlug(countrySlug);
  if (!country) {
    return pageMetadata({
      title: 'Portal checklists',
      description: 'Verified document checklists for official application portals.',
      path: '/cv',
    });
  }

  const sp = await searchParams;
  const requested = await requestedLocale(country, sp);
  const resolved = await resolveChecklistIndexCopy(country, requested);
  if (!resolved) {
    return pageMetadata({
      title: 'Portal checklists',
      description: 'Verified document checklists for official application portals.',
      path: cvCountryPath(country),
    });
  }

  const { copy, locale } = resolved;
  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  const available: CvLocale[] = [];
  for (const candidate of COUNTRY_CONFIG[country].locales) {
    if (await resolveChecklistIndexCopy(country, candidate)) available.push(candidate);
  }
  const languages = cvHreflangMap(
    (loc) => indexPath(country, loc, defaultLocale),
    available.length > 0 ? available : [defaultLocale],
  );

  return pageMetadata({
    title: copy.title,
    description: copy.seoDescription,
    path: indexPath(country, locale, defaultLocale),
    type: 'article',
    locale: ogLocaleFor(country, locale),
    languages: { ...languages, 'x-default': indexPath(country, defaultLocale, defaultLocale) },
  });
}

export default async function ChecklistsIndexPage({ params, searchParams }: Props) {
  const { country: countrySlug } = await params;
  const country = countryFromSlug(countrySlug);
  if (!country) notFound();

  const sp = await searchParams;
  const requested = await requestedLocale(country, sp);
  const index = await resolveChecklistIndexCopy(country, requested);
  const portals = await publishedPortalsForCountry(country);
  if (!index || portals.length === 0) notFound();

  const { copy, locale } = index;
  const config = COUNTRY_CONFIG[country];
  const defaultLocale = config.defaultLocale;
  const chrome = cvUi(locale);
  const canonicalPath = indexPath(country, locale, defaultLocale);

  const cards = (
    await Promise.all(portals.map((meta) => resolvePortalChecklist(country, meta.slug, locale)))
  ).flatMap((resolved) => (resolved ? [resolved] : []));

  const available: CvLocale[] = [];
  for (const candidate of COUNTRY_CONFIG[country].locales) {
    if (await resolveChecklistIndexCopy(country, candidate)) available.push(candidate);
  }

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: config.name, path: cvCountryUrl(country, locale) },
    { name: copy.title, path: canonicalPath },
  ];

  const relatedLinks = [
    {
      href: cvToolUrl(country, 'application-letter', locale),
      label: chrome.tools['application-letter'].name,
      icon: Mail,
    },
    {
      href: `${cvCountryPath(country)}/letters/resignation${locale === defaultLocale ? '' : `?lang=${locale}`}`,
      label: FORMAL_LETTER_LABEL[locale],
      icon: FilePenLine,
    },
    {
      href: `${cvCountryPath(country)}/application-emails/teacher${locale === defaultLocale ? '' : `?lang=${locale}`}`,
      label: APPLICATION_EMAIL_LABEL[locale],
      icon: Send,
    },
    {
      href: cvToolUrl(country, 'document-organizer', locale),
      label: chrome.tools['document-organizer'].name,
      icon: Inbox,
    },
    {
      href: cvToolUrl(country, 'cv-checker', locale),
      label: chrome.tools['cv-checker'].name,
      icon: ShieldCheck,
    },
    {
      href: `/cv${locale === defaultLocale ? '' : `?lang=${locale}`}`,
      label: chrome.sectionTitle,
      icon: LayoutTemplate,
    },
    {
      href: `/jobs${locale === defaultLocale ? '' : `?lang=${locale}`}`,
      label: chrome.hub.jobsLink,
      icon: Briefcase,
    },
  ];

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} />

      <CvHero eyebrow={chrome.sectionTitle} title={copy.title}>
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{copy.intro}</p>
        {available.length > 1 && (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-[#f5e3ec]">
            <span>{chrome.switcher.language}:</span>
            {available.map((loc) => (
              <Link
                key={loc}
                href={indexPath(country, loc, defaultLocale)}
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
            ))}
          </p>
        )}
      </CvHero>

      <section aria-labelledby="portals-heading" className="space-y-4">
        <h2 id="portals-heading" className="text-2xl font-semibold text-brand-dark">
          {copy.portalsHeading}
        </h2>
        <ul className="space-y-4">
          {cards.map((card) => (
            <li key={card.meta.slug}>
              <Link
                href={`${cvCountryPath(country)}/checklists/${card.meta.slug}${
                  locale === defaultLocale ? '' : `?lang=${locale}`
                }`}
                className="block rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="text-lg font-semibold text-brand-dark">{card.file.name}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                </span>
                <span className="mt-2 block text-sm font-semibold text-primary">
                  {card.copy.title}
                </span>
                <span className="mt-2 block text-sm leading-relaxed text-gray-600">
                  {card.copy.seoDescription}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CvAdSlot format="responsive" />

      <section aria-labelledby="checklists-related-heading" className="space-y-4">
        <h2 id="checklists-related-heading" className="text-2xl font-semibold text-brand-dark">
          {chrome.hub.toolsHeading}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {relatedLinks.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex h-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-brand-dark">
                    {link.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}

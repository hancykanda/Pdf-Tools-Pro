import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  FilePenLine,
  FileText,
  Inbox,
  LayoutTemplate,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  COUNTRY_CONFIG,
  LOCALE_CONFIG,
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
import { cvFaqSchema, cvHowToSchema, cvJsonLd } from '@/lib/cv/schema';
import { pageMetadata } from '@/lib/seo';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { PortalChecklist } from '@/components/cv/checklists/PortalChecklist';
import { listPortalChecklistCombos, resolvePortalChecklist } from '@/lib/cv-checklists/content';
import { PORTAL_META, portalMeta, type PortalSlug } from '@/lib/cv-checklists/portals';

type SearchParams = Record<string, string | string[] | undefined>;

type Props = {
  params: Promise<{ country: string; portal: string }>;
  searchParams: Promise<SearchParams>;
};

/** Labels for Phase-2 routes owned by other modules (formal letters, application emails). */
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

function pagePath(country: CvCountry, portal: string, locale: CvLocale, defaultLocale: CvLocale) {
  const base = `${cvCountryPath(country)}/checklists/${portal}`;
  return locale === defaultLocale ? base : `${base}?lang=${locale}`;
}

function withLang(path: string, locale: CvLocale, defaultLocale: CvLocale) {
  return locale === defaultLocale ? path : `${path}?lang=${locale}`;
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

export async function generateStaticParams(): Promise<{ country: string; portal: string }[]> {
  try {
    return await listPortalChecklistCombos();
  } catch {
    return [];
  }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { country: countrySlug, portal } = await params;
  const country = countryFromSlug(countrySlug);
  const meta = portalMeta(portal);
  if (!country || !meta || meta.country !== country) {
    return pageMetadata({
      title: 'Portal checklist',
      description: 'Verified document checklist for an official application portal.',
      path: `/cv/${countrySlug}/checklists`,
    });
  }

  const sp = await searchParams;
  const requested = await requestedLocale(country, sp);
  const resolved = await resolvePortalChecklist(country, portal, requested);
  if (!resolved) {
    return pageMetadata({
      title: 'Portal checklist',
      description: 'Verified document checklist for an official application portal.',
      path: `${cvCountryPath(country)}/checklists`,
    });
  }

  const { copy, locale, available } = resolved;
  const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
  const languages = cvHreflangMap(
    (loc) => pagePath(country, portal, loc, defaultLocale),
    available,
  );

  return pageMetadata({
    title: copy.title,
    description: copy.seoDescription,
    path: pagePath(country, portal, locale, defaultLocale),
    type: 'article',
    locale: ogLocaleFor(country, locale),
    languages: { ...languages, 'x-default': pagePath(country, portal, defaultLocale, defaultLocale) },
  });
}

export default async function PortalChecklistPage({ params, searchParams }: Props) {
  const { country: countrySlug, portal: portalSlug } = await params;
  const country = countryFromSlug(countrySlug);
  const meta = portalMeta(portalSlug);
  if (!country || !meta || meta.country !== country) notFound();

  const sp = await searchParams;
  const requested = await requestedLocale(country, sp);
  const resolved = await resolvePortalChecklist(country, portalSlug, requested);
  if (!resolved) notFound();

  const { file, copy, locale, available } = resolved;
  const config = COUNTRY_CONFIG[country];
  const defaultLocale = config.defaultLocale;
  const chrome = cvUi(locale);
  const canonicalPath = pagePath(country, portalSlug, locale, defaultLocale);

  const entries = file.items.map((item) => ({
    id: item.id,
    section: item.section,
    required: item.required,
    label: item.label[locale] ?? '',
    help: item.help[locale] ?? '',
    sourceUrl: item.sourceUrl,
    lastVerified: item.lastVerified,
  }));

  const ui = {
    checklistHeading: copy.checklistHeading,
    progressLabel: copy.progressLabel,
    resetLabel: copy.resetLabel,
    allDoneLabel: copy.allDoneLabel,
    requiredLabel: copy.requiredLabel,
    recommendedLabel: copy.recommendedLabel,
    sourceLabel: copy.sourceLabel,
    verifiedLabel: copy.verifiedLabel,
    openPortalLabel: copy.openPortalLabel,
    sections: copy.sections,
  };

  const faqs = copy.faqs
    .map((faq) => ({ question: faq.q, answer: faq.a }))
    .filter((faq) => faq.question && faq.answer);

  const howToSteps = copy.howToSteps.map((step, index) => ({
    name: `${index + 1}. ${step}`,
    text: step,
  }));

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
      icon: FileText,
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
      href: cvToolUrl(country, 'reference-letter', locale),
      label: chrome.tools['reference-letter'].name,
      icon: FilePenLine,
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

  const otherPortals = Object.values(PORTAL_META).filter(
    (other) => other.country === country && other.slug !== (portalSlug as PortalSlug),
  );

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} />

      <header className="space-y-3">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {file.name} · {config.name}
        </p>
        <h1 className="text-3xl font-bold text-brand-dark">{copy.title}</h1>
        <p className="whitespace-pre-line text-gray-700">{copy.intro}</p>
        <p className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm text-gray-700">
          {copy.accuracyNote}
        </p>
        {available.length > 1 && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{chrome.switcher.language}:</span>
            {available.map((loc) => {
              const target = pagePath(country, portalSlug, loc, defaultLocale);
              return (
                <Link
                  key={loc}
                  href={target}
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
              );
            })}
          </p>
        )}
      </header>

      {/* Interactive checklist = tool: never render an ad inside this block. */}
      <PortalChecklist
        portal={portalSlug}
        locale={locale}
        ui={ui}
        items={entries}
        officialName={file.name}
        officialUrl={file.officialUrl}
      />

      <section aria-labelledby="checklist-howto-heading" className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 id="checklist-howto-heading" className="text-xl font-semibold text-brand-dark">
          {copy.howToHeading}
        </h2>
        <ol className="mt-4 space-y-3">
          {howToSteps.map((step) => (
            <li key={step.text} className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {step.name.split('.')[0]}
              </span>
              <span className="text-sm leading-relaxed text-gray-700">{step.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="checklist-faq-heading" className="space-y-4">
        <h2 id="checklist-faq-heading" className="text-2xl font-semibold text-brand-dark">
          {copy.faqHeading}
        </h2>
        <div className="space-y-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="rounded-xl border border-gray-200 bg-white p-4">
              <summary className="cursor-pointer font-semibold text-brand-dark">{faq.question}</summary>
              <p className="mt-2 leading-relaxed text-gray-700">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Guide content around the tool: the only ad slot on this page. */}
      <CvAdSlot format="responsive" />

      <section aria-labelledby="checklist-related-heading" className="space-y-4">
        <h2 id="checklist-related-heading" className="text-2xl font-semibold text-brand-dark">
          {copy.relatedHeading}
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

        {otherPortals.length > 0 && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{chrome.sectionTitle}:</span>
            {otherPortals.map((other) => (
              <Link
                key={other.slug}
                href={withLang(
                  `${cvCountryPath(country)}/checklists/${other.slug}`,
                  locale,
                  defaultLocale,
                )}
                className="rounded-full border border-gray-300 px-3 py-1 font-medium text-primary hover:border-primary"
              >
                {other.name}
              </Link>
            ))}
            <Link
              href={withLang(`${cvCountryPath(country)}/checklists`, locale, defaultLocale)}
              className="font-medium text-primary hover:underline"
            >
              →
            </Link>
          </p>
        )}
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(cvFaqSchema(faqs)) }}
      />
      {howToSteps.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: cvJsonLd(
              cvHowToSchema(howToSteps, { name: copy.title, description: copy.seoDescription }),
            ),
          }}
        />
      )}
    </main>
  );
}

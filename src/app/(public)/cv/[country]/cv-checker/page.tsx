import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  FilePenLine,
  LayoutTemplate,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  COUNTRY_CONFIG,
  CV_COUNTRIES,
  defaultLocaleFor,
  isCvCountry,
  pickLocale,
  type CvCountry,
  type CvLocale,
} from '@/lib/cv/countries';
import {
  availableLocalesFor,
  hasCvContent,
  loadCvJson,
} from '@/lib/cv/content';
import { localeFile } from '@/lib/cv/locales';
import { cvCountryUrl, cvHreflangMap, cvToolUrl } from '@/lib/cv/urls';
import {
  cvFaqSchema,
  cvHowToSchema,
  cvJsonLd,
} from '@/lib/cv/schema';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import CvCheckerClient from '@/components/cv/checker/CvCheckerClient';
import type { CvChecklist } from '@/lib/cv-checker/engine';
import { pageMetadata } from '@/lib/seo';

interface PageParams {
  country: string;
}

interface PageSearchParams {
  lang?: string | string[];
}

interface ResolvedPage {
  country: CvCountry;
  locale: CvLocale;
  checklist: CvChecklist;
}

function firstLang(lang: string | string[] | undefined): string | undefined {
  return Array.isArray(lang) ? lang[0] : lang;
}

async function resolvePage(
  countryParam: string,
  lang?: string | string[],
): Promise<ResolvedPage | null> {
  if (!isCvCountry(countryParam)) return null;
  const country = countryParam;
  const requested = pickLocale(country, firstLang(lang));
  const candidates: CvLocale[] = Array.from(
    new Set<CvLocale>([requested, defaultLocaleFor(country)]),
  );
  for (const locale of candidates) {
    const checklist = await loadCvJson<CvChecklist>(`checklist/${country}/${locale}.json`);
    if (checklist) return { country, locale, checklist };
  }
  return null;
}

export async function generateStaticParams(): Promise<PageParams[]> {
  const checks = await Promise.all(
    CV_COUNTRIES.map((country) =>
      hasCvContent(country, defaultLocaleFor(country), 'checklist'),
    ),
  );
  return CV_COUNTRIES.filter((_, index) => checks[index]).map((country) => ({ country }));
}

function localizedHreflangs(
  country: CvCountry,
  available: CvLocale[],
): Record<string, string> {
  const defaultLocale = defaultLocaleFor(country);
  const basePath = cvToolUrl(country, 'cv-checker');
  const locales = available.length > 0 ? available : [defaultLocale];
  const map = cvHreflangMap(
    (loc) => (loc === defaultLocale ? basePath : cvToolUrl(country, 'cv-checker', loc)),
    locales,
  );
  return { ...map, 'x-default': basePath };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}): Promise<Metadata> {
  const { country: countryParam } = await params;
  const sp = await searchParams;
  const resolved = await resolvePage(countryParam, sp?.lang);
  if (!resolved) {
    return pageMetadata({
      title: 'CV Checker',
      description: 'Rule-based CV checker with country-specific tips.',
      path: `/cv/${countryParam}/cv-checker`,
    });
  }
  const { country, locale, checklist } = resolved;
  const defaultLocale = defaultLocaleFor(country);
  const available = await availableLocalesFor(country, 'checklist');
  const basePath = cvToolUrl(country, 'cv-checker');
  const canonicalPath =
    locale === defaultLocale ? basePath : cvToolUrl(country, 'cv-checker', locale);
  const ogLocale =
    locale === 'sw' ? 'sw_KE' : locale === 'fr' ? 'fr_FR' : 'en_US';

  return pageMetadata({
    title: checklist.title,
    description: checklist.seoDescription,
    path: canonicalPath,
    locale: ogLocale,
    languages: localizedHreflangs(country, available),
  });
}

export default async function CvCheckerPage({
  params,
  searchParams,
}: {
  params: Promise<PageParams>;
  searchParams: Promise<PageSearchParams>;
}) {
  const { country: countryParam } = await params;
  const sp = await searchParams;
  const resolved = await resolvePage(countryParam, sp?.lang);
  if (!resolved) notFound();

  const { country, locale, checklist } = resolved;
  const config = COUNTRY_CONFIG[country];
  const localeUi = localeFile(locale).ui;
  const ui = checklist.ui ?? {};
  const defaultLocale = defaultLocaleFor(country);
  const langSuffix = locale === defaultLocale ? '' : `?lang=${locale}`;

  const basePath = cvToolUrl(country, 'cv-checker');
  const canonicalPath =
    locale === defaultLocale ? basePath : cvToolUrl(country, 'cv-checker', locale);
  const builderUrl = cvToolUrl(country, 'cv-builder', locale);
  const letterUrl = cvToolUrl(country, 'application-letter', locale);
  const templatesUrl = `/cv/${country}/templates${langSuffix}`;

  const faqs = (checklist.faq ?? []).map((item) => ({
    question: item.question ?? item.q ?? '',
    answer: item.answer ?? item.a ?? '',
  })).filter((item) => item.question && item.answer);
  const howToSteps = (checklist.howToSteps ?? []).map((step, index) => ({
    name: `${index + 1}. ${step}`,
    text: step,
  }));

  const relatedLinks = [
    {
      href: builderUrl,
      label: ui.builderLink ?? localeUi.tools['cv-builder'].name,
      icon: FilePenLine,
      primary: true,
    },
    {
      href: templatesUrl,
      label: ui.templatesLink ?? localeUi.tools['cv-builder'].name,
      icon: LayoutTemplate,
      primary: false,
    },
    {
      href: letterUrl,
      label: ui.letterLink ?? localeUi.tools['application-letter'].name,
      icon: Mail,
      primary: false,
    },
    {
      href: '/jobs',
      label: ui.jobsLink ?? localeUi.hub.jobsLink,
      icon: Briefcase,
      primary: false,
    },
  ];

  const breadcrumbItems = [
    { name: localeUi.breadcrumbHome, path: '/' },
    { name: config.name, path: cvCountryUrl(country, locale) },
    { name: localeUi.tools['cv-checker'].name, path: canonicalPath },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <CvBreadcrumbs items={breadcrumbItems} label={localeUi.toolNav.label} />

      <header className="mt-5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#fbf2f5] px-3 py-1 text-xs font-semibold text-[#5c0632]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {localeUi.tools['cv-checker'].name} · {config.name}
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight text-[#2a0a1a] sm:text-4xl">
          {checklist.title}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#6d4b5c] sm:text-base">
          {checklist.intro}
        </p>
      </header>

      <div className="mt-6">
        <CvToolNav />
      </div>

      <div className="mt-6">
        <CvCheckerClient
          country={country}
          locale={locale}
          checklist={checklist}
          builderUrl={builderUrl}
          letterUrl={letterUrl}
        />
      </div>

      <section className="mt-10" aria-labelledby="cv-related-heading">
        <h2
          id="cv-related-heading"
          className="font-display text-xl font-bold text-[#2a0a1a]"
        >
          {ui.relatedHeading ?? ''}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`group flex items-center gap-3 rounded-2xl border p-4 text-sm font-semibold transition ${
                  link.primary
                    ? 'border-[#5c0632] bg-[#5c0632] text-white hover:bg-[#450425]'
                    : 'border-[#ecd8e1] bg-white text-[#2a0a1a] hover:border-[#5c0632]/40 hover:bg-[#fbf2f5]'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    link.primary
                      ? 'bg-white/15 text-white'
                      : 'bg-[#fbf2f5] text-[#5c0632]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 leading-snug">{link.label}</span>
                <ArrowRight
                  className={`h-4 w-4 shrink-0 transition group-hover:translate-x-0.5 ${
                    link.primary ? 'text-white' : 'text-[#5c0632]'
                  }`}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {howToSteps.length > 0 && (
          <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold text-[#2a0a1a]">
              {ui.howToHeading ?? ''}
            </h2>
            <ol className="mt-4 space-y-3">
              {howToSteps.map((step, index) => (
                <li key={step.text} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5c0632]/10 text-xs font-bold text-[#5c0632]">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-[#6d4b5c]">{step.text}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold text-[#2a0a1a]">
              {ui.faqHeading ?? ''}
            </h2>
            <div className="mt-4 divide-y divide-[#f3e6ec]">
              {faqs.map((faq) => (
                <details key={faq.question} className="group py-3 first:pt-0 last:pb-0">
                  <summary className="cursor-pointer list-none text-sm font-semibold text-[#2a0a1a] marker:content-none [&::-webkit-details-marker]:hidden">
                    <span className="flex items-start justify-between gap-3">
                      {faq.question}
                      <span
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-lg leading-none text-[#5c0632] transition group-open:rotate-45"
                      >
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-[#6d4b5c]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(cvFaqSchema(faqs)) }}
      />
      {howToSteps.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: cvJsonLd(
              cvHowToSchema(howToSteps, {
                name: checklist.title,
                description: checklist.seoDescription,
              }),
            ),
          }}
        />
      )}
    </div>
  );
}

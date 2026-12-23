import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Briefcase,
  Camera,
  FileImage,
  FileStack,
  FileType2,
  LayoutTemplate,
  ListOrdered,
  Merge,
  Minimize2,
  Wrench,
} from 'lucide-react';
import { COUNTRY_CONFIG, CV_COUNTRIES, defaultLocaleFor, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { cvCountryUrl, cvHreflangMap, cvToolUrl } from '@/lib/cv/urls';
import { localeFile } from '@/lib/cv/locales';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { pageMetadata } from '@/lib/seo';
import { resolveToolCopy } from '@/components/cv/files/tools-copy';
import { FaqSection, GuideSection, ToolHeader } from '@/components/cv/files/ToolPageParts';
import CvToPdfTool from '@/components/cv/files/CvToPdfTool';

const TOOL = 'cv-to-pdf' as const;

async function resolve(countryParam: string, lang: string | string[] | undefined) {
  return resolveToolCopy(countryParam, lang, 'cvToPdf');
}

export async function generateStaticParams(): Promise<{ country: string }[]> {
  const checks = await Promise.all(
    CV_COUNTRIES.map((country) => resolve(country, undefined)),
  );
  return CV_COUNTRIES.filter((_, index) => checks[index] !== null).map((country) => ({ country }));
}

function hreflangs(country: CvCountry, available: CvLocale[]): Record<string, string> {
  const defaultLocale = defaultLocaleFor(country);
  const basePath = cvToolUrl(country, TOOL);
  const locales = available.length > 0 ? available : [defaultLocale];
  return {
    ...cvHreflangMap(
      (locale) => (locale === defaultLocale ? basePath : cvToolUrl(country, TOOL, locale)),
      locales,
    ),
    'x-default': basePath,
  };
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}): Promise<Metadata> {
  const { country: countryParam } = await params;
  const sp = await searchParams;
  const resolved = await resolve(countryParam, sp?.lang);

  if (!resolved) {
    return pageMetadata({
      title: 'CV to PDF',
      description: 'Turn your CV and application documents into clean, portal-ready PDFs.',
      path: `/cv/${countryParam}/${TOOL}`,
    });
  }

  const { country, locale, section, availableLocales } = resolved;
  const canonical =
    locale === defaultLocaleFor(country)
      ? cvToolUrl(country, TOOL)
      : cvToolUrl(country, TOOL, locale);
  const ogLocale = locale === 'sw' ? 'sw_KE' : locale === 'fr' ? 'fr_FR' : 'en_US';

  return pageMetadata({
    title: section.title,
    description: section.description,
    path: canonical,
    locale: ogLocale,
    languages: hreflangs(country, availableLocales),
  });
}

interface Card {
  href: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  primary?: boolean;
}

export default async function CvToPdfHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { country: countryParam } = await params;
  const sp = await searchParams;
  const resolved = await resolve(countryParam, sp?.lang);
  if (!resolved) notFound();

  const { country, locale, section } = resolved;
  const config = COUNTRY_CONFIG[country];
  const localeUi = localeFile(locale).ui;
  const ui = section.ui ?? {};

  const canonical =
    locale === defaultLocaleFor(country)
      ? cvToolUrl(country, TOOL)
      : cvToolUrl(country, TOOL, locale);

  const breadcrumbItems = [
    { name: localeUi.breadcrumbHome, path: '/' },
    { name: localeUi.sectionTitle, path: '/cv' },
    { name: config.name, path: cvCountryUrl(country, locale) },
    { name: localeUi.tools[TOOL].name, path: canonical },
  ];

  // CV-suite tools first (localized names), then the free /tools hub utilities.
  const builderCards: Card[] = [
    {
      href: cvToolUrl(country, 'cv-builder', locale),
      label: localeUi.tools['cv-builder'].name,
      description: localeUi.tools['cv-builder'].description,
      icon: LayoutTemplate,
      primary: true,
    },
    {
      href: cvToolUrl(country, 'passport-photo', locale),
      label: localeUi.tools['passport-photo'].name,
      description: localeUi.tools['passport-photo'].description,
      icon: Camera,
    },
    {
      href: cvToolUrl(country, 'document-organizer', locale),
      label: localeUi.tools['document-organizer'].name,
      description: localeUi.tools['document-organizer'].description,
      icon: FileStack,
    },
  ];

  const pdfCards: Card[] = [
    {
      href: '/tools/merge',
      label: 'Merge PDF',
      description: ui.mergeHint ?? 'Combine several PDF files into one document.',
      icon: Merge,
    },
    {
      href: '/tools/compress',
      label: 'Compress PDF',
      description: ui.compressHint ?? 'Shrink a PDF to fit any portal upload limit.',
      icon: Minimize2,
    },
    {
      href: '/tools/jpg-to-pdf',
      label: 'JPG to PDF',
      description: ui.jpgHint ?? 'Turn certificate scans and photos into PDF pages.',
      icon: FileImage,
    },
    {
      href: '/tools/organize-pdf',
      label: 'Organize PDF',
      description: ui.organizeHint ?? 'Reorder, rotate or delete pages visually.',
      icon: ListOrdered,
    },
    {
      href: '/tools/word-to-pdf',
      label: 'Word to PDF',
      description: ui.wordHint ?? 'Convert a DOCX CV or letter into a PDF.',
      icon: FileType2,
    },
  ];

  const resourceLinks = [
    { href: '/jobs', label: localeUi.hub.jobsLink, icon: Briefcase },
    { href: '/tools', label: localeUi.hub.toolsLink, icon: Wrench },
  ];

  const renderCard = (card: Card) => {
    const Icon = card.icon;
    return (
      <Link
        key={card.href}
        href={card.href}
        className={`group flex items-start gap-3 rounded-2xl border p-4 text-sm transition ${
          card.primary
            ? 'border-[#5c0632] bg-[#5c0632] text-white hover:bg-[#450425]'
            : 'border-[#ecd8e1] bg-white text-[#2a0a1a] hover:border-[#5c0632]/40 hover:bg-[#fbf2f5]'
        }`}
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            card.primary ? 'bg-white/15 text-white' : 'bg-[#fbf2f5] text-[#5c0632]'
          }`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{card.label}</span>
          <span
            className={`mt-1 block text-xs leading-relaxed font-normal ${
              card.primary ? 'text-white/80' : 'text-[#6d4b5c]'
            }`}
          >
            {card.description}
          </span>
        </span>
        <ArrowRight
          className={`mt-1 h-4 w-4 shrink-0 transition group-hover:translate-x-0.5 ${
            card.primary ? 'text-white' : 'text-[#5c0632]'
          }`}
          aria-hidden="true"
        />
      </Link>
    );
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <CvBreadcrumbs items={breadcrumbItems} label={localeUi.toolNav.label} />

      <ToolHeader
        badge={`${localeUi.tools[TOOL].name} · ${config.name}`}
        badgeIcon={FileStack}
        heading={section.heading}
        intro={section.intro}
      />

      <CvToolNav />

      <CvToPdfTool country={country} locale={locale} ui={ui} />

      <CvAdSlot format="banner" />

      <section aria-label={ui.builderHeading ?? 'Build and export'}>
        <h2 className="font-display text-xl font-bold text-[#2a0a1a]">
          {ui.builderHeading ?? 'Build and export'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{builderCards.map(renderCard)}</div>
      </section>

      <section aria-label={ui.toolsHeading ?? 'PDF tools'}>
        <h2 className="font-display text-xl font-bold text-[#2a0a1a]">
          {ui.toolsHeading ?? 'PDF tools'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{pdfCards.map(renderCard)}</div>
      </section>

      <GuideSection
        heading={ui.guideHeading ?? 'The complete application workflow'}
        body={section.guide}
      />

      <FaqSection
        heading={ui.faqHeading ?? 'Frequently asked questions'}
        faqs={section.faqs}
      />

      <section aria-label={ui.moreHeading ?? 'More from ZevPdf'} className="rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#2a0a1a]">
          {ui.moreHeading ?? 'More from ZevPdf'}
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {resourceLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex items-center gap-2 rounded-full border border-[#ecd8e1] px-4 py-2 text-sm font-semibold text-[#2a0a1a] transition hover:border-[#5c0632]/40 hover:bg-[#fbf2f5]"
              >
                <Icon className="h-4 w-4 text-[#5c0632]" aria-hidden="true" />
                {link.label}
              </Link>
            );
          })}
        </div>
      </section>

      <CvAdSlot format="responsive" />
    </div>
  );
}

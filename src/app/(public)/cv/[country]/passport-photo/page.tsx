import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Briefcase, Camera, FileStack, LayoutTemplate, Wrench } from 'lucide-react';
import {
  COUNTRY_CONFIG,
  CV_COUNTRIES,
  defaultLocaleFor,
  type CvCountry,
  type CvLocale,
} from '@/lib/cv/countries';
import { cvCountryUrl, cvHreflangMap, cvToolUrl } from '@/lib/cv/urls';
import { localeFile } from '@/lib/cv/locales';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { pageMetadata } from '@/lib/seo';
import { resolveToolCopy } from '@/components/cv/files/tools-copy';
import type { PhotoPreset } from '@/components/cv/files/types';
import PhotoResizer from '@/components/cv/files/PhotoResizer';
import {
  FaqSection,
  GuideSection,
  HowToSteps,
  RelatedLinks,
  ToolHeader,
} from '@/components/cv/files/ToolPageParts';

const TOOL = 'passport-photo' as const;
const GUIDE_DEFAULT_HEADING = 'How it works';
const FAQ_DEFAULT_HEADING = 'Frequently asked questions';
const GUIDE_DEFAULT_TITLE = 'Guide';
const RELATED_DEFAULT = 'Next steps';

/** mm→px fallback mirrors the API so the spec panel never shows 0. */
function mmToPx(mm: number): number {
  return Math.round((mm / 25.4) * 300);
}

async function resolve(countryParam: string, lang: string | string[] | undefined) {
  return resolveToolCopy(countryParam, lang, 'photo');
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
      title: 'Passport & CV Photo Resizer',
      description: 'Resize a photo to the passport and CV standard for your country.',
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

export default async function PassportPhotoPage({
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

  const presets: PhotoPreset[] = CV_COUNTRIES.map((code) => {
    const c = COUNTRY_CONFIG[code];
    return {
      code,
      name: c.name,
      label: c.photoSize.label,
      widthPx: c.photoSize.widthPx || mmToPx(c.photoSize.widthMm),
      heightPx: c.photoSize.heightPx || mmToPx(c.photoSize.heightMm),
      widthMm: c.photoSize.widthMm,
      heightMm: c.photoSize.heightMm,
      background: c.photoSize.background,
    };
  });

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

  const relatedLinks = [
    {
      href: cvToolUrl(country, 'cv-builder', locale),
      label: ui.builderLink ?? localeUi.tools['cv-builder'].name,
      icon: LayoutTemplate,
      primary: true,
    },
    {
      href: cvToolUrl(country, 'document-organizer', locale),
      label: ui.organizerLink ?? localeUi.tools['document-organizer'].name,
      icon: FileStack,
      primary: false,
    },
    {
      href: '/tools',
      label: ui.toolsLink ?? localeUi.hub.toolsLink,
      icon: Wrench,
      primary: false,
    },
    {
      href: '/jobs',
      label: ui.jobsLink ?? localeUi.hub.jobsLink,
      icon: Briefcase,
      primary: false,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <CvBreadcrumbs items={breadcrumbItems} label={localeUi.toolNav.label} />

      <ToolHeader
        badge={`${localeUi.tools[TOOL].name} · ${config.name}`}
        badgeIcon={Camera}
        heading={section.heading}
        intro={section.intro}
      />

      <CvToolNav />

      <PhotoResizer
        presets={presets}
        defaultPreset={country}
        countryName={config.name}
        portal={{
          name: config.portal.name,
          maxUploadMb: config.portal.maxUploadMb,
          note: config.portal.note,
        }}
        photoNote={config.cv.photoNote}
        ui={ui}
      />

      {section.howTo && section.howTo.length > 0 && (
        <HowToSteps
          heading={ui.howToHeading ?? GUIDE_DEFAULT_HEADING}
          steps={section.howTo}
        />
      )}

      <GuideSection heading={ui.guideHeading ?? GUIDE_DEFAULT_TITLE} body={section.guide} />

      <FaqSection heading={ui.faqHeading ?? FAQ_DEFAULT_HEADING} faqs={section.faqs} />

      <RelatedLinks heading={ui.relatedHeading ?? RELATED_DEFAULT} links={relatedLinks} />
    </div>
  );
}

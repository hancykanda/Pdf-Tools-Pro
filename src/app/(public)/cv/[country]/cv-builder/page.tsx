import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import {
  CV_COUNTRIES,
  COUNTRY_CONFIG,
  pickLocale,
  type CvCountry,
} from '@/lib/cv/countries';
import { cvToolUrl } from '@/lib/cv/urls';
import { cvIsPremium } from '@/lib/cv/premium';
import { loadCvJson } from '@/lib/cv/content';
import { cvHowToSchema, cvJsonLd } from '@/lib/cv/schema';
import { listTemplateMeta } from '@/lib/cv-templates';
import type { TemplateIndex, TemplateIndexEntry } from '@/lib/cv-templates/content-types';
import type { CvPaper } from '@/lib/cv-templates/types';
import { builderStrings } from '@/lib/cv-templates/builder-strings';
import CvBuilderClient from '@/components/cv/builder/CvBuilderClient';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ lang?: string; locale?: string; template?: string; data?: string }>;
}

function resolveCountry(raw: string): CvCountry {
  if (!CV_COUNTRIES.includes(raw as CvCountry)) notFound();
  return raw as CvCountry;
}

/** Builder is an editor screen: never indexable, never ad-supported. */
export async function generateMetadata({ params, searchParams }: RouteParams): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = resolveCountry(rawCountry);
  const search = await searchParams;
  const locale = pickLocale(country, search.lang ?? search.locale);
  const s = builderStrings(locale);
  const base = pageMetadata({
    title: `${s.title} — ${COUNTRY_CONFIG[country].name}`,
    description: s.subtitle,
    path: cvToolUrl(country, 'cv-builder', locale),
  });
  return { ...base, robots: { index: false, follow: false } };
}

export default async function CvBuilderPage({ params, searchParams }: RouteParams) {
  const { country: rawCountry } = await params;
  const country = resolveCountry(rawCountry);
  const search = await searchParams;
  const locale = pickLocale(country, search.lang ?? search.locale);
  const config = COUNTRY_CONFIG[country];
  const s = builderStrings(locale);

  const index = await loadCvJson<TemplateIndex>('templates/index.json');
  const templates: TemplateIndexEntry[] =
    index?.templates ??
    listTemplateMeta().map((meta) => ({
      slug: meta.slug,
      premium: meta.premium,
      atsFriendly: meta.atsFriendly,
      photo: meta.photo,
      twoColumn: meta.twoColumn,
      roles: meta.roles,
      name: { en: meta.name, sw: meta.name, fr: meta.name },
      description: { en: meta.description, sw: meta.description, fr: meta.description },
    }));

  const isPremium = await cvIsPremium();
  const defaultPaper: CvPaper = String(config.paper).toLowerCase() === 'letter' ? 'letter' : 'a4';

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: cvJsonLd(
            cvHowToSchema(
              [
                { name: s.step1Name, text: s.step1Text },
                { name: s.step2Name, text: s.step2Text },
                { name: s.step3Name, text: s.step3Text },
                { name: s.step4Name, text: s.step4Text },
              ],
              { name: s.howToName, description: s.howToDescription },
            ),
          ),
        }}
      />
      <CvBuilderClient
        country={country}
        locale={locale}
        countryName={config.name}
        defaultPaper={defaultPaper}
        isPremium={isPremium}
        templates={templates}
        initialTemplate={typeof search.template === 'string' ? search.template : undefined}
        initialDataB64={typeof search.data === 'string' ? search.data : undefined}
      />
    </>
  );
}
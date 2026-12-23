import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { CV_COUNTRIES, COUNTRY_CONFIG, type CvLocale } from '@/lib/cv/countries';
import { listTemplateSlugs } from '@/lib/cv/content';
import { detectCvContext } from '@/lib/cv/detect';
import { cvUi } from '@/lib/cv/locales';
import { CV_PREF_COOKIE, cvTemplateUrl, cvToolUrl, readCvPreference } from '@/lib/cv/urls';
import { loadTemplateContent, resolveTemplateLocale } from '@/lib/cv-templates/server';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvHero, CvSectionHeading } from '@/components/cv/CvShell';

type SearchParams = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ country: string }>; searchParams: Promise<SearchParams> };

async function resolveCountry(raw: string) {
  if (!CV_COUNTRIES.includes(raw as never)) notFound();
  return raw as (typeof CV_COUNTRIES)[number];
}

async function localeFor(country: Awaited<ReturnType<typeof resolveCountry>>, searchParams: SearchParams): Promise<CvLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(searchParams, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country });
  return ctx.locale;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const country = await resolveCountry((await params).country);
  const locale = await localeFor(country, await searchParams);
  const config = COUNTRY_CONFIG[country];
  return pageMetadata({
    title: `CV Templates — ${config.name}`,
    description: `Free, ATS-friendly CV templates for ${config.name} that you can fill in and download as PDF.`,
    path: cvToolUrl(country, 'cv-builder', locale),
  });
}

export default async function CvTemplatesIndexPage({ params, searchParams }: Props) {
  const country = await resolveCountry((await params).country);
  const locale = await localeFor(country, await searchParams);
  const config = COUNTRY_CONFIG[country];
  const ui = cvUi(locale);

  let slugs = await listTemplateSlugs(country, locale);
  let effectiveLocale: CvLocale = locale;
  if (slugs.length === 0) {
    for (const alt of config.locales as readonly CvLocale[]) {
      if (alt === locale) continue;
      const altSlugs = await listTemplateSlugs(country, alt);
      if (altSlugs.length > 0) { slugs = altSlugs; effectiveLocale = alt; break; }
    }
  }

  const cards = await Promise.all(slugs.map(async (slug) => {
    const resolved = await resolveTemplateLocale(slug, country, effectiveLocale);
    const content = resolved ? await loadTemplateContent(slug, country, resolved.locale) : null;
    return {
      slug,
      title: content?.title || slug.replace(/-/g, ' '),
      description: content?.description || '',
      locale: (resolved?.locale ?? effectiveLocale) as CvLocale,
    };
  }));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <CvBreadcrumbs items={[
        { name: ui.breadcrumbHome, path: '/' },
        { name: ui.sectionTitle, path: '/cv' },
        { name: config.name, path: `/cv/${country}` },
      ]} />
      <CvToolNav country={country} locale={locale} current="cv-builder" />

      <CvHero eyebrow={`${ui.sectionTitle} · ${config.name}`} title={`CV Templates — ${config.name}`}>
        <p className="max-w-3xl text-sm leading-relaxed text-[#f5e3ec] sm:text-base">
          Pick a template, preview it with sample content, then fill in your own details and download a clean PDF.
        </p>
      </CvHero>

      <section aria-labelledby="cv-templates-all">
        <CvSectionHeading id="cv-templates-all" title={`${cards.length} template${cards.length === 1 ? '' : 's'}`} />
        {cards.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => (
              <li key={c.slug}>
                <Link
                  href={cvTemplateUrl(country, c.slug, c.locale)}
                  className="group flex h-full flex-col rounded-2xl border border-[#ecd8e1] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c8a45c] hover:shadow-md"
                >
                  <h2 className="text-base font-bold capitalize text-[#450425]">{c.title}</h2>
                  {c.description && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-gray-500">{c.description}</p>}
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-[#5c0632]">
                    Preview <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-6 text-sm text-gray-600">
            Templates for {config.name} are being prepared. Meanwhile, build your CV from scratch in the{' '}
            <Link href={cvToolUrl(country, 'cv-builder', locale)} className="font-semibold text-[#5c0632] underline">CV Builder</Link>.
          </p>
        )}
      </section>

      <CvAdSlot format="responsive" />
    </main>
  );
}

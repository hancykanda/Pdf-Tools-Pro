import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { GuideLinks } from '@/components/cv/guides/GuideLinks';
import { detectCvContext } from '@/lib/cv/detect';
import { CV_PREF_COOKIE, readCvPreference } from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import { listPublishableAjiraGuides } from '@/lib/cv-guides/content';
import { ajiraGuideHref } from '@/lib/cv-guides/nav';
import { pickAjiraGuideLocale, type AjiraGuideLocale } from '@/lib/cv-guides/types';

type SearchParams = Record<string, string | string[] | undefined>;

interface RouteParams {
  searchParams: Promise<SearchParams>;
}

/**
 * Guides landing page. It only exists once at least one guide passes the hard
 * gate (published status + every screenshot on disk); while everything is a
 * draft it renders `notFound()` just like an individual guide.
 */
async function guideLocale(search: SearchParams): Promise<AjiraGuideLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(search, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country: 'tz' });
  return pickAjiraGuideLocale(ctx.locale);
}

export async function generateMetadata({ searchParams }: RouteParams): Promise<Metadata> {
  const guides = await listPublishableAjiraGuides();
  if (guides.length === 0) {
    return pageMetadata({
      title: 'Ajira Portal guides',
      description: 'Step-by-step Ajira Portal guides are being prepared.',
      path: '/cv',
    });
  }
  const locale = await guideLocale(await searchParams);
  const title =
    locale === 'sw'
      ? 'Miongozo ya Ajira Portal hatua kwa hatua'
      : 'Ajira Portal step-by-step guides';
  const description =
    locale === 'sw'
      ? 'Miongozo ya Kiswahili na Kiingereza ya kujisajili, kupakia nyaraka, kuomba kazi na kufuatilia maombi kwenye Ajira Portal.'
      : 'Swahili and English guides to registering, uploading documents, applying and tracking applications on Ajira Portal.';
  return pageMetadata({
    title,
    description,
    path: `/cv/tanzania/guides${locale === 'sw' ? '' : `?lang=${locale}`}`,
    type: 'article',
    locale: locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: {
      sw: '/cv/tanzania/guides',
      en: '/cv/tanzania/guides?lang=en',
    },
  });
}

export default async function AjiraGuidesIndexPage({ searchParams }: RouteParams) {
  const guides = await listPublishableAjiraGuides();
  // HARD GATE: no published guide (or every one still a draft) => 404.
  if (guides.length === 0) notFound();

  const locale = await guideLocale(await searchParams);

  const copy =
    locale === 'sw'
      ? {
          title: 'Miongozo ya Ajira Portal',
          intro:
            'Hatua halisi za kufanya kazi kwenye Ajira Portal: kufungua akaunti, kupakia vyeti, kuomba nafasi, kufuatilia maombi na kutatua makosa. Kila mwongozo umeandikwa kwa Kiswahili na Kiingereza na unaonyesha picha kwa kila hatua.',
          list: 'Chagua mwongozo',
        }
      : {
          title: 'Ajira Portal guides',
          intro:
            'Real steps for working with Ajira Portal: opening an account, uploading certificates, applying for a post, tracking applications and fixing errors. Every guide is written in English and Swahili and shows a screenshot for each step.',
          list: 'Choose a guide',
        };

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'CV', path: '/cv' },
    { name: 'Tanzania', path: '/cv/tanzania' },
    { name: copy.title, path: '/cv/tanzania/guides' },
  ];

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country="tz" locale={locale} />

      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-brand-dark">{copy.title}</h1>
        <p className="whitespace-pre-line text-gray-700">{copy.intro}</p>
      </header>

      {/* Allowed: ad on the guides landing page of published guides. */}
      <CvAdSlot format="responsive" />

      <section aria-labelledby="guide-list-heading" className="space-y-4">
        <h2 id="guide-list-heading" className="text-2xl font-semibold text-brand-dark">
          {copy.list}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <Link
                href={ajiraGuideHref(guide.slug, locale)}
                className="flex h-full flex-col rounded-xl border bg-white p-5 transition-colors hover:border-primary hover:shadow-sm"
              >
                <span className="font-semibold text-brand-dark">
                  {guide.localized[locale].title}
                </span>
                <span className="mt-2 text-sm text-gray-600">{guide.localized[locale].description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <GuideLinks
        locale={locale}
        related={[]}
        heading={locale === 'sw' ? 'Rasilimali zinazohusiana' : 'Related resources'}
        relatedHeading={locale === 'sw' ? 'Miongozo mingine' : 'More guides'}
        relatedNote={
          locale === 'sw'
            ? 'Miongozo mengine yataonekana hapa yanapopachikwa picha zake.'
            : 'More guides will appear here once their screenshots are added.'
        }
      />
    </main>
  );
}

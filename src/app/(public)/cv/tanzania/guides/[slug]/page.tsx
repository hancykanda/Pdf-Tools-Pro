import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { GuideLinks } from '@/components/cv/guides/GuideLinks';
import { GuideSteps } from '@/components/cv/guides/GuideSteps';
import { detectCvContext } from '@/lib/cv/detect';
import { cvFaqSchema, cvHowToSchema, cvJsonLd } from '@/lib/cv/schema';
import { CV_PREF_COOKIE, readCvPreference } from '@/lib/cv/urls';
import { pageMetadata } from '@/lib/seo';
import {
  guideIsPublishable,
  listPublishableAjiraGuides,
  listPublishableAjiraGuideSlugs,
  loadAjiraGuide,
  resolveAjiraGuideSteps,
} from '@/lib/cv-guides/content';
import { ajiraGuideHref, ajiraGuidesIndexHref } from '@/lib/cv-guides/nav';
import { pickAjiraGuideLocale, type AjiraGuideLocale } from '@/lib/cv-guides/types';

type SearchParams = Record<string, string | string[] | undefined>;

interface RouteParams {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}

/**
 * Draft guides are never prerendered. Once a guide is published (status flip +
 * every screenshot on disk) it appears here and is generated at build time.
 */
export async function generateStaticParams() {
  try {
    const slugs = await listPublishableAjiraGuideSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

/** Guides only ship in Swahili and English; the cookie/query choice picks between them. */
async function guideLocale(search: SearchParams): Promise<AjiraGuideLocale> {
  const [jar, requestHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference(search, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(requestHeaders, { ...pref, country: 'tz' });
  return pickAjiraGuideLocale(ctx.locale);
}

export async function generateMetadata({ params, searchParams }: RouteParams): Promise<Metadata> {
  const { slug } = await params;
  const guide = await loadAjiraGuide(slug);
  // Draft or missing screenshots: the route 404s, so keep metadata harmless.
  if (!guide || !guideIsPublishable(guide)) {
    return pageMetadata({
      title: 'Ajira Portal guide not found',
      description: 'This Ajira Portal guide is not available yet.',
      path: '/cv',
    });
  }
  const locale = await guideLocale(await searchParams);
  const copy = guide.localized[locale];
  return pageMetadata({
    title: copy.title,
    description: copy.description,
    path: ajiraGuideHref(guide.slug, locale),
    type: 'article',
    locale: locale === 'sw' ? 'sw_TZ' : 'en_US',
    languages: {
      sw: ajiraGuideHref(guide.slug, 'sw'),
      en: ajiraGuideHref(guide.slug, 'en'),
    },
  });
}

export default async function AjiraGuidePage({ params, searchParams }: RouteParams) {
  const { slug } = await params;
  const guide = await loadAjiraGuide(slug);

  // HARD GATE — a draft, an unknown slug or any missing screenshot renders 404.
  if (!guide || !guideIsPublishable(guide)) notFound();

  const locale = await guideLocale(await searchParams);
  const copy = guide.localized[locale];
  const steps = resolveAjiraGuideSteps(guide, locale);

  const others = (await listPublishableAjiraGuides()).filter((item) => item.slug !== guide.slug);
  const related = others.map((item) => ({
    href: ajiraGuideHref(item.slug, locale),
    title: item.localized[locale].title,
  }));

  const indexHref = ajiraGuidesIndexHref(locale);
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'CV', path: '/cv' },
    { name: 'Tanzania', path: '/cv/tanzania' },
    { name: locale === 'sw' ? 'Mwongozo wa Ajira Portal' : 'Ajira Portal guides', path: indexHref },
    { name: copy.title, path: ajiraGuideHref(guide.slug, locale) },
  ];

  const ui = {
    sw: {
      steps: 'Hatua kwa hatua',
      imageCaption: 'Picha ya hatua ya',
      tips: 'Vidokezo vya haraka',
      faqs: 'Maswali yanayoulizwa mara kwa mara',
      related: 'Miongozo inayohusiana',
      more: 'Mwongozo mwingine wa Ajira',
      none: 'Mwongozo mwingine utaonekana hapa ukishapachikwa picha zake.',
      language: 'Lugha',
      back: 'Rudi kwenye orodha ya miongozo',
    },
    en: {
      steps: 'Step by step',
      imageCaption: 'Screenshot for step',
      tips: 'Quick tips',
      faqs: 'Frequently asked questions',
      related: 'Related guides',
      more: 'More Ajira guides',
      none: 'Another guide will appear here once its screenshots are added.',
      language: 'Language',
      back: 'Back to the guides list',
    },
  }[locale];

  const script = (data: unknown) => (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: cvJsonLd(data) }}
    />
  );

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      {script(
        cvHowToSchema(
          steps.map((step) => ({ name: step.title, text: step.text })),
          { name: copy.title, description: copy.description },
        ),
      )}
      {script(cvFaqSchema(copy.faqs.map((faq) => ({ question: faq.q, answer: faq.a }))))}

      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country="tz" locale={locale} />

      <header className="space-y-3">
        <p className="text-sm text-gray-600">
          {ui.language}:{' '}
          {(['sw', 'en'] as const).map((code, index) => (
            <span key={code}>
              {index > 0 ? ' · ' : ''}
              <Link
                href={ajiraGuideHref(guide.slug, code)}
                lang={code}
                aria-current={code === locale ? 'page' : undefined}
                className={
                  code === locale
                    ? 'font-semibold text-brand-dark'
                    : 'text-primary hover:underline'
                }
              >
                {code === 'sw' ? 'Kiswahili' : 'English'}
              </Link>
            </span>
          ))}
        </p>
        <h1 className="text-3xl font-bold text-brand-dark">{copy.title}</h1>
        <p className="whitespace-pre-line text-gray-700">{copy.intro}</p>
      </header>

      {/* Allowed: ad on the guide intro of a published guide — never inside the steps. */}
      <CvAdSlot format="responsive" />

      <section aria-labelledby="guide-steps-heading" className="space-y-4">
        <h2 id="guide-steps-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.steps}
        </h2>
        <GuideSteps steps={steps} imageCaption={ui.imageCaption} />
      </section>

      {copy.tips.length > 0 && (
        <section aria-labelledby="guide-tips-heading" className="rounded-xl border bg-white p-6">
          <h2 id="guide-tips-heading" className="text-xl font-semibold text-brand-dark">
            {ui.tips}
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">
            {copy.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      )}

      {copy.faqs.length > 0 && (
        <section aria-labelledby="guide-faq-heading" className="space-y-3">
          <h2 id="guide-faq-heading" className="text-2xl font-semibold text-brand-dark">
            {ui.faqs}
          </h2>
          {copy.faqs.map((faq) => (
            <details key={faq.q} open className="rounded-xl border bg-white p-4">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand-dark">{faq.q}</summary>
              <p className="mt-2 leading-relaxed text-gray-700">{faq.a}</p>
            </details>
          ))}
        </section>
      )}

      <GuideLinks
        locale={locale}
        related={related}
        heading={ui.related}
        relatedHeading={ui.more}
        relatedNote={ui.none}
      />

      <p className="text-sm">
        <Link href={indexHref} className="inline-flex min-h-10 items-center font-medium text-primary hover:underline">
          ← {ui.back}
        </Link>
      </p>
    </main>
  );
}

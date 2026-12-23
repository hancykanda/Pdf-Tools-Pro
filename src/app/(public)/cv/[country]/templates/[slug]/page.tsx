import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { pageMetadata } from '@/lib/seo';
import { CV_COUNTRIES, COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { cvCountryUrl, cvTemplateUrl, cvToolUrl } from '@/lib/cv/urls';
import { cvHowToSchema, cvJsonLd } from '@/lib/cv/schema';
import { availableLocalesFor } from '@/lib/cv/content';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvHero } from '@/components/cv/CvShell';
import { CvPremiumBadge } from '@/components/cv/CvPremiumBadge';
import {
  CV_TEMPLATES,
  buildSampleData,
  buildTzPublicSample,
  getTemplate,
  SAMPLE_ROLE_BY_SLUG,
} from '@/lib/cv-templates';
import type { CvPaper } from '@/lib/cv-templates/types';
import {
  availableTemplateLocales,
  loadTemplateContent,
  resolveTemplateLocale,
} from '@/lib/cv-templates/server';
import { TemplatePreviewFrame } from '@/components/cv/templates/TemplatePreviewFrame';
import { RelatedTemplates } from '@/components/cv/templates/RelatedTemplates';

interface RouteParams {
  params: Promise<{ country: string; slug: string }>;
  searchParams: Promise<{ lang?: string; locale?: string }>;
}

/**
 * Only combinations with publishable localized content are generated.
 * Uses the shared `hasCvContent` contract so routes, `listTemplateSlugs`
 * (country landing pages) and `sitemap.ts` all agree.
 */
export async function generateStaticParams() {
  const combos: { country: string; slug: string }[] = [];
  for (const country of CV_COUNTRIES) {
    for (const template of CV_TEMPLATES) {
      const locales = await availableLocalesFor(country, 'templates', template.slug);
      if (locales.length > 0) combos.push({ country, slug: template.slug });
    }
  }
  return combos;
}

function ogLocale(locale: CvLocale): string {
  if (locale === 'fr') return 'fr_FR';
  if (locale === 'sw') return 'sw_TZ';
  return 'en_US';
}

function paperFor(country: CvCountry): CvPaper {
  return String(COUNTRY_CONFIG[country].paper).toLowerCase() === 'letter' ? 'letter' : 'a4';
}

async function resolve({ params, searchParams }: RouteParams) {
  const { country: rawCountry, slug } = await params;
  const search = await searchParams;
  if (!CV_COUNTRIES.includes(rawCountry as CvCountry)) notFound();
  const country = rawCountry as CvCountry;
  const template = getTemplate(slug);
  if (!template) notFound();
  const resolved = await resolveTemplateLocale(slug, country, search.lang ?? search.locale);
  if (!resolved) notFound();
  return { country, slug, template, locale: resolved.locale, content: resolved.content };
}

export async function generateMetadata(route: RouteParams): Promise<Metadata> {
  const { country, slug, locale, content } = await resolve(route);
  const locales = await availableTemplateLocales(slug, country);
  const languages = Object.fromEntries(
    locales.map((l) => [l, cvTemplateUrl(country, slug, l)]),
  );
  return pageMetadata({
    title: content.title,
    description: content.description,
    path: cvTemplateUrl(country, slug, locale),
    languages,
    locale: ogLocale(locale),
  });
}

export default async function CvTemplatePage(route: RouteParams) {
  const { country, slug, template, locale, content } = await resolve(route);
  const config = COUNTRY_CONFIG[country];

  const sample =
    slug === 'tz-public'
      ? buildTzPublicSample(country, locale)
      : buildSampleData(SAMPLE_ROLE_BY_SLUG[slug] ?? 'generic', country, locale);
  const sampleHtml = template.renderCvHtml(sample, { country, locale, paper: paperFor(country) });

  const builderBase = cvToolUrl(country, 'cv-builder', locale);
  const useHref = `${builderBase}${builderBase.includes('?') ? '&' : '?'}template=${slug}`;

  const relatedCandidates = CV_TEMPLATES.filter((tpl) => tpl.slug !== slug);
  const relatedContents = await Promise.all(
    relatedCandidates.map((tpl) => loadTemplateContent(tpl.slug, country, locale)),
  );
  const related = relatedCandidates
    .flatMap((tpl, i) => {
      const relatedContent = relatedContents[i];
      if (!relatedContent) return [];
      return [
        {
          slug: tpl.slug,
          name: relatedContent.name,
          description: relatedContent.description,
          href: cvTemplateUrl(country, tpl.slug, locale),
        },
      ];
    })
    .slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* CvBreadcrumbs emits the BreadcrumbList JSON-LD itself. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: cvJsonLd(
            cvHowToSchema(content.howTo.steps, {
              name: content.howTo.name,
              description: content.howTo.description,
            }),
          ),
        }}
      />

      <CvBreadcrumbs
        items={[
          { name: 'Home', path: '/' },
          { name: 'CV', path: '/cv' },
          { name: config.name, path: cvCountryUrl(country, locale) },
          { name: content.name, path: cvTemplateUrl(country, slug, locale) },
        ]}
      />

      <CvToolNav country={country} locale={locale} />

      <div className="mt-4">
        <CvHero eyebrow={config.name} title={content.name}>
          <div className="flex flex-wrap items-center gap-2">
            {template.premium ? <CvPremiumBadge locale={locale} /> : null}
            {template.atsFriendly ? <Badge variant="success">ATS-friendly</Badge> : null}
            {template.photo ? <Badge variant="info">Photo</Badge> : null}
            {template.twoColumn ? <Badge variant="secondary">2-column</Badge> : null}
            <Badge variant="outline">{paperFor(country) === 'letter' ? 'US Letter' : 'A4'}</Badge>
          </div>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#f5e3ec] sm:text-lg">{content.intro}</p>
          <Link href={useHref} className={`${buttonVariants({ size: 'lg' })} mt-6`}>
            {content.ui.useTemplate} <ArrowRight className="h-4 w-4" />
          </Link>
        </CvHero>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold">{content.ui.sample}</h2>
        <TemplatePreviewFrame html={sampleHtml} title={`${content.name} — ${content.ui.sample}`} />
      </section>

      <CvAdSlot format="responsive" className="mt-8" />

      <article className="mt-8 max-w-3xl space-y-8">
        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.overview}</h2>
          <div className="mt-3 space-y-3 leading-relaxed text-foreground/90">
            {content.overview.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </section>

        {content.countryNote.length > 0 ? (
          <section className="rounded-xl border bg-muted/40 p-5">
            <h2 className="font-display text-lg font-bold">{config.name}</h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-foreground/90">
              {content.countryNote.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.suits}</h2>
          <ul className="mt-3 space-y-2">
            {content.suits.map((item, i) => (
              <li key={i} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.tips}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {content.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.mistakes}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {content.mistakes.map((mistake, i) => (
              <li key={i}>{mistake}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.atsNotes}</h2>
          <p className="mt-3 leading-relaxed text-foreground/90">{content.atsNotes}</p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold">{content.ui.roles}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {content.roles.map((role) => (
              <Badge key={role} variant="secondary">
                {role}
              </Badge>
            ))}
          </div>
        </section>

        <section className="rounded-xl border p-5">
          <h2 className="font-display text-lg font-bold">{content.howTo.name}</h2>
          <ol className="mt-3 space-y-3">
            {content.howTo.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <span>
                  <strong>{step.name}.</strong> {step.text}
                </span>
              </li>
            ))}
          </ol>
          <Link href={useHref} className={`${buttonVariants()} mt-5`}>
            {content.ui.useTemplate} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </article>

      <RelatedTemplates heading={content.ui.related} items={related} />
    </div>
  );
}
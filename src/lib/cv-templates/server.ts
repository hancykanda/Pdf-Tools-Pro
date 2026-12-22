/**
 * Server-side helpers for the template pages (uses the shared CV content
 * loader). A template page is only rendered when its localized JSON exists
 * and passes the shared `hasCvContent` word-count check, so routes,
 * `listTemplateSlugs` and `sitemap.ts` all agree on which pages are live.
 *
 * Authoring sources live at `templates/{slug}/{country}/{locale}.json`; the
 * consolidated `templates/{slug}.json` embeds them under
 * `localized[country][locale]` for the shared loader and sitemap.
 */
import { hasCvContent, loadCvJson } from '@/lib/cv/content';
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import type { TemplateContent, TemplateContentIndex } from './content-types';

export function templateContentPath(slug: string): string {
  return `templates/${slug}.json`;
}

export async function loadTemplateContent(
  slug: string,
  country: CvCountry,
  locale: CvLocale,
): Promise<TemplateContent | null> {
  if (!(await hasCvContent(country, locale, 'templates', slug))) return null;
  const index = await loadCvJson<TemplateContentIndex>(templateContentPath(slug));
  return index?.localized?.[country]?.[locale] ?? null;
}

/** Locales that actually have publishable content for this template × country. */
export async function availableTemplateLocales(slug: string, country: CvCountry): Promise<CvLocale[]> {
  const config = COUNTRY_CONFIG[country];
  if (!config) return [];
  const locales = config.locales as readonly CvLocale[];
  const checks = await Promise.all(
    locales.map((locale) => hasCvContent(country, locale, 'templates', slug)),
  );
  return locales.filter((_, i) => checks[i]);
}

/**
 * Resolve the locale to render: explicit ?lang= wins when it has content,
 * then the country default, then any available locale. Null → notFound().
 */
export async function resolveTemplateLocale(
  slug: string,
  country: CvCountry,
  requested: string | undefined,
): Promise<{ locale: CvLocale; content: TemplateContent } | null> {
  const config = COUNTRY_CONFIG[country];
  if (!config) return null;
  const locales = await availableTemplateLocales(slug, country);
  if (locales.length === 0) return null;
  if (requested && (locales as readonly string[]).includes(requested)) {
    const locale = requested as CvLocale;
    const content = await loadTemplateContent(slug, country, locale);
    if (content) return { locale, content };
  }
  const candidates = locales.includes(config.defaultLocale)
    ? [config.defaultLocale, ...locales.filter((l) => l !== config.defaultLocale)]
    : locales;
  for (const locale of candidates) {
    const content = await loadTemplateContent(slug, country, locale);
    if (content) return { locale, content };
  }
  return null;
}

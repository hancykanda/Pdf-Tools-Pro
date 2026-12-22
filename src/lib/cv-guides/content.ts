/**
 * Server-only loaders and the publish gate for Ajira Portal guides.
 *
 * Content: `content/cv/ajira-guides/{slug}.json`
 * Images:  `public/cv/guides/{slug}/{file}.png` (referenced as `/cv/guides/...`)
 *
 * HARD GATE — a guide is renderable only when BOTH are true:
 *   1. `status === "published"` (not `"draft"`), and
 *   2. every `steps[].image` exists on disk under `public/`.
 *
 * Anything else must return `notFound()` from the page. Never relax this: a
 * published guide with a missing screenshot is a broken page.
 *
 * Do not import this file from client components — it reads the filesystem.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadCvJson } from '@/lib/cv/content';
import {
  AJIRA_GUIDE_SLUGS,
  isAjiraGuideSlug,
  type AjiraGuideFile,
  type AjiraGuideLocale,
  type AjiraGuideSlug,
  type AjiraGuideStepText,
} from './types';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

/** One step with its image path and the copy for the active locale. */
export interface ResolvedAjiraGuideStep {
  title: string;
  text: string;
  image: string;
}

function isFilledString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function looksLikeGuide(value: unknown): value is AjiraGuideFile {
  if (!value || typeof value !== 'object') return false;
  const guide = value as Partial<AjiraGuideFile>;
  if (!isAjiraGuideSlug(guide.slug)) return false;
  if (!Array.isArray(guide.steps) || guide.steps.length === 0) return false;
  for (const step of guide.steps) {
    if (!isFilledString(step?.title) || !isFilledString(step?.text) || !isFilledString(step?.image)) {
      return false;
    }
    if (!step.image.startsWith('/') || step.image.includes('..')) return false;
  }
  for (const locale of ['sw', 'en'] as const) {
    const entry = guide.localized?.[locale];
    if (!entry || !isFilledString(entry.title) || !isFilledString(entry.intro)) return false;
    if (!Array.isArray(entry.tips) || !Array.isArray(entry.faqs)) return false;
  }
  return true;
}

/** Loads one guide. Returns null for unknown slugs, missing or malformed JSON. */
export async function loadAjiraGuide(slug: string): Promise<AjiraGuideFile | null> {
  if (!isAjiraGuideSlug(slug)) return null;
  const data = await loadCvJson<AjiraGuideFile>(`ajira-guides/${slug}.json`);
  if (!data || !looksLikeGuide(data) || data.slug !== slug) return null;
  return data;
}

/** Resolves an image URL (`/cv/guides/...`) against the `public/` directory. */
function imagePathOnDisk(image: string, publicRoot: string): string | null {
  if (!image.startsWith('/') || image.includes('..')) return null;
  return path.join(publicRoot, image);
}

/**
 * Image URLs from `steps[]` whose file is missing under `public/`.
 * `publicRoot` exists for tests; pages use the default.
 */
export function missingGuideImages(
  guide: AjiraGuideFile,
  publicRoot: string = PUBLIC_ROOT,
): string[] {
  return guide.steps
    .map((step) => step.image)
    .filter((image) => {
      const onDisk = imagePathOnDisk(image, publicRoot);
      return !onDisk || !existsSync(onDisk);
    });
}

/**
 * The single publish predicate used by the pages: published status AND every
 * screenshot present on disk. Draft guides and guides with missing images are
 * both non-publishable, so the route 404s.
 */
export function guideIsPublishable(
  guide: AjiraGuideFile,
  publicRoot: string = PUBLIC_ROOT,
): boolean {
  return guide.status === 'published' && missingGuideImages(guide, publicRoot).length === 0;
}

/** All slugs whose JSON exists (regardless of status). */
export async function listAjiraGuideFiles(): Promise<AjiraGuideFile[]> {
  const guides: AjiraGuideFile[] = [];
  for (const slug of AJIRA_GUIDE_SLUGS) {
    const guide = await loadAjiraGuide(slug);
    if (guide) guides.push(guide);
  }
  return guides;
}

/** Guides that pass the hard gate right now (used by the landing page and `generateStaticParams`). */
export async function listPublishableAjiraGuides(
  publicRoot: string = PUBLIC_ROOT,
): Promise<AjiraGuideFile[]> {
  const guides = await listAjiraGuideFiles();
  return guides.filter((guide) => guideIsPublishable(guide, publicRoot));
}

/** Slugs of publishable guides — returns `[]` while every guide is a draft. */
export async function listPublishableAjiraGuideSlugs(
  publicRoot: string = PUBLIC_ROOT,
): Promise<AjiraGuideSlug[]> {
  return (await listPublishableAjiraGuides(publicRoot)).map((guide) => guide.slug);
}

/** Step copy for one locale, keeping the image path from the file-level steps. */
export function resolveAjiraGuideSteps(
  guide: AjiraGuideFile,
  locale: AjiraGuideLocale,
): ResolvedAjiraGuideStep[] {
  const localized: AjiraGuideStepText[] | undefined = guide.localized[locale]?.steps;
  return guide.steps.map((step, index) => {
    const override = localized?.[index];
    return {
      title: override?.title || step.title,
      text: override?.text || step.text,
      image: step.image,
    };
  });
}

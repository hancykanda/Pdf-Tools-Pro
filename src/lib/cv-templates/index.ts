/**
 * CV template registry.
 *
 * Source A layouts (azurill, onyx) are adapted from Reactive Resume (MIT,
 * Copyright (c) 2026 Amruth Pillai); all other templates are original ZevPdf
 * designs. Every renderCvHtml is a pure function returning a complete HTML
 * document with print CSS, suitable for Puppeteer and iframe previews.
 */
import type { CvTemplate, CvTemplateMeta } from './types';
import { azurill } from './templates/azurill';
import { onyx } from './templates/onyx';
import { atsClassic } from './templates/ats-classic';
import { teacher } from './templates/teacher';
import { accountant } from './templates/accountant';
import { nurse } from './templates/nurse';
import { driver } from './templates/driver';
import { graduate } from './templates/graduate';
import { it } from './templates/it';
import { ngo } from './templates/ngo';
import { tzPublic } from './templates/tz-public';
import { enAts } from './templates/en-ats';

export const CV_TEMPLATES: CvTemplate[] = [
  atsClassic,
  onyx,
  azurill,
  teacher,
  accountant,
  nurse,
  driver,
  graduate,
  it,
  ngo,
  tzPublic,
  enAts,
];

const BY_SLUG = new Map(CV_TEMPLATES.map((tpl) => [tpl.slug, tpl]));

export function getTemplate(slug: string): CvTemplate | null {
  return BY_SLUG.get(slug) ?? null;
}

export function listTemplateMeta(): CvTemplateMeta[] {
  return CV_TEMPLATES.map((tpl) => ({
    slug: tpl.slug,
    name: tpl.name,
    description: tpl.description,
    roles: tpl.roles,
    atsFriendly: tpl.atsFriendly,
    photo: tpl.photo,
    twoColumn: tpl.twoColumn,
    premium: tpl.premium,
    source: tpl.source,
  }));
}

export function isTemplateSlug(slug: string): boolean {
  return BY_SLUG.has(slug);
}

export { buildSampleData, buildTzPublicSample, SAMPLE_ROLE_BY_SLUG } from './samples';
export type { SampleRole } from './samples';
export * from './types';
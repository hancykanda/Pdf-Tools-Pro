/**
 * Shared composer for the original ZevPdf single-column templates.
 * Each template supplies its own metadata, header style and section order;
 * the actual HTML/CSS lives in html.ts so rendering stays pure and testable.
 */
import { composeDocument, type HeaderVariant, type SectionKey } from './html';
import type { CvTemplate, CvTemplateMeta } from './types';

export function makeSingleColumnTemplate(config: {
  meta: CvTemplateMeta;
  header: HeaderVariant;
  sections: SectionKey[];
  showPhoto?: boolean;
  accent?: string;
  extraCss?: string;
  forceLocale?: 'en';
}): CvTemplate {
  const { meta, header, sections, showPhoto, accent, extraCss, forceLocale } = config;
  return {
    ...meta,
    renderCvHtml(data, options) {
      const opts = forceLocale ? { ...options, locale: forceLocale } : options;
      return composeDocument({
        data,
        options: opts,
        header,
        sections,
        showPhoto,
        accent,
        extraCss,
      });
    },
  };
}
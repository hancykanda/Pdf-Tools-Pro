/**
 * Onyx-inspired template: minimal, modern single-column layout.
 *
 * Layout adapted from Reactive Resume's "Onyx" template concept.
 * Reactive Resume is MIT licensed — Copyright (c) 2026 Amruth Pillai.
 * See /cv/about/credits and the NOTICE file for the full attribution.
 * This implementation is an original HTML/CSS rendering, not copied code.
 */
import { makeSingleColumnTemplate } from '../single-column';

export const onyx = makeSingleColumnTemplate({
  meta: {
    slug: 'onyx',
    name: 'Onyx Minimal',
    description:
      'Minimal modern single-column CV with clean typography and thin rules. Inspired by Reactive Resume (MIT).',
    roles: ['general', 'professional', 'minimal'],
    atsFriendly: true,
    photo: false,
    twoColumn: false,
    premium: false,
    source: 'reactive-resume',
  },
  header: 'minimal',
  sections: ['summary', 'experience', 'education', 'skills', 'certifications', 'referees'],
  accent: '#111827',
  extraCss: `
.cv-section-title { color: #111827; border-bottom: 0.5pt solid #bbbbbb; letter-spacing: 0.1em; font-size: 9.5pt; }
.cv-name { letter-spacing: 0.02em; }
.cv-section { margin-top: 13pt; }
`,
});
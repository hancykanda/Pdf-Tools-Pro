import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2, CheckCircle2, FileText } from 'lucide-react';
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from '@/components/seo/JsonLd';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import LetterGenerator from './LetterGenerator';
import { letterTypeMap } from '@/lib/cv-letters/types';
import type { LetterContent, LetterKind } from '@/lib/cv-letters/types';

interface LetterPageViewProps {
  kind: LetterKind;
  country: string;
  locale: string;
  content: LetterContent;
  currentToolHref: string;
  siblingToolHref: string;
  templatesHref: string;
  checkerHref: string;
  hubHref: string;
}

/** Loosely typed aliases: shared chrome is owned by another agent. */
const Breadcrumbs = CvBreadcrumbs as unknown as React.ComponentType<Record<string, unknown>>;
const ToolNav = CvToolNav as unknown as React.ComponentType<Record<string, unknown>>;

export default function LetterPageView({
  kind,
  country,
  locale,
  content,
  currentToolHref,
  siblingToolHref,
  templatesHref,
  checkerHref,
  hubHref,
}: LetterPageViewProps) {
  const ui = content.ui;
  const types = Object.entries(letterTypeMap(content)).map(([key, entry]) => ({
    key,
    label: entry.label,
  }));

  const faqFaqs = content.faq.map((f) => ({ question: f.q, answer: f.a }));

  return (
    <div className="bg-white">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'CV', path: '/cv' },
            { name: `${country.toUpperCase()} CV`, path: hubHref },
            { name: content.title, path: currentToolHref },
          ]),
          faqJsonLd(faqFaqs),
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Breadcrumbs
          items={[
            { name: 'CV', path: '/cv' },
            { name: country.toUpperCase(), path: hubHref },
            { name: content.title, path: currentToolHref.split('?')[0] },
          ]}
        />

        <ToolNav country={country} locale={locale} current={kind === 'application' ? 'application-letter' : 'reference-letter'} />

        <header className="mb-8 mt-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#450425]/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c0632]">
            <FileText className="h-3.5 w-3.5" />
            {kind === 'application' ? ui.headings.type : ui.headings.type}
          </div>
          <h1 className="font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
            {content.title}
          </h1>
          {content.intro.map((p, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? 'mt-4 max-w-3xl text-lg leading-relaxed text-gray-500'
                  : 'mt-4 max-w-3xl leading-relaxed text-gray-600'
              }
            >
              {p}
            </p>
          ))}
          {content.authorities.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-gray-500">
                {ui.headings.recipient}
              </span>
              {content.authorities.map((a) => (
                <span
                  key={a}
                  className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  <Building2 className="h-3 w-3 text-gray-400" />
                  {a}
                </span>
              ))}
            </div>
          )}
        </header>

        <LetterGenerator
          kind={kind}
          country={country}
          locale={locale}
          content={content}
          letterTypes={types}
          siblingToolHref={siblingToolHref}
        />

        {/* FAQ — localized, also mirrored into FAQPage JSON-LD above */}
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-dark">{ui.headings.faq}</h2>
          <div className="mt-4 space-y-3">
            {content.faq.map((item) => (
              <details
                key={item.q}
                className="group rounded-lg border border-gray-200 bg-gray-50 open:bg-white"
              >
                <summary className="cursor-pointer list-none px-4 py-3 pr-10 text-sm font-semibold text-gray-900 sm:text-base">
                  {item.q}
                </summary>
                <p className="px-4 pb-4 text-sm leading-relaxed text-gray-600">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Internal links */}
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-brand-dark">{ui.headings.related}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: templatesHref, label: ui.links.templates },
              { href: checkerHref, label: ui.links.checker },
              { href: siblingToolHref, label: ui.links.siblingTool },
              { href: '/jobs', label: ui.links.jobs },
            ].map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="group flex items-center justify-between rounded-lg border border-gray-200 p-4 text-sm font-semibold text-gray-800 transition-colors hover:border-[#450425] hover:bg-[#450425]/5"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#450425]" />
                  {l.label}
                </span>
                <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

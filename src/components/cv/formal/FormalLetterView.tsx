import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, FileSignature, ListChecks, Sparkles } from 'lucide-react';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { LOCALE_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';
import { cvFaqSchema, cvJsonLd } from '@/lib/cv/schema';
import type { FormalAddressing } from '@/lib/cv-formal/addressing';
import { buildFormalBody, type FormalFormValues } from '@/lib/cv-formal/build';
import { formalSamples } from '@/lib/cv-formal/samples';
import type { FormalLetterEntry, FormalLetterType } from '@/lib/cv-formal/types';
import { formalUi } from '@/lib/cv-formal/ui';
import LetterEditor from './LetterEditor';

export interface FormalLetterViewProps {
  country: CvCountry;
  locale: CvLocale;
  defaultLocale: CvLocale;
  type: FormalLetterType;
  entry: FormalLetterEntry;
  addressing: FormalAddressing;
  /** Locales of this country that publish this letter type. */
  available: CvLocale[];
  /** Other letter types published for this country (localized titles). */
  siblings: { type: FormalLetterType; title: string }[];
}

const Breadcrumb = CvBreadcrumbs as unknown as React.ComponentType<Record<string, unknown>>;
const ToolNav = CvToolNav as unknown as React.ComponentType<Record<string, unknown>>;

function filledSample(entry: FormalLetterEntry, addressing: FormalAddressing, locale: CvLocale): string {
  const samples = formalSamples(locale);
  const values: FormalFormValues = {
    date: '',
    recipientName: '',
    recipientTitle: '',
    recipientAddress: '',
    greetingName: samples.greetingName ?? '',
    ...samples,
  };
  return buildFormalBody(entry, addressing, values);
}

export default function FormalLetterView({
  country,
  locale,
  defaultLocale,
  type,
  entry,
  addressing,
  available,
  siblings,
}: FormalLetterViewProps) {
  const ui = formalUi(locale);
  const chrome = cvUi(locale);
  const basePath = `/cv/${country}/letters/${type}`;
  const indexPath = `/cv/${country}/letters`;
  const langSuffix = locale === defaultLocale ? '' : `?lang=${locale}`;
  const href = (path: string) => path;
  const localeHref = (l: CvLocale) => (l === defaultLocale ? basePath : `${basePath}?lang=${l}`);

  const faqLd = cvFaqSchema(entry.faq.map((f) => ({ question: f.q, answer: f.a })));

  const breadcrumbs = [
    { name: chrome.breadcrumbHome, path: '/' },
    { name: chrome.sectionTitle, path: '/cv' },
    { name: country.toUpperCase(), path: `/cv/${country}` },
    { name: ui.links.lettersIndex, path: indexPath },
    { name: entry.title, path: basePath },
  ];

  const related = [
    { href: href(`/cv/${country}/application-letter${langSuffix}`), label: ui.links.applicationLetter },
    { href: href(`/cv/${country}/reference-letter${langSuffix}`), label: ui.links.referenceLetter },
    { href: href(`/cv/${country}/document-organizer${langSuffix}`), label: ui.links.organizer },
    { href: href(`/cv/${country}/application-emails${langSuffix}`), label: ui.links.emails },
    { href: href(`/cv/${country}/checklists${langSuffix}`), label: ui.links.checklists },
    { href: href(`/cv${langSuffix}`), label: ui.links.hub },
    { href: '/jobs', label: ui.links.jobs },
  ];

  const sampleText = filledSample(entry, addressing, locale);

  return (
    <div className="bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: cvJsonLd(faqLd) }} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Breadcrumb items={breadcrumbs} />
        <ToolNav country={country} locale={locale} />

        <header className="mb-8 mt-6">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#450425]/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c0632]">
            <FileSignature className="h-3.5 w-3.5" />
            {ui.badge}
          </div>
          <h1 className="font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">
            {entry.title}
          </h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-600">{entry.description}</p>

          {available.length > 1 && (
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span>{ui.labels.availableIn}</span>
              {available.map((loc) => (
                <Link
                  key={loc}
                  href={localeHref(loc)}
                  lang={LOCALE_CONFIG[loc].htmlLang}
                  aria-current={loc === locale ? 'page' : undefined}
                  className={`rounded-full border px-3 py-1 ${
                    loc === locale
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-gray-300 bg-white hover:border-primary hover:text-primary'
                  }`}
                >
                  {LOCALE_CONFIG[loc].nativeLabel}
                </Link>
              ))}
            </p>
          )}
        </header>

        {/* ---- Guide content section: the ONLY place ads are allowed ---- */}
        <section aria-labelledby="cv-formal-guide" className="space-y-6">
          <h2 id="cv-formal-guide" className="font-display text-2xl font-bold text-brand-dark">
            {ui.headings.guide}
          </h2>
          <div className="space-y-4">
            {entry.body.map((paragraph, index) => (
              <p key={index} className="max-w-3xl leading-relaxed text-gray-700">
                {paragraph}
              </p>
            ))}
          </div>

          <CvAdSlot format="responsive" />

          <div className="max-w-3xl">
            <h3 className="flex items-center gap-2 text-xl font-semibold text-brand-dark">
              <ListChecks className="h-5 w-5" /> {ui.headings.howTo}
            </h3>
            <p className="mt-1 text-sm text-gray-600">{entry.howTo.description}</p>
            <ol className="mt-3 space-y-3">
              {entry.howTo.steps.map((step, index) => (
                <li key={step.name} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <p className="font-semibold text-gray-900">
                    <span className="mr-2 text-primary">{index + 1}.</span>
                    {step.name}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="max-w-3xl">
            <h3 className="flex items-center gap-2 text-xl font-semibold text-brand-dark">
              <BookOpen className="h-5 w-5" /> {ui.headings.sample}
            </h3>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 p-4 font-serif text-sm leading-relaxed text-gray-800">
              {sampleText}
            </pre>
          </div>

          <div className="max-w-3xl">
            <h3 className="flex items-center gap-2 text-xl font-semibold text-brand-dark">
              <Sparkles className="h-5 w-5" /> {ui.headings.tips}
            </h3>
            <ul className="mt-3 space-y-2">
              {entry.tips.map((tip) => (
                <li key={tip} className="flex gap-2 text-sm leading-relaxed text-gray-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#450425]" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---- Editor / composer: never render ads here ---- */}
        <section aria-labelledby="cv-formal-editor" className="mt-12">
          <h2 id="cv-formal-editor" className="mb-4 font-display text-2xl font-bold text-brand-dark">
            {ui.headings.editor}
          </h2>
          <LetterEditor
            country={country}
            locale={locale}
            type={type}
            entry={entry}
            addressing={addressing}
          />
        </section>

        {/* FAQ — localized, mirrored into FAQPage JSON-LD above */}
        <section aria-labelledby="cv-formal-faq" className="mt-12">
          <h2 id="cv-formal-faq" className="font-display text-2xl font-bold text-brand-dark">
            {ui.headings.faq}
          </h2>
          <div className="mt-4 space-y-3">
            {entry.faq.map((item) => (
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
        <section aria-labelledby="cv-formal-related" className="mt-12">
          <h2 id="cv-formal-related" className="font-display text-2xl font-bold text-brand-dark">
            {ui.labels.relatedHeading}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="group flex items-center justify-between rounded-lg border border-gray-200 p-4 text-sm font-semibold text-gray-800 transition-colors hover:border-[#450425] hover:bg-[#450425]/5"
              >
                <span>{l.label}</span>
                <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </section>

        {siblings.length > 0 && (
          <section aria-labelledby="cv-formal-siblings" className="mt-12">
            <h2 id="cv-formal-siblings" className="font-display text-2xl font-bold text-brand-dark">
              {ui.labels.otherLetters}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {siblings.map((s) => (
                <Link
                  key={s.type}
                  href={`/cv/${country}/letters/${s.type}${langSuffix}`}
                  className="rounded-lg border border-gray-200 bg-white p-4 text-sm font-semibold text-gray-800 transition-colors hover:border-primary hover:text-primary"
                >
                  {s.title}
                </Link>
              ))}
              <Link
                href={`${indexPath}${langSuffix}`}
                className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-sm font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
              >
                {ui.links.lettersIndex} →
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

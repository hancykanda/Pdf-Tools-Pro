import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ListChecks,
  Mail,
  Paperclip,
  Send,
  Timer,
} from 'lucide-react';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { LOCALE_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { cvFaqSchema, cvJsonLd } from '@/lib/cv/schema';
import { emailPath } from '@/lib/cv-emails/content';
import { jobLabel } from '@/lib/cv-emails/jobs';
import { emailUi } from '@/lib/cv-emails/ui';
import type { ApplicationEmailContent } from '@/lib/cv-emails/types';
import EmailComposer from './EmailComposer';

export interface EmailRelatedLink {
  href: string;
  label: string;
}

export interface EmailRelatedJob {
  job: string;
  locale: CvLocale;
  available: CvLocale[];
}

interface EmailPageViewProps {
  country: CvCountry;
  locale: CvLocale;
  job: string;
  content: ApplicationEmailContent;
  /** Locales with publishable content for this job (language switcher). */
  available: CvLocale[];
  breadcrumbs: { name: string; path: string }[];
  relatedLinks: EmailRelatedLink[];
  relatedJobs: EmailRelatedJob[];
}

/**
 * Guide page for one application-email combo.
 *
 * The composer is the tool surface and never carries an ad; `CvAdSlot` is
 * rendered once, inside the guide content below it.
 */
export default function EmailPageView({
  country,
  locale,
  job,
  content,
  available,
  breadcrumbs,
  relatedLinks,
  relatedJobs,
}: EmailPageViewProps) {
  const ui = emailUi(locale);
  const basePath = `/cv/${country}/application-emails/${job}`;
  const faqs = content.faq.map((item) => ({ question: item.q, answer: item.a }));

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(cvFaqSchema(faqs)) }}
      />

      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} />

      <header className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#450425]/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c0632]">
          <Mail className="h-3.5 w-3.5" />
          {ui.job.badge}
        </span>
        <h1 className="text-3xl font-bold text-brand-dark">{content.title}</h1>
        {content.description.map((paragraph, index) => (
          <p key={index} className="text-gray-700">
            {paragraph}
          </p>
        ))}
        {available.length > 1 && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{ui.job.viewIn}</span>
            {available.map((loc) => (
              <Link
                key={loc}
                href={emailPath(country, job, loc)}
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

      {/* Tool surface — no ads inside or around the composer */}
      <section aria-labelledby="cv-email-composer-heading">
        <h2 id="cv-email-composer-heading" className="sr-only">
          {ui.composer.heading}
        </h2>
        <EmailComposer
          country={country}
          locale={locale}
          content={content}
          jobLabel={jobLabel(job, locale)}
        />
      </section>

      {/* Guide content — the only place this page renders an ad */}
      <section aria-labelledby="cv-email-guide-heading" className="space-y-8">
        <h2 id="cv-email-guide-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.job.subjectHeading}
        </h2>

        <div className="space-y-3">
          <ul className="space-y-2">
            {content.subjectLines.map((line) => (
              <li
                key={line}
                className="flex items-start gap-2 rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800"
              >
                <Copy className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gray-600">{ui.job.subjectNote}</p>
        </div>

        <CvAdSlot format="responsive" />

        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-xl font-semibold text-brand-dark">
            <Paperclip className="h-5 w-5 text-[#450425]" aria-hidden="true" />
            {ui.job.attachmentsHeading}
          </h3>
          <ul className="space-y-3">
            {content.attachments.map((item) => (
              <li key={item.file} className="rounded-xl border border-gray-200 bg-white p-4">
                <p className="flex items-start gap-2 text-sm font-semibold text-gray-900">
                  <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-[#450425]" aria-hidden="true" />
                  {item.file}
                </p>
                <p className="mt-1 pl-6 text-sm leading-relaxed text-gray-600">{item.note}</p>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gray-600">{ui.job.attachmentsNote}</p>
        </div>

        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-xl font-semibold text-brand-dark">
            <Send className="h-5 w-5 text-[#450425]" aria-hidden="true" />
            {ui.job.followUpHeading}
          </h3>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <Timer className="h-4 w-4 text-[#450425]" aria-hidden="true" />
              {ui.job.followUpTiming}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-6 text-sm text-gray-600">
              {content.followUp.timing.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-semibold text-gray-900">{ui.job.followUpSubject}</p>
            <p className="mt-1 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
              {content.followUp.subject}
            </p>
            <p className="mt-3 text-sm font-semibold text-gray-900">{ui.job.followUpBody}</p>
            <p
              className="mt-1 whitespace-pre-line rounded-lg bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-700"
            >
              {content.followUp.body}
            </p>
          </div>
          <p className="text-sm text-gray-600">{ui.composer.editNote}</p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-brand-dark">{ui.job.tipsHeading}</h3>
          <ul className="list-disc space-y-2 pl-5 text-gray-700">
            {content.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="cv-email-faq-heading" className="space-y-4">
        <h2 id="cv-email-faq-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.job.faqHeading}
        </h2>
        <div className="space-y-3">
          {content.faq.map((item) => (
            <details key={item.q} open className="rounded-xl border border-gray-200 bg-white p-4">
              <summary className="cursor-pointer font-semibold text-brand-dark">{item.q}</summary>
              <p className="mt-2 leading-relaxed text-gray-700">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section aria-labelledby="cv-email-related-heading" className="space-y-4">
        <h2 id="cv-email-related-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.job.relatedHeading}
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {relatedLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex h-full items-center justify-between rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
              >
                <span className="font-semibold text-brand-dark">{link.label}</span>
                <ArrowRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {relatedJobs.length > 0 && (
        <section aria-labelledby="cv-email-other-heading" className="space-y-4">
          <h2 id="cv-email-other-heading" className="text-2xl font-semibold text-brand-dark">
            {ui.job.otherJobs}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {relatedJobs.map((entry) => (
              <li key={entry.job}>
                <Link
                  href={emailPath(country, entry.job, entry.locale)}
                  className="flex h-full items-center justify-between rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-brand-dark">
                    <CheckCircle2 className="h-4 w-4 text-[#450425]" aria-hidden="true" />
                    {jobLabel(entry.job, locale)}
                  </span>
                  <ArrowRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

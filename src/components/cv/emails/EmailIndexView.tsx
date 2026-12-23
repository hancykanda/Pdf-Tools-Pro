import Link from 'next/link';
import { ArrowRight, Mail } from 'lucide-react';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { LOCALE_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { emailPath } from '@/lib/cv-emails/content';
import { jobDescription, jobLabel, localizedCountryName } from '@/lib/cv-emails/jobs';
import type { EmailJobEntry } from '@/lib/cv-emails/content';
import { emailUi, fillCopy } from '@/lib/cv-emails/ui';

interface EmailIndexViewProps {
  country: CvCountry;
  locale: CvLocale;
  jobs: EmailJobEntry[];
  /** Locales with at least one guide for this country (language switcher). */
  locales: CvLocale[];
  breadcrumbs: { name: string; path: string }[];
  relatedLinks: { href: string; label: string }[];
}

/** Country landing page for the application-email guides. No ads on this view. */
export default function EmailIndexView({
  country,
  locale,
  jobs,
  locales,
  breadcrumbs,
  relatedLinks,
}: EmailIndexViewProps) {
  const ui = emailUi(locale);
  const indexPath = `/cv/${country}/application-emails`;

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />
      <CvToolNav country={country} locale={locale} />

      <header className="space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#450425]/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5c0632]">
          <Mail className="h-3.5 w-3.5" />
          {ui.breadcrumbEmails}
        </span>
        <h1 className="text-3xl font-bold text-brand-dark">
          {fillCopy(ui.indexTitle, { country: localizedCountryName(country, locale) })}
        </h1>
        <p className="text-gray-700">
          {fillCopy(ui.indexIntro, { country: localizedCountryName(country, locale) })}
        </p>
        <p className="text-sm text-gray-600">
          {fillCopy(ui.jobsAvailable, {
            count: jobs.length,
            language: LOCALE_CONFIG[locale].nativeLabel,
            country: localizedCountryName(country, locale),
          })}
        </p>
        {locales.length > 1 && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>{ui.job.viewIn}</span>
            {locales.map((loc) => (
              <Link
                key={loc}
                href={loc === locale ? indexPath : `${indexPath}?lang=${loc}`}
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

      <section aria-labelledby="cv-email-jobs-heading" className="space-y-4">
        <h2 id="cv-email-jobs-heading" className="text-2xl font-semibold text-brand-dark">
          {ui.jobsHeading}
        </h2>
        {jobs.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {jobs.map((entry) => (
              <li key={entry.job}>
                <Link
                  href={emailPath(country, entry.job, entry.locale)}
                  className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-primary"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-brand-dark">
                    <Mail className="h-4 w-4 text-[#450425]" aria-hidden="true" />
                    {jobLabel(entry.job, locale)}
                  </span>
                  <span className="mt-1 text-sm text-gray-600">
                    {jobDescription(entry.job, locale)}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    {ui.readGuide} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
            {ui.empty}
          </p>
        )}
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
    </main>
  );
}

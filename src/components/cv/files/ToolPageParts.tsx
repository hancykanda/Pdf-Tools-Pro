import Link from 'next/link';
import { cvFaqSchema, cvJsonLd } from '@/lib/cv/schema';
import type { CvToolFaq } from './types';

/**
 * Presentational building blocks shared by the three CV file-tool pages.
 * Server components: they only render localized text passed down from the
 * page. Colors follow the CV section chrome (#2a0a1a / #5c0632 / #fbf2f5).
 */

export function ToolHeader({
  badge,
  badgeIcon: BadgeIcon,
  heading,
  intro,
}: {
  badge: string;
  badgeIcon?: React.ComponentType<{ className?: string }>;
  heading: string;
  intro: string;
}) {
  return (
    <header className="mt-5 overflow-hidden rounded-3xl bg-[#5c0632] text-white shadow-lg ring-1 ring-[#450425]">
      <div className="border-b-[3px] border-[#c8a45c] px-5 py-8 sm:px-8 sm:py-10">
        <p className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#e8c88a]">
          {BadgeIcon && <BadgeIcon className="h-3.5 w-3.5" aria-hidden="true" />}
          {badge}
        </p>
        <h1 className="max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
          {heading}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{intro}</p>
      </div>
    </header>
  );
}

export function HowToSteps({
  heading,
  steps,
}: {
  heading: string;
  steps: string[];
}) {
  if (steps.length === 0) return null;
  return (
    <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:p-6" aria-label={heading}>
      <h2 className="font-display text-xl font-bold text-[#2a0a1a]">{heading}</h2>
      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5c0632]/10 text-xs font-bold text-[#5c0632]">
              {index + 1}
            </span>
            <span className="text-sm leading-relaxed text-[#6d4b5c]">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function GuideSection({ heading, body }: { heading: string; body: string }) {
  return (
    <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5 sm:p-6" aria-label={heading}>
      <h2 className="font-display text-xl font-bold text-[#2a0a1a]">{heading}</h2>
      <p className="mt-4 text-sm leading-relaxed text-[#6d4b5c] sm:text-base">{body}</p>
    </section>
  );
}

/**
 * FAQ accordion with FAQPage JSON-LD (Google renders these as rich results).
 */
export function FaqSection({ heading, faqs }: { heading: string; faqs: CvToolFaq[] }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-label={heading}>
      <h2 className="font-display text-xl font-bold text-[#2a0a1a]">{heading}</h2>
      <div className="mt-4 space-y-3">
        {faqs.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-2xl border border-[#ecd8e1] bg-white px-5 py-4"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold text-[#2a0a1a] marker:hidden sm:text-base">
              {faq.question}
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-[#6d4b5c]">{faq.answer}</p>
          </details>
        ))}
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(cvFaqSchema(faqs)) }}
      />
    </section>
  );
}

export interface RelatedLink {
  href: string;
  label: string;
  description?: string;
  icon: React.ComponentType<{ className?: string }>;
  primary?: boolean;
}

/** Grid of internal links to the neighbouring CV/PDF tools. */
export function RelatedLinks({ heading, links }: { heading: string; links: RelatedLink[] }) {
  return (
    <section aria-label={heading}>
      <h2 className="font-display text-xl font-bold text-[#2a0a1a]">{heading}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`group flex items-start gap-3 rounded-2xl border p-4 text-sm font-semibold transition ${
                link.primary
                  ? 'border-[#5c0632] bg-[#5c0632] text-white hover:bg-[#450425]'
                  : 'border-[#ecd8e1] bg-white text-[#2a0a1a] hover:border-[#5c0632]/40 hover:bg-[#fbf2f5]'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  link.primary ? 'bg-white/15 text-white' : 'bg-[#fbf2f5] text-[#5c0632]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 leading-snug">
                {link.label}
                {link.description && (
                  <span
                    className={`mt-1 block text-xs font-normal ${
                      link.primary ? 'text-white/80' : 'text-[#6d4b5c]'
                    }`}
                  >
                    {link.description}
                  </span>
                )}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Small in-memory privacy line shown under both tool panels. */
export function PrivacyNote({ text }: { text: string }) {
  return (
    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#6d4b5c]">
      <svg
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5c0632]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <span>{text}</span>
    </p>
  );
}

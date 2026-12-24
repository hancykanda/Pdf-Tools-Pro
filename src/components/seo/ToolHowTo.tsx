import Link from 'next/link';
import { JsonLd, howToJsonLd, faqJsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { toolContent as richContent } from '@/lib/toolsContent';
import { toolContent as baseContent } from '@/lib/toolContent';

const labelFor = (slug: string) => baseContent[slug]?.name ?? slug.replace(/-/g, ' ');

const RELATED = ['pdf-to-word', 'word-to-pdf', 'jpg-to-pdf', 'pdf-to-jpg', 'compress', 'merge', 'split', 'pdf-to-excel', 'excel-to-pdf', 'rotate-pdf', 'unlock-pdf', 'sign-pdf'];

/**
 * Renders the SEO content for a tool page: intro, how-to steps, FAQ, related
 * tools and HowTo + FAQ + WebApplication + Breadcrumb structured data.
 * Content comes from the rich `toolsContent` map (falls back to `toolContent`).
 */
export function ToolHowTo({ slug }: { slug: string }) {
  const rich = richContent[slug];
  const base = baseContent[slug];
  if (!rich && !base) return null;

  const name = base?.name ?? labelFor(slug);
  const description = rich?.description ?? base?.description ?? '';
  const steps = (rich?.steps ?? base?.steps ?? []).map((s) => ({ name: s.name, text: s.text }));
  const faqs = rich?.faqs ?? base?.faqs ?? [];
  const supplies = rich?.supplies ?? base?.supplies ?? [];
  const totalTime = rich ? `PT${Math.max(1, rich.timeMinutes || 2)}M` : (base?.totalTime ?? 'PT2M');
  const related = RELATED.filter((s) => s !== slug && richContent[s]);

  const webAppJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: `https://zevpdf.com/tools/${slug}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any (web browser)',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: 'ZevPdf', url: 'https://zevpdf.com' },
  };

  return (
    <>
      <JsonLd
        data={[
          howToJsonLd({ name, description, steps, supplies, totalTime }),
          faqJsonLd(faqs),
          webAppJsonLd,
        ]}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Tools', path: '/tools' },
          { name, path: `/tools/${slug}` },
        ])}
      />

      <section aria-labelledby={`${slug}-about`} className="mt-12 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
        <h2 id={`${slug}-about`} className="font-display text-2xl font-extrabold text-[#450425] mb-3">
          {name} — free online
        </h2>
        <p className="text-gray-700 leading-relaxed">{description}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-3 text-sm text-gray-600">
          <li>✓ Free with no sign-up</li>
          <li>✓ Works on phone and desktop</li>
          <li>✓ Files removed after processing</li>
        </ul>
      </section>

      <section aria-labelledby={`${slug}-howto`} className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
        <h2 id={`${slug}-howto`} className="font-display text-2xl font-extrabold text-[#450425] mb-4">
          How to use {name}
        </h2>
        <ol className="space-y-3 text-gray-700">
          {steps.map((s, i) => (
            <li key={s.name} className="leading-relaxed">
              <span className="font-semibold text-brand-dark">Step {i + 1} — {s.name}:</span> {s.text}
            </li>
          ))}
        </ol>
        {supplies.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
            <span>You need: {supplies.join(', ')}</span>
            {rich && <span>Typical time: about {rich.timeMinutes || 2} minute{(rich.timeMinutes || 2) === 1 ? '' : 's'}</span>}
          </div>
        )}
      </section>

      <section aria-labelledby={`${slug}-faq`} className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
        <h2 id={`${slug}-faq`} className="font-display text-2xl font-extrabold text-[#450425] mb-4">
          Frequently asked questions
        </h2>
        <div className="space-y-4">
          {faqs.map((f) => (
            <div key={f.question} className="border-l-4 border-[#c8a45c] pl-4">
              <p className="font-semibold text-gray-900">{f.question}</p>
              <p className="text-sm text-gray-600 leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section aria-labelledby={`${slug}-related`} className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
          <h2 id={`${slug}-related`} className="font-display text-2xl font-extrabold text-[#450425] mb-4">
            Related PDF tools
          </h2>
          <div className="flex flex-wrap gap-2">
            {related.map((s) => (
              <Link
                key={s}
                href={`/tools/${s}`}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[#ecd8e1] bg-[#fdf9fb] px-4 py-2 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c] hover:bg-white"
              >
                {labelFor(s)}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm text-gray-500">
            <Link href="/tools" className="font-semibold text-[#5c0632] underline">Browse all free PDF tools →</Link>
          </p>
        </section>
      )}
    </>
  );
}

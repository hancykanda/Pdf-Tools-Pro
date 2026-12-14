import { JsonLd, howToJsonLd, faqJsonLd } from '@/components/seo/JsonLd';
import { toolContent } from '@/lib/toolContent';

/** Renders HowTo + FAQ structured data and a visible how-to section for a tool slug. */
export function ToolHowTo({ slug }: { slug: string }) {
  const content = toolContent[slug];
  if (!content) return null;
  return (
    <>
      <JsonLd data={[howToJsonLd(content), faqJsonLd(content.faqs)]} />
      <section aria-labelledby={`${slug}-howto`} className="mt-12 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
        <h2 id={`${slug}-howto`} className="font-display text-2xl font-extrabold text-[#450425] mb-4">
          How to use {content.name}
        </h2>
        <ol className="space-y-3 text-gray-700">
          {content.steps.map((s) => (
            <li key={s.name} className="leading-relaxed">
              <span className="font-semibold text-brand-dark">{s.name}:</span> {s.text}
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
          <span>Supplies: {content.supplies.join(', ')}</span>
          <span>Typical time: {content.totalTime}</span>
        </div>
      </section>
      <section aria-labelledby={`${slug}-faq`} className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 sm:p-10">
        <h2 id={`${slug}-faq`} className="font-display text-2xl font-extrabold text-[#450425] mb-4">
          Frequently asked questions
        </h2>
        <div className="space-y-4">
          {content.faqs.map((f) => (
            <div key={f.question} className="border-l-4 border-[#c8a45c] pl-4">
              <p className="font-semibold text-gray-900">{f.question}</p>
              <p className="text-sm text-gray-600 leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

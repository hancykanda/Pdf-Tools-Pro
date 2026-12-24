import Link from 'next/link';
import { ArrowRight, Check, CircleHelp, ListOrdered, Sparkles } from 'lucide-react';
import { toolInfo } from '@/lib/toolInfo';

/**
 * Substantial, original informational content shown on every public tool page
 * beneath the interactive tool. Rendered server-side (no 'use client') so the
 * text is present in the initial HTML for readers and crawlers.
 */
export function ToolInfoSection({ slug }: { slug: string }) {
  const info = toolInfo[slug];
  if (!info) return null;

  return (
    <section className="max-w-4xl mx-auto mt-14 pt-10 border-t border-gray-200 text-left">
      <div className="prose prose-sm sm:prose-base max-w-none text-gray-600">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-brand-dark mb-4">
          About this tool
        </h2>
        <p className="leading-relaxed mb-8">{info.intro}</p>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark mb-3">
              <ListOrdered className="w-5 h-5 text-[#5c0632]" />
              How to use it
            </h3>
            <ol className="space-y-3 list-none p-0 m-0">
              {info.steps.map((step, i) => (
                <li key={i} className="flex gap-3 leading-relaxed">
                  <span className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-[#5c0632] text-white text-xs font-bold">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark mb-3">
              <Sparkles className="w-5 h-5 text-[#5c0632]" />
              Why use it
            </h3>
            <ul className="space-y-3 list-none p-0 m-0">
              {info.benefits.map((benefit, i) => (
                <li key={i} className="flex gap-3 leading-relaxed">
                  <Check className="w-5 h-5 shrink-0 text-[#5c0632] mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-brand-dark mb-4">
            <CircleHelp className="w-5 h-5 text-[#5c0632]" />
            Frequently asked questions
          </h3>
          <dl className="space-y-5 m-0">
            {info.faq.map((item, i) => (
              <div key={i}>
                <dt className="font-semibold text-brand-dark mb-1">{item.q}</dt>
                <dd className="m-0 leading-relaxed">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-10 rounded-xl bg-[#fbf2f5] border border-[#ecd8e1] p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="m-0 text-sm text-gray-700">
            Ready to try it? Upload your file above — everything is processed privately in your browser.
          </p>
          <Link
            href="/tools"
            className="inline-flex min-h-[40px] items-center gap-1 px-2 text-sm font-semibold text-[#450425] hover:text-[#450425]"
          >
            Browse all tools <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { Check, Copy, BadgeCheck } from 'lucide-react';

export function BadgeEmbedCard({ slug, name, verified }: { slug: string; name: string; verified: boolean }) {
  const [copied, setCopied] = useState(false);
  const src = `https://zevpdf.com/api/schools/${slug}/badge`;
  const href = `https://zevpdf.com/schools/school/${slug}`;
  const snippet = `<a href="${href}" title="${name} on ZevPdf"><img src="${src}" alt="${name} on ZevPdf" width="260" height="64" loading="lazy"></a>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this snippet', snippet);
    }
  }

  return (
    <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#2a0a1a]">
        <BadgeCheck className="h-4 w-4 text-[#c8a45c]" /> Website badge
      </h2>
      <p className="mt-1 text-sm text-[#5c2a45]">
        Put this badge on your school website. It links parents back to your profile{verified ? ' and shows that the listing is verified.' : '.'}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={`${name} on ZevPdf`} width={260} height={64} className="rounded-xl" />
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-[#ecd8e1] px-4 py-2 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy embed code'}
        </button>
      </div>

      <pre className="mt-3 overflow-x-auto rounded-xl bg-[#fdf9fb] p-3 text-[11px] leading-relaxed text-[#5c2a45]">
        {snippet}
      </pre>
    </section>
  );
}
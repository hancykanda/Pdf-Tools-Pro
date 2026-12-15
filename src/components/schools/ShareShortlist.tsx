'use client';

import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';

export function ShareShortlist({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://zevpdf.com/schools/shortlist/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url);
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Schools shortlist', url });
        return;
      } catch {
        // fall through to copy
      }
    }
    copy();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Link copied' : 'Copy link'}
      </button>
      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]"
      >
        <Share2 className="h-4 w-4" /> Share
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`Schools shortlist on ZevPdf: ${url}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f7a4d] hover:border-[#c8a45c]"
      >
        WhatsApp
      </a>
    </div>
  );
}
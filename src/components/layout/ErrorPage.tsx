'use client';

import Link from 'next/link';
import { ArrowLeft, Home, Search, RefreshCw } from 'lucide-react';

type ErrorPageProps = {
  code: string;
  title: string;
  description: string;
  /** Show a retry button (for 5xx / runtime errors). */
  onRetry?: () => void;
};

const QUICK_LINKS = [
  { href: '/results', label: 'NECTA Results' },
  { href: '/tools', label: 'Free PDF Tools' },
  { href: '/cv', label: 'CV & Job Application Suite' },
  { href: '/schools', label: 'Schools Directory' },
  { href: '/past-papers', label: 'Past Papers' },
  { href: '/jobs', label: 'Daily Jobs' },
];

export function ErrorPage({ code, title, description, onRetry }: ErrorPageProps) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-[#fdf9fb] px-4 py-12">
      <div className="w-full max-w-2xl text-center">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-2xl bg-[#5c0632] text-4xl font-extrabold text-[#f3d9a4] shadow-lg ring-4 ring-[#c8a45c]/40">
          {code}
        </div>

        <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.2em] text-[#8a6b7b]">ZevPdf</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#450425] mb-3">{title}</h1>
        <p className="mx-auto max-w-lg text-sm sm:text-base text-gray-600 leading-relaxed mb-8">{description}</p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dcc3cf] bg-white px-5 py-3 text-sm font-bold text-[#5c0632] hover:border-[#c8a45c] hover:bg-[#fbf2f5] transition"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#450425] transition"
          >
            <Home className="h-4 w-4" /> Home
          </Link>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-xl border border-[#dcc3cf] bg-white px-5 py-3 text-sm font-semibold text-[#3a2030] hover:border-[#c8a45c] transition"
          >
            <Search className="h-4 w-4" /> Search
          </Link>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl border border-[#c8a45c] bg-[#fbf2f5] px-5 py-3 text-sm font-bold text-[#5c0632] hover:bg-[#f5e9ee] transition"
            >
              <RefreshCw className="h-4 w-4" /> Try Again
            </button>
          )}
        </div>

        <div className="border-t-2 border-[#c8a45c]/60 pt-6">
          <p className="mb-4 text-xs font-bold uppercase tracking-wide text-[#8a6b7b]">Explore ZevPdf</p>
          <div className="flex flex-wrap justify-center gap-2">
            {QUICK_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-full border border-[#ecd8e1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5c0632] hover:border-[#c8a45c] hover:bg-[#fbf2f5] transition"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

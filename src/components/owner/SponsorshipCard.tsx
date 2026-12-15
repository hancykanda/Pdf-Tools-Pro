'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Loader2, Megaphone } from 'lucide-react';

const PACKAGES = [
  { id: '30', label: '30 days', price: 'TZS 50,000' },
  { id: '90', label: '90 days', price: 'TZS 120,000' },
];

export function SponsorshipCard({
  sponsoredUntil,
  pending,
}: {
  sponsoredUntil: string | null;
  pending: { package: string; price: string | null; createdAt: string } | null;
}) {
  const router = useRouter();
  const [pkg, setPkg] = useState('30');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const activeUntil = sponsoredUntil && new Date(sponsoredUntil) > new Date() ? sponsoredUntil : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/sponsorship', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package: pkg, phone, note }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not send the request');
      setSent(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the request');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fdf6e7] text-[#c8a45c]">
          <Megaphone className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold text-[#2a0a1a]">Sponsored placement</h2>
          <p className="mt-1 text-sm text-[#5c2a45]">
            Sponsored schools are promoted on the directory and always labelled “Sponsored”. Organic ranking is never changed.
          </p>
        </div>
      </div>

      {activeUntil && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#eaf6ee] px-3 py-2 text-sm font-semibold text-[#1f7a4d]">
          <BadgeCheck className="h-4 w-4" /> Sponsored until{' '}
          {new Date(activeUntil).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      )}

      {pending ? (
        <p className="mt-4 rounded-xl bg-[#fdf6e7] px-3 py-2 text-sm text-[#8a6a25]">
          Request for {pending.price ?? `${pending.package} days`} is waiting for review. We contact you on the number you provided.
        </p>
      ) : sent ? (
        <p className="mt-4 rounded-xl bg-[#fdf6e7] px-3 py-2 text-sm text-[#8a6a25]">
          Request received. We will confirm your payment details and start the placement.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            {PACKAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPkg(p.id)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  pkg === p.id ? 'border-[#c8a45c] bg-[#fdf9fb] text-[#5c0632]' : 'border-[#ecd8e1] text-[#5c2a45] hover:border-[#c8a45c]'
                }`}
              >
                <span className="block">{p.label}</span>
                <span className="font-normal text-[#8a6b7b]">{p.price}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone for payment (optional)"
              className="rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm focus:border-[#5c0632] focus:outline-none"
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Anything we should know (optional)"
              className="rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm focus:border-[#5c0632] focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-semibold text-[#b0243f]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5c0632] px-4 py-2 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />} Request sponsorship
          </button>
          <p className="text-xs text-[#8a6b7b]">We confirm payment by mobile money before the placement starts.</p>
        </form>
      )}
    </section>
  );
}
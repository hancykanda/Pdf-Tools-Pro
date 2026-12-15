'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Sparkles, Check, AlertTriangle } from 'lucide-react';

export function FeatureSchoolCard({
  featured,
  verified,
  slug,
}: {
  featured: boolean;
  verified: boolean;
  /** Optional school slug. Admins may pass this to feature any school. */
  slug?: string;
}) {
  const router = useRouter();
  const [on, setOn] = useState(featured);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function toggle() {
    const next = !on;
    setSaving(true);
    setErr(null);
    try {
      const res = await fetch('/api/owner/feature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: next, slug }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not update');
      setOn(typeof d.featured === 'boolean' ? d.featured : next);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#ecd8e1] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-[#c8a45c]" />
          <h2 className="font-display text-lg font-bold text-[#2a0a1a]">Featured school</h2>
        </div>
        {on ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7edd8] px-3 py-1 text-xs font-semibold text-[#8a6a25]">
            <Check className="h-4 w-4" /> Featured
          </span>
        ) : (
          <span className="rounded-full bg-[#fdf9fb] px-3 py-1 text-xs font-semibold text-[#8a6b7b]">Not featured</span>
        )}
      </div>

      <p className="mt-2 text-sm text-[#5c2a45]">
        Featured schools appear in the &ldquo;Featured Institutions&rdquo; section on /schools.
      </p>

      {!verified && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#8a6a25]">
          <AlertTriangle className="h-3.5 w-3.5" /> Featuring works best after your ownership is verified.
        </p>
      )}

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={saving}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
            on
              ? 'border border-[#ecd8e1] bg-[#fdf9fb] text-[#5c0632] hover:bg-[#fbf2f5]'
              : 'bg-[#5c0632] text-white hover:bg-[#450425]'
          }`}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {saving ? 'Saving…' : on ? 'Remove from featured' : 'Feature my school'}
        </button>
        {err && <span className="text-sm font-semibold text-[#b0243f]">{err}</span>}
      </div>
    </div>
  );
}

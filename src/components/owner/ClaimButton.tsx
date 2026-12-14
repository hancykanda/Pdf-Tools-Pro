'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function ClaimButton({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claim() {
    if (!confirm(`Claim “${name}”? Only the real owner/manager of this school should claim it.`)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/owner/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not claim school');
      router.push('/owner');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not claim school');
      setLoading(false);
    }
  }

  return (
    <div>
      <button onClick={claim} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f6b46] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#0b5436] disabled:opacity-60">
        {loading && <Loader2 className="h-4 w-4 animate-spin" />} Claim
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
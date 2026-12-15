'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function AdminSchoolTrustActions({
  schoolId,
  verified,
  sponsored,
}: {
  schoolId: string;
  verified: boolean;
  sponsored: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(action: string) {
    setBusy(action);
    try {
      const res = await fetch('/api/admin/schools/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolId, action }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Action failed');
      }
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  const btn = 'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        onClick={() => act(verified ? 'unverify-listing' : 'verify-listing')}
        disabled={!!busy}
        className={`${btn} ${verified ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
      >
        {busy === 'verify-listing' || busy === 'unverify-listing' ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
        {verified ? 'Remove verified' : 'Mark verified'}
      </button>
      <button
        onClick={() => act(sponsored ? 'unsponsor' : 'sponsor')}
        disabled={!!busy}
        className={`${btn} ${sponsored ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-[#fdf6e7] text-[#8a6a25] hover:bg-[#f7edd8]'}`}
      >
        {busy === 'sponsor' || busy === 'unsponsor' ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
        {sponsored ? 'End sponsorship' : 'Sponsor 30 days'}
      </button>
    </div>
  );
}
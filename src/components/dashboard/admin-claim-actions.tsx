'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function AdminClaimActions({ claimId }: { claimId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(action: 'approve' | 'reject') {
    if (action === 'reject' && !confirm('Reject this ownership claim?')) return;
    setBusy(action);
    try {
      const res = await fetch('/api/admin/claims/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimId, action }),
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

  const btn = 'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button onClick={() => act('approve')} disabled={!!busy} className={`${btn} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}>
        {busy === 'approve' && <Loader2 className="h-3 w-3 animate-spin" />} Approve
      </button>
      <button onClick={() => act('reject')} disabled={!!busy} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
        {busy === 'reject' && <Loader2 className="h-3 w-3 animate-spin" />} Reject
      </button>
    </div>
  );
}

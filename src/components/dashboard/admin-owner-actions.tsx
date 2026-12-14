'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function AdminOwnerActions({
  schoolId,
  verified,
}: {
  schoolId: string;
  verified: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(action: 'verify' | 'unverify' | 'unclaim') {
    if (action === 'unclaim' && !confirm('Remove this owner from the school?')) return;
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

  const btn = 'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {verified ? (
        <button onClick={() => act('unverify')} disabled={!!busy} className={`${btn} bg-amber-50 text-amber-700 hover:bg-amber-100`}>
          {busy === 'unverify' && <Loader2 className="h-3 w-3 animate-spin" />} Unverify
        </button>
      ) : (
        <button onClick={() => act('verify')} disabled={!!busy} className={`${btn} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}>
          {busy === 'verify' && <Loader2 className="h-3 w-3 animate-spin" />} Verify
        </button>
      )}
      <button onClick={() => act('unclaim')} disabled={!!busy} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
        {busy === 'unclaim' && <Loader2 className="h-3 w-3 animate-spin" />} Remove owner
      </button>
    </div>
  );
}
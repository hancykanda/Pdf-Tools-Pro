'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export function LeadStatusSelect({
  type,
  id,
  status,
  options,
}: {
  type: 'inquiry' | 'application';
  id: string;
  status: string;
  options: string[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [busy, setBusy] = useState(false);

  async function change(next: string) {
    setBusy(true);
    setValue(next);
    try {
      const res = await fetch('/api/owner/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, id, status: next }),
      });
      if (!res.ok) throw new Error('Could not update');
      router.refresh();
    } catch {
      setValue(status);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      {busy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8a6b7b]" />}
      <select
        value={value}
        onChange={(e) => change(e.target.value)}
        aria-label="Update status"
        className="rounded-lg border border-[#dcc3cf] bg-white px-2 py-1 text-xs font-semibold text-[#2a0a1a] focus:border-[#5c0632] focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>{o.charAt(0) + o.slice(1).toLowerCase()}</option>
        ))}
      </select>
    </span>
  );
}
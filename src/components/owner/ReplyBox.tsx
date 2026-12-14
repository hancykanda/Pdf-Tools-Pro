'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Reply } from 'lucide-react';

export function ReplyBox({ ratingId, initialReply }: { ratingId: string; initialReply: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initialReply || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function submit() {
    if (!value.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/owner/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ratingId, reply: value.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not save reply');
      }
      setSaved(true);
      setOpen(false);
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Could not save reply');
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f6b46] hover:underline">
        <Reply className="h-3.5 w-3.5" /> {initialReply ? 'Edit reply' : 'Reply publicly'}
        {saved && <span className="text-emerald-600">· saved</span>}
      </button>
    );
  }

  return (
    <div className="mt-2">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="Thank you for your feedback…"
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f6b46] focus:outline-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <button onClick={submit} disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f6b46] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Publish reply
        </button>
        <button onClick={() => setOpen(false)} className="text-sm font-semibold text-slate-500">Cancel</button>
      </div>
    </div>
  );
}
'use client';

import { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

export function SeoRunButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/seo/run', { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not start the run');
      setMessage(d.alreadyRunning ? `A run is already in progress (pid ${d.pid}).` : 'Run queued — results appear in a minute or two.');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not start the run');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={run}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#450425] disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        Run the bot now
      </button>
      {message && <p className="max-w-xs text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
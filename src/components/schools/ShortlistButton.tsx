'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Check, Loader2 } from 'lucide-react';

let cachedSlugs: string[] = [];
let hasCache = false;
let inflight: Promise<string[]> | null = null;

async function loadSavedSlugs(): Promise<string[]> {
  if (hasCache) return cachedSlugs;
  if (!inflight) {
    inflight = fetch('/api/schools/shortlist', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { slugs: [] }))
      .then((d) => {
        cachedSlugs = Array.isArray(d.slugs) ? (d.slugs as string[]) : [];
        hasCache = true;
        return cachedSlugs;
      })
      .catch(() => [] as string[])
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function ShortlistButton({
  slug,
  saved: initialSaved = false,
  compact = false,
}: {
  slug: string;
  saved?: boolean;
  compact?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One request per page load tells every card whether it is already saved.
  useEffect(() => {
    if (initialSaved) return;
    let alive = true;
    loadSavedSlugs().then((slugs) => {
      if (alive) setSaved(slugs.includes(slug));
    });
    return () => {
      alive = false;
    };
  }, [slug, initialSaved]);

  // Keep separate instances of the same school in sync (card + profile).
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ slug: string; saved: boolean }>).detail;
      if (detail?.slug === slug) setSaved(detail.saved);
    };
    window.addEventListener('zv:shortlist', handler);
    return () => window.removeEventListener('zv:shortlist', handler);
  }, [slug]);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/schools/shortlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not save');
      setSaved(!!d.saved);
      cachedSlugs = d.saved ? [...new Set([...cachedSlugs, slug])] : cachedSlugs.filter((s) => s !== slug);
      hasCache = true;
      window.dispatchEvent(new CustomEvent('zv:shortlist', { detail: { slug, saved: !!d.saved, count: d.count } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setLoading(false);
    }
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
        aria-pressed={saved}
        title={error ?? (saved ? 'Saved to shortlist' : 'Save to shortlist')}
        className={`sc-save${saved ? ' is-saved' : ''}`}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      className={`sc-save-btn${saved ? ' is-saved' : ''}`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
      {saved ? 'Saved' : 'Save school'}
      {error && <span className="sc-save-error">{error}</span>}
    </button>
  );
}
'use client';

import { useEffect } from 'react';

/** Fire-and-forget view counter; once per browser session per school. */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    // Remember the last few schools locally so the directory can recommend
    // similar profiles on the next visit. No account or server storage needed.
    try {
      const raw = document.cookie.match(/(?:^|; )zv_viewed=([^;]*)/)?.[1] ?? '';
      const seen = decodeURIComponent(raw).split(',').filter(Boolean).filter((s) => s !== slug);
      const next = [slug, ...seen].slice(0, 12);
      document.cookie = `zv_viewed=${encodeURIComponent(next.join(','))}; path=/; max-age=7776000; samesite=lax`;
    } catch {
      // cookies blocked — recommendations simply stay generic.
    }

    const key = `zv-viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // sessionStorage blocked — still count once per mount.
    }
    fetch(`/api/schools/${slug}/view`, { method: 'POST' }).catch(() => {});
  }, [slug]);
  return null;
}
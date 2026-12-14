'use client';

import { useEffect } from 'react';

/** Fire-and-forget view counter; once per browser session per school. */
export function ViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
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
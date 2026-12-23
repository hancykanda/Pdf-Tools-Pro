'use client';

import { useEffect } from 'react';
import { ErrorPage } from '@/components/layout/ErrorPage';

export default function PublicErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Stale cached JS/RSC after a deploy triggers chunk-load / Server Action
  // mismatches. One guarded hard reload fetches the current build and recovers.
  useEffect(() => {
    const msg = `${error?.message || ''} ${error?.digest || ''}`;
    if (/chunk|Server Action|hydrat|Loading CSS|Failed to fetch.*\.js/i.test(msg)) {
      try {
        const key = 'zv-err-reloaded';
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      } catch { /* ignore */ }
    }
  }, [error]);

  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred while loading this page. Try Again to reload with the latest version, go Back, or return to the home page."
      onRetry={() => window.location.reload()}
    />
  );
}

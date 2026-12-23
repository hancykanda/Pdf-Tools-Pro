'use client';

import { ErrorPage } from '@/components/layout/ErrorPage';

export default function PublicErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred while loading this page. Try Again to reload with the latest version, go Back, or return to the home page."
      onRetry={() => window.location.reload()}
    />
  );
}

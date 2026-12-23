'use client';

import { ErrorPage } from '@/components/layout/ErrorPage';

export default function RootErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      description="An unexpected error occurred on this page. Try Again to reload, go Back, or return to the home page."
      onRetry={() => window.location.reload()}
    />
  );
}

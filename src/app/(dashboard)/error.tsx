'use client';

import { ErrorPage } from '@/components/layout/ErrorPage';

export default function DashboardErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorPage
      code="500"
      title="Something went wrong"
      description="We could not load this dashboard section. Try Again, go Back, or return to the home page."
      onRetry={() => window.location.reload()}
    />
  );
}

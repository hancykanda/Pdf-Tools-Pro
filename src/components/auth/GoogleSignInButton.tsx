'use client';

import * as React from 'react';
import { authClient } from '@/lib/auth-client';

/**
 * "Continue with Google" button. Visibility is driven by the public
 * `/api/auth/google/status` flag, which reflects the admin-managed Google
 * OAuth configuration (master switch + client id/secret).
 */
export function GoogleSignInButton({ callbackURL = '/dashboard' }: { callbackURL?: string }) {
  const [enabled, setEnabled] = React.useState<boolean | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/google/status');
        const data = await res.json().catch(() => null);
        if (!cancelled) setEnabled(Boolean(data?.enabled));
      } catch {
        if (!cancelled) setEnabled(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (enabled === null || enabled === false) return null;

  async function handleClick() {
    setLoading(true);
    try {
      await authClient.signIn.social({ provider: 'google', callbackURL });
    } catch {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.4 14.7 2.4 12 2.4 6.9 2.4 2.8 6.5 2.8 11.6S6.9 20.8 12 20.8c5.3 0 8.8-3.7 8.8-9 0-.6-.06-1-.14-1.6H12z"
        />
      </svg>
      {loading ? 'Redirecting…' : 'Continue with Google'}
    </button>
  );
}

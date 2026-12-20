'use client';

import type { ReactNode } from 'react';
import { AuthUIProvider } from '@daveyplate/better-auth-ui';
import { authClient } from '@/lib/auth-client';

/** Mounted only on the sign-in page so the heavy auth-UI bundle stays off public pages. */
export function AuthUIProviderClient({ children }: { children: ReactNode }) {
  return <AuthUIProvider authClient={authClient}>{children}</AuthUIProvider>;
}

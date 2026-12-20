'use client';

import type { ReactNode } from "react";

/**
 * Public pages deliberately do NOT mount AuthUIProvider: the library pulls
 * zod + captcha SDKs + sonner + radix into the shared bundle (see the Dec 2026
 * performance audit). The sign-in page mounts it locally via
 * `AuthUIProviderClient` because `SignInForm` needs that context.
 */
export function Providers({ children }: { children: ReactNode }) {
  return children;
}

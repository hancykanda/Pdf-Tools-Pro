"use client";

import type { ReactNode } from "react";
import { AuthUIProvider } from "@daveyplate/better-auth-ui";
import { authClient } from "@/lib/auth-client";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthUIProvider authClient={authClient}>
      {children}
    </AuthUIProvider>
  );
}

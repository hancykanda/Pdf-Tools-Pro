"use client";

import type { ReactNode } from "react";
import { AuthUIProvider } from "@daveyplate/better-auth-ui";
import { authClient } from "@/lib/auth-client";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthUIProvider
      authClient={authClient}
      baseURL={process.env.NEXT_PUBLIC_APP_URL}
      signUp={{ fields: ["role"] }}
      additionalFields={{
        role: {
          type: "string",
          label: "Role",
          description: "How you'll use PDF Master — STUDENT or TEACHER.",
          placeholder: "STUDENT",
          required: false,
        },
      }}
    >
      {children}
    </AuthUIProvider>
  );
}

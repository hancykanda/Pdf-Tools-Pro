/**
 * Auth layer — Better Auth (auth + roles ONLY).
 *
 * Better Auth owns identity / sessions / roles. Subscriptions are owned by our
 * own DB (see `@/lib/subscription`) — there is NO Clerk Billing / Stripe here.
 *
 * The Prisma `User` row is the canonical application user. `getCurrentUser()`
 * resolves the Better Auth session server-side, then loads the Prisma row by
 * its `id` (Better Auth's user id IS the Prisma `User.id`).
 *
 * Passwords imported from Clerk (bcrypt) and new passwords are both stored as
 * bcrypt hashes in the `Account` row with `providerId: "credential"`. The
 * custom `verify`/`hash` below lets Better Auth transparently verify Clerk's
 * bcrypt hashes while still hashing new passwords with bcrypt.
 */
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { verifyPassword as verifyScrypt } from "better-auth/crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSubscriptionStatus } from "@/lib/subscription";
import type { User, UserRole } from "@prisma/client";

export type AppUser = User & { subscriptionActive: boolean };

const USER_ROLES: readonly UserRole[] = ["ADMIN", "TEACHER", "STUDENT"] as const;

function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}

const DEFAULT_ROLE: UserRole = isUserRole(process.env.DEFAULT_ROLE) ? process.env.DEFAULT_ROLE : "STUDENT";

/** True for Clerk's bcrypt export format (optionally `bcrypt$`-prefixed). */
function isBcryptHash(hash: string): boolean {
  const normalized = hash.startsWith("bcrypt$") ? hash.slice("bcrypt$".length) : hash;
  return /^\$2[aby]\$/.test(normalized);
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
  secret:
    process.env.BETTER_AUTH_SECRET ??
    (process.env.NODE_ENV === "production" ? undefined : "dev-only-insecure-secret-change-me"),
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  trustedOrigins: [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_APP_URL].filter(
    (v): v is string => Boolean(v),
  ),
  emailAndPassword: {
    enabled: true,
    // No email provider is configured, so don't block sign-in on verification.
    requireEmailVerification: false,
    password: {
      // Store all passwords (new + migrated) as bcrypt so verification is uniform.
      async hash(password: string) {
        return bcrypt.hash(password, 10);
      },
      async verify({ hash, password }: { hash: string; password: string }) {
        const normalized = hash.startsWith("bcrypt$") ? hash.slice("bcrypt$".length) : hash;
        if (isBcryptHash(hash)) {
          try {
            return await bcrypt.compare(password, normalized);
          } catch {
            return false;
          }
        }
        // Fallback for Better Auth's own salt:hexkey scrypt format (legacy safety).
        try {
          return await verifyScrypt({ hash, password });
        } catch {
          return false;
        }
      },
    },
  },
  user: {
    additionalFields: {
      // Captured at sign-up. Clamped to non-admin on input so a user can never
      // self-assign the ADMIN role through the client.
      role: {
        type: "string",
        required: false,
        defaultValue: DEFAULT_ROLE,
        input: true,
        transform: {
          input: (value) => {
            const v = typeof value === "string" ? value : DEFAULT_ROLE;
            return v === "ADMIN" ? "STUDENT" : v;
          },
        },
      },
    },
  },
  plugins: [nextCookies()],
});

/**
 * Returns the current application user (Prisma row + resolved subscription
 * flag) or `null` when the request is not authenticated.
 */
export async function getCurrentUser(): Promise<AppUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return null;

  const subscriptionActive =
    user.role === "ADMIN" ? true : (await getSubscriptionStatus(user.id)).active;

  return { ...user, subscriptionActive };
}

/** Throws when unauthenticated. */
export async function requireUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

/** Throws when unauthenticated or the role is not in `roles`. */
export async function requireRole(roles: UserRole[]): Promise<AppUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new Error("Not authorized");
  return user;
}

/**
 * Premium access rule (single source of truth for the app):
 * - ADMIN   -> always
 * - TEACHER -> only with an active subscription (our DB, not Clerk Billing)
 * - anyone else (STUDENT / anonymous) -> never
 */
export function hasPremiumAccess(user: AppUser | null): boolean {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role === "TEACHER") return user.subscriptionActive;
  return false;
}

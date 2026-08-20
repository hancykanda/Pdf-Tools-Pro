/**
 * Live, mutable Google OAuth credentials.
 *
 * Better Auth builds the Google social provider once at startup and reads the
 * client id/secret through this holder via getters at request time, so an
 * admin can rotate the keys from the dashboard (or the server can load them
 * from the DB on boot) without restarting the process.
 *
 * Source of truth priority: admin settings (DB) > environment variables.
 * `setGoogleCredentials` is called by the admin settings API after a save, and
 * `loadGoogleCredentials` (run from instrumentation at startup) seeds the holder
 * from the DB so env-var-free deploys still work.
 */
import { prisma } from '@/lib/prisma';

export const googleCreds = {
  clientId: process.env.GOOGLE_CLIENT_ID ?? '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  enabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
};

/** Update the live holder (called after an admin settings save). */
export function setGoogleCredentials(opts: {
  clientId?: string;
  clientSecret?: string;
  enabled?: boolean;
}): void {
  if (typeof opts.clientId === 'string') googleCreds.clientId = opts.clientId;
  if (typeof opts.clientSecret === 'string') googleCreds.clientSecret = opts.clientSecret;
  if (typeof opts.enabled === 'boolean') googleCreds.enabled = opts.enabled;
}

async function readDbValue(key: string): Promise<string> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  return row?.value?.trim() ?? '';
}

/**
 * Seed the holder from the DB (admin settings take precedence over env).
 * Best-effort: never throws. Call once at server startup (instrumentation).
 */
export async function loadGoogleCredentials(): Promise<void> {
  try {
    const [clientId, clientSecret] = await Promise.all([
      readDbValue('googleClientId'),
      readDbValue('googleClientSecret'),
    ]);
    if (clientId) googleCreds.clientId = clientId;
    if (clientSecret) googleCreds.clientSecret = clientSecret;
    googleCreds.enabled = Boolean(googleCreds.clientId && googleCreds.clientSecret);
  } catch {
    // DB unreachable at boot — fall back to the env values already seeded.
  }
}

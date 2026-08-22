/**
 * Server startup hook (Next.js instrumentation).
 *
 * Loads admin-managed Google OAuth credentials from the DB into the live
 * Better Auth holder before the first request, so env-var-free deploys still
 * get working "Sign in with Google" without a restart.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { loadGoogleCredentials } = await import('@/lib/google-credentials');
  await loadGoogleCredentials();
}

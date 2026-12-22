import { getCurrentUser } from '@/lib/auth';

/**
 * True when the signed-in user has an active subscription (admins are always
 * active). Gates DOCX export, watermark removal, extra templates and saved
 * documents. Server-only.
 */
export async function cvIsPremium(): Promise<boolean> {
  const user = await getCurrentUser();
  return !!user?.subscriptionActive;
}

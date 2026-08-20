import { NextResponse } from 'next/server';
import { isGoogleLoginAvailable } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/**
 * Public flag used by the sign-in UI to decide whether to render the
 * "Continue with Google" button. No authentication required.
 */
export async function GET() {
  try {
    const enabled = await isGoogleLoginAvailable();
    return NextResponse.json({ enabled });
  } catch {
    return NextResponse.json({ enabled: false });
  }
}

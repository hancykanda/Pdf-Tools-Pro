import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import {
  getSiteSettings,
  updateSiteSettings,
  getGoogleCredentials,
  getGoogleEnabled,
  GATEWAY_NAMES,
  type PaymentGateways,
  type GatewayConfig,
} from '@/lib/settings';
import { setGoogleCredentials } from '@/lib/google-credentials';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(['ADMIN']);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Forbidden';
    const status = /authenticat/i.test(msg) ? 401 : 403;
    return NextResponse.json({ error: msg }, { status });
  }
  const settings = await getSiteSettings();
  return NextResponse.json(settings);
}

function sanitizeGateways(input: unknown): PaymentGateways | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const result: PaymentGateways = {};
  for (const name of GATEWAY_NAMES) {
    const raw = obj[name];
    if (!raw || typeof raw !== 'object') continue;
    const g = raw as Record<string, unknown>;
    const cfg: GatewayConfig = {
      enabled: Boolean(g.enabled),
      publicKey: typeof g.publicKey === 'string' ? g.publicKey : '',
      secretKey: typeof g.secretKey === 'string' ? g.secretKey : '',
      webhookSecret: typeof g.webhookSecret === 'string' ? g.webhookSecret : '',
      instructions: typeof g.instructions === 'string' ? g.instructions : undefined,
    };
    result[name] = cfg;
  }
  return result;
}

export async function PUT(request: NextRequest) {
  try {
    await requireRole(['ADMIN']);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Forbidden';
    const status = /authenticat/i.test(msg) ? 401 : 403;
    return NextResponse.json({ error: msg }, { status });
  }

  try {
    const body = await request.json();

    const patch: Parameters<typeof updateSiteSettings>[0] = {};
    if (typeof body.siteName === 'string') patch.siteName = body.siteName;
    if (typeof body.siteTagline === 'string') patch.siteTagline = body.siteTagline;
    if (typeof body.siteLogoUrl === 'string') patch.siteLogoUrl = body.siteLogoUrl;
    if (typeof body.sitePrimaryColor === 'string') patch.sitePrimaryColor = body.sitePrimaryColor;
    if (typeof body.defaultGateway === 'string') patch.defaultGateway = body.defaultGateway;
    if (typeof body.appUrl === 'string') patch.appUrl = body.appUrl;
    if (typeof body.geminiApiKey === 'string') patch.geminiApiKey = body.geminiApiKey;
    if (typeof body.groqApiKey === 'string') patch.groqApiKey = body.groqApiKey;
    if (body.clearGeminiApiKey) patch.clearGeminiApiKey = true;
    if (body.clearGroqApiKey) patch.clearGroqApiKey = true;
    if (typeof body.geminiApiUrl === 'string') patch.geminiApiUrl = body.geminiApiUrl;
    if (typeof body.groqApiUrl === 'string') patch.groqApiUrl = body.groqApiUrl;
    if (typeof body.geminiEnabled === 'boolean') patch.geminiEnabled = body.geminiEnabled;
    if (typeof body.groqEnabled === 'boolean') patch.groqEnabled = body.groqEnabled;
    if (typeof body.googleEnabled === 'boolean') patch.googleEnabled = body.googleEnabled;
    if (typeof body.googleClientId === 'string') patch.googleClientId = body.googleClientId;
    if (typeof body.googleClientSecret === 'string') patch.googleClientSecret = body.googleClientSecret;
    if (body.clearGoogleClientSecret) patch.clearGoogleClientSecret = true;
    const gateways = sanitizeGateways(body.paymentGateways);
    if (gateways) patch.paymentGateways = gateways;

    // Free-trial configuration (edited in the admin dashboard). Forward the
    // whole object; `updateSiteSettings` validates/merges against defaults.
    if (body.freeTrial && typeof body.freeTrial === 'object') {
      patch.freeTrial = body.freeTrial as Parameters<typeof updateSiteSettings>[0]['freeTrial'];
    }

    const updated = await updateSiteSettings(patch);

    // Push the resolved Google credentials into the live Better Auth holder so
    // the change takes effect immediately (no server restart required).
    try {
      const [creds, enabled] = await Promise.all([getGoogleCredentials(), getGoogleEnabled()]);
      setGoogleCredentials({
        clientId: creds.clientId,
        clientSecret: creds.clientSecret,
        enabled: enabled && Boolean(creds.clientId && creds.clientSecret),
      });
    } catch {
      /* non-fatal */
    }

    return NextResponse.json(updated);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Save failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

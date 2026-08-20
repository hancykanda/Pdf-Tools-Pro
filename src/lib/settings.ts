/**
 * Site-wide settings store.
 *
 * Admin-editable configuration (site name, logo, primary color, and payment
 * gateway keys) lives in the `SiteSetting` table as a small key/value store.
 * Every reader merges persisted rows over safe in-code defaults so the app
 * still renders when the table is empty or the DB is unreachable.
 *
 * Server-only: imports `@/lib/prisma`. Never import from a client component.
 */
import { prisma } from '@/lib/prisma';

export const GATEWAY_NAMES = ['SONICPESA'] as const;
export type GatewayName = (typeof GATEWAY_NAMES)[number];

export type GatewayConfig = {
  enabled: boolean;
  publicKey?: string;
  secretKey?: string;
  webhookSecret?: string;
  instructions?: string;
};

export type PaymentGateways = Record<string, GatewayConfig>;

export type FreeTrialSettings = {
  /** Master switch: when off, no teacher can start a free trial. */
  enabled: boolean;
  /** Length of a trial in days (1–365; clamped on save). */
  durationDays: number;
  /** Terms & conditions shown to the teacher before they start a trial. */
  terms: string;
};

export type SiteSettings = {
  siteName: string;
  siteTagline: string;
  /** Data URL or absolute URL for the site logo. Empty = use the text wordmark. */
  siteLogoUrl: string;
  sitePrimaryColor: string;
  defaultGateway: string;
  /** Public origin (https://…) used to build gateway webhook + redirect URLs. */
  appUrl: string;
  paymentGateways: PaymentGateways;
  /** Free-trial configuration (teacher-only, opt-in via the subscription UI). */
  freeTrial: FreeTrialSettings;
  /** Gemini API key (masked in this object; raw resolved via getGeminiApiKey). */
  geminiApiKey: string;
  /** Groq API key (masked in this object; raw resolved via getGroqApiKey). */
  groqApiKey: string;
  /** Where admins obtain a Gemini key (shown as a link in the UI). */
  geminiApiUrl: string;
  /** Where admins obtain a Groq key (shown as a link in the UI). */
  groqApiUrl: string;
  /** Master on/off switch for the Gemini provider (admin-controlled). */
  geminiEnabled: boolean;
  /** Master on/off switch for the Groq provider (admin-controlled). */
  groqEnabled: boolean;
  /** Master on/off switch for "Sign in with Google". */
  googleEnabled: boolean;
  /** Google OAuth client id (not secret; safe to surface to admins). */
  googleClientId: string;
  /** Google OAuth client secret (masked in this object; raw via getGoogleClientSecret). */
  googleClientSecret: string;
};

export const DEFAULT_FREE_TRIAL: FreeTrialSettings = {
  enabled: false,
  durationDays: 14,
  terms: '',
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'PDF Master',
  siteTagline: 'Pro Document Platform',
  siteLogoUrl: '',
  sitePrimaryColor: '#E11D48',
  defaultGateway: 'SONICPESA',
  appUrl: '',
  geminiApiKey: '',
  groqApiKey: '',
  geminiApiUrl: 'https://aistudio.google.com/apikey',
  groqApiUrl: 'https://console.groq.com/keys',
  geminiEnabled: true,
  groqEnabled: true,
  googleEnabled: false,
  googleClientId: '',
  googleClientSecret: '',
  paymentGateways: {
    SONICPESA: { enabled: false, publicKey: '', secretKey: '', webhookSecret: '' },
  },
  freeTrial: { ...DEFAULT_FREE_TRIAL },
};

export type SiteSettingsInput = Partial<SiteSettings> & {
  /** When true, clears the stored Gemini key (ignores `geminiApiKey`). */
  clearGeminiApiKey?: boolean;
  /** When true, clears the stored Groq key (ignores `groqApiKey`). */
  clearGroqApiKey?: boolean;
  /** When true, clears the stored Gemini "get key" URL (resets to default). */
  clearGeminiApiUrl?: boolean;
  /** When true, clears the stored Groq "get key" URL (resets to default). */
  clearGroqApiUrl?: boolean;
  /** When true/false, sets the Gemini provider enabled state. */
  geminiEnabled?: boolean;
  /** When true/false, sets the Groq provider enabled state. */
  groqEnabled?: boolean;
  /** When true/false, sets the Google login enabled state. */
  googleEnabled?: boolean;
  /** Google OAuth client id. */
  googleClientId?: string;
  /** Google OAuth client secret. */
  googleClientSecret?: string;
  /** When true, clears the stored Google client secret (ignores googleClientSecret). */
  clearGoogleClientSecret?: boolean;
};

function defaultGateways(): PaymentGateways {
  return JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS.paymentGateways));
}

/** Reads all rows into a `key -> value` map. Empty on any error. */
async function readRows(): Promise<Record<string, string>> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    for (const row of rows) map[row.key] = row.value;
    return map;
  } catch {
    return {};
  }
}

function parseJson<T>(raw: string | undefined, fallback: T): T {
  if (raw === undefined) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Parse a stored 'true'/'false' string into a boolean (default true). */
function parseBool(raw: string | undefined, fallback = true): boolean {
  if (raw === undefined) return fallback;
  return raw.trim().toLowerCase() !== 'false';
}

/** Mask a secret for display: returns "" when empty, else "••••wxyz". */
function maskKey(raw: string | undefined): string {
  const v = (raw ?? '').trim();
  if (!v) return '';
  if (v.length <= 4) return `••••${v}`;
  return `••••${v.slice(-4)}`;
}

/** Full settings object: persisted values merged over defaults. */
export async function getSiteSettings(): Promise<SiteSettings> {
  const rows = await readRows();
  const gateways = defaultGateways();
  const stored = parseJson<PaymentGateways>(rows.paymentGateways, {});
  for (const name of GATEWAY_NAMES) {
    if (stored[name]) {
      gateways[name] = { ...gateways[name], ...stored[name] };
    }
  }
  const storedTrial = parseJson<FreeTrialSettings>(rows.freeTrial, DEFAULT_FREE_TRIAL);
  const trial: FreeTrialSettings = {
    enabled: storedTrial.enabled ?? DEFAULT_FREE_TRIAL.enabled,
    durationDays: clampDays(storedTrial.durationDays ?? DEFAULT_FREE_TRIAL.durationDays),
    terms: typeof storedTrial.terms === 'string' ? storedTrial.terms : DEFAULT_FREE_TRIAL.terms,
  };

  const geminiEffective =
    rows.geminiApiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || '';
  const groqEffective =
    rows.groqApiKey?.trim() || process.env.GROQ_API_KEY?.trim() || '';

  return {
    siteName: rows.siteName ?? DEFAULT_SITE_SETTINGS.siteName,
    siteTagline: rows.siteTagline ?? DEFAULT_SITE_SETTINGS.siteTagline,
    siteLogoUrl: rows.siteLogoUrl ?? DEFAULT_SITE_SETTINGS.siteLogoUrl,
    sitePrimaryColor: rows.sitePrimaryColor ?? DEFAULT_SITE_SETTINGS.sitePrimaryColor,
    defaultGateway: rows.defaultGateway ?? DEFAULT_SITE_SETTINGS.defaultGateway,
    appUrl: rows.appUrl ?? DEFAULT_SITE_SETTINGS.appUrl,
    paymentGateways: gateways,
    freeTrial: trial,
    geminiApiKey: maskKey(geminiEffective),
    groqApiKey: maskKey(groqEffective),
    geminiApiUrl: rows.geminiApiUrl ?? DEFAULT_SITE_SETTINGS.geminiApiUrl,
    groqApiUrl: rows.groqApiUrl ?? DEFAULT_SITE_SETTINGS.groqApiUrl,
    geminiEnabled: parseBool(rows.geminiEnabled, true),
    groqEnabled: parseBool(rows.groqEnabled, true),
    googleEnabled: parseBool(rows.googleEnabled, false),
    googleClientId: rows.googleClientId ?? '',
    googleClientSecret: maskKey(rows.googleClientSecret || process.env.GOOGLE_CLIENT_SECRET),
  };
}

/** Clamps trial length to a sane range (1–365 days). */
export function clampDays(days: unknown): number {
  const n = Math.floor(Number(days));
  if (!Number.isFinite(n)) return DEFAULT_FREE_TRIAL.durationDays;
  return Math.max(1, Math.min(365, n));
}

/** Upserts each provided key. Unknown keys are ignored. */
export async function updateSiteSettings(input: SiteSettingsInput): Promise<SiteSettings> {
  const updates: Array<{ key: string; value: string }> = [];

  if (typeof input.siteName === 'string') {
    updates.push({ key: 'siteName', value: input.siteName.trim().slice(0, 80) });
  }
  if (typeof input.siteTagline === 'string') {
    updates.push({ key: 'siteTagline', value: input.siteTagline.trim().slice(0, 120) });
  }
  if (typeof input.siteLogoUrl === 'string') {
    updates.push({ key: 'siteLogoUrl', value: input.siteLogoUrl.slice(0, 2_000_000) });
  }
  if (typeof input.sitePrimaryColor === 'string') {
    updates.push({ key: 'sitePrimaryColor', value: input.sitePrimaryColor.slice(0, 32) });
  }
  if (typeof input.defaultGateway === 'string') {
    updates.push({ key: 'defaultGateway', value: input.defaultGateway });
  }
  if (typeof input.appUrl === 'string') {
    updates.push({ key: 'appUrl', value: input.appUrl.trim().slice(0, 2_000) });
  }

  // AI provider keys. Empty value with no clear flag = leave unchanged, so we
  // never wipe a key when the admin simply re-saves without typing a new one.
  if (input.clearGeminiApiKey) {
    updates.push({ key: 'geminiApiKey', value: '' });
  } else if (typeof input.geminiApiKey === 'string' && input.geminiApiKey.trim().length > 0) {
    updates.push({ key: 'geminiApiKey', value: input.geminiApiKey.trim() });
  }
  if (input.clearGroqApiKey) {
    updates.push({ key: 'groqApiKey', value: '' });
  } else if (typeof input.groqApiKey === 'string' && input.groqApiKey.trim().length > 0) {
    updates.push({ key: 'groqApiKey', value: input.groqApiKey.trim() });
  }

  // "Get API key" URLs. Empty + clear flag resets to the default; otherwise a
  // non-empty value is stored.
  if (input.clearGeminiApiUrl) {
    updates.push({ key: 'geminiApiUrl', value: DEFAULT_SITE_SETTINGS.geminiApiUrl });
  } else if (typeof input.geminiApiUrl === 'string' && input.geminiApiUrl.trim().length > 0) {
    updates.push({ key: 'geminiApiUrl', value: input.geminiApiUrl.trim().slice(0, 2_000) });
  }
  if (input.clearGroqApiUrl) {
    updates.push({ key: 'groqApiUrl', value: DEFAULT_SITE_SETTINGS.groqApiUrl });
  } else if (typeof input.groqApiUrl === 'string' && input.groqApiUrl.trim().length > 0) {
    updates.push({ key: 'groqApiUrl', value: input.groqApiUrl.trim().slice(0, 2_000) });
  }

  // Provider master on/off switches.
  if (typeof input.geminiEnabled === 'boolean') {
    updates.push({ key: 'geminiEnabled', value: input.geminiEnabled ? 'true' : 'false' });
  }
  if (typeof input.groqEnabled === 'boolean') {
    updates.push({ key: 'groqEnabled', value: input.groqEnabled ? 'true' : 'false' });
  }

  // Google login master switch.
  if (typeof input.googleEnabled === 'boolean') {
    updates.push({ key: 'googleEnabled', value: input.googleEnabled ? 'true' : 'false' });
  }
  if (typeof input.googleClientId === 'string') {
    updates.push({ key: 'googleClientId', value: input.googleClientId.trim().slice(0, 2_000) });
  }
  if (input.clearGoogleClientSecret) {
    updates.push({ key: 'googleClientSecret', value: '' });
  } else if (
    typeof input.googleClientSecret === 'string' &&
    input.googleClientSecret.trim().length > 0
  ) {
    updates.push({ key: 'googleClientSecret', value: input.googleClientSecret.trim() });
  }

  if (input.paymentGateways && typeof input.paymentGateways === 'object') {
    const merged = defaultGateways();
    const current = await getSiteSettings();
    for (const name of GATEWAY_NAMES) {
      const incoming = input.paymentGateways[name];
      if (incoming && typeof incoming === 'object') {
        merged[name] = { ...merged[name], ...current.paymentGateways[name], ...incoming };
      }
    }
    updates.push({ key: 'paymentGateways', value: JSON.stringify(merged) });
  }

  if (input.freeTrial && typeof input.freeTrial === 'object') {
    const current = await getSiteSettings();
    const incoming = input.freeTrial;
    const merged: FreeTrialSettings = {
      enabled: Boolean(incoming.enabled ?? current.freeTrial.enabled),
      durationDays: clampDays(incoming.durationDays ?? current.freeTrial.durationDays),
      terms: typeof incoming.terms === 'string' ? incoming.terms.slice(0, 10_000) : current.freeTrial.terms,
    };
    updates.push({ key: 'freeTrial', value: JSON.stringify(merged) });
  }

  for (const u of updates) {
    await prisma.siteSetting.upsert({
      where: { key: u.key },
      create: { key: u.key, value: u.value },
      update: { value: u.value },
    });
  }

  return getSiteSettings();
}

export type SiteBranding = Pick<SiteSettings, 'siteName' | 'siteTagline' | 'siteLogoUrl' | 'sitePrimaryColor'>;

/** Lightweight branding subset used by public + dashboard shells. */
export async function getSiteBranding(): Promise<SiteBranding> {
  const s = await getSiteSettings();
  return {
    siteName: s.siteName,
    siteTagline: s.siteTagline,
    siteLogoUrl: s.siteLogoUrl,
    sitePrimaryColor: s.sitePrimaryColor,
  };
}

/**
 * Webhook secret for a gateway, sourced from admin settings first and the
 * environment as a fallback (so existing deploys keep working).
 */
export async function getGatewaySecret(gateway: string): Promise<string> {
  const name = GATEWAY_NAMES.find((g) => g === gateway);
  if (!name) return '';
  const settings = await getSiteSettings();
  const fromDb = settings.paymentGateways[name]?.webhookSecret?.trim();
  if (fromDb) return fromDb;

  const envMap: Record<string, string> = {
    SONICPESA: 'SONICPESA_WEBHOOK_SECRET',
  };
  return (process.env[envMap[name]] ?? '').trim();
}

/** Public origin for building gateway webhook/redirect URLs (settings → env). */
export async function getAppUrl(): Promise<string> {
  const settings = await getSiteSettings();
  return (settings.appUrl || process.env.APP_URL || '').trim().replace(/\/$/, '');
}

/**
 * Gemini API key: admin setting first, environment variable as fallback.
 * Used by the LLM helpers so admins can configure providers from the dashboard.
 */
export async function getGeminiApiKey(): Promise<string> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'geminiApiKey' } });
    const db = row?.value?.trim();
    if (db) return db;
  } catch {
    /* fall through to env */
  }
  return (process.env.GEMINI_API_KEY ?? '').trim();
}

/**
 * Groq API key: admin setting first, environment variable as fallback.
 * Used by the Exam Editor header extraction (primary small-model provider).
 */
export async function getGroqApiKey(): Promise<string> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'groqApiKey' } });
    const db = row?.value?.trim();
    if (db) return db;
  } catch {
    /* fall through to env */
  }
  return (process.env.GROQ_API_KEY ?? '').trim();
}

/**
 * Gemini provider master switch: admin setting first (defaults to ON when
 * unset). When off, the Exam Editor skips Gemini entirely.
 */
export async function getGeminiEnabled(): Promise<boolean> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'geminiEnabled' } });
    if (row == null) return true;
    return row.value.trim().toLowerCase() !== 'false';
  } catch {
    return true;
  }
}

/**
 * Groq provider master switch: admin setting first (defaults to ON when
 * unset). When off, the Exam Editor skips Groq and uses Gemini (if enabled).
 */
export async function getGroqEnabled(): Promise<boolean> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'groqEnabled' } });
    if (row == null) return true;
    return row.value.trim().toLowerCase() !== 'false';
  } catch {
    return true;
  }
}

/**
 * API key (bearer token) for a gateway, sourced from the admin "Secret Key"
 * field first and the environment as a fallback.
 */
export async function getGatewayApiKey(gateway: string): Promise<string> {
  const name = GATEWAY_NAMES.find((g) => g === gateway);
  if (!name) return '';
  const settings = await getSiteSettings();
  const fromDb = settings.paymentGateways[name]?.secretKey?.trim();
  if (fromDb) return fromDb;

  const envMap: Record<string, string> = {
    SONICPESA: 'SONICPESA_API_KEY',
  };
  return (process.env[envMap[name]] ?? '').trim();
}

/**
 * Google login master switch: admin setting first (defaults to OFF when
 * unset). When off, the sign-in UI hides the "Continue with Google" button.
 */
export async function getGoogleEnabled(): Promise<boolean> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: 'googleEnabled' } });
    if (row == null) return false;
    return row.value.trim().toLowerCase() !== 'false';
  } catch {
    return false;
  }
}

/**
 * Resolved Google credentials for the Better Auth provider.
 * Admin setting first (DB), environment variables as fallback.
 */
export async function getGoogleCredentials(): Promise<{ clientId: string; clientSecret: string }> {
  try {
    const [idRow, secretRow] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { key: 'googleClientId' } }),
      prisma.siteSetting.findUnique({ where: { key: 'googleClientSecret' } }),
    ]);
    const clientId = idRow?.value?.trim() || process.env.GOOGLE_CLIENT_ID?.trim() || '';
    const clientSecret = secretRow?.value?.trim() || process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
    return { clientId, clientSecret };
  } catch {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID?.trim() || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || '',
    };
  }
}

/**
 * Whether Google login is fully configured and should be offered to users:
 * the master switch is ON and both a client id and secret are present
 * (admin setting or environment).
 */
export async function isGoogleLoginAvailable(): Promise<boolean> {
  const enabled = await getGoogleEnabled();
  if (!enabled) return false;
  const { clientId, clientSecret } = await getGoogleCredentials();
  return Boolean(clientId && clientSecret);
}

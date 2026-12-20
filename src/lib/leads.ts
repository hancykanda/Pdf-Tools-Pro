import { createHash } from 'node:crypto';
import { headers } from 'next/headers';

/** In-memory, per-instance rate limiter for public lead forms. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

export function isPhoneish(value: string): boolean {
  return /^[+()\d][\d\s()+-]{5,24}$/.test(value);
}

/** Stable, non-reversible client identifier for abuse control (no raw IPs stored). */
export async function clientHash(): Promise<string> {
  const h = await headers();
  // `x-real-ip` is overwritten by our nginx proxy (`$remote_addr`), so it is
  // trustworthy; XFF's first entry is client-controlled and spoofable.
  const ip = h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const ua = h.get('user-agent') ?? '';
  return createHash('sha256').update(`${ip}|${ua}|${process.env.BETTER_AUTH_SECRET ?? ''}`).digest('hex').slice(0, 24);
}

const strip = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '';

export function clean(v: unknown, max = 200): string {
  return strip(v, max);
}
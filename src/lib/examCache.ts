/**
 * Cache Exam Editor extraction results keyed by a hash of the uploaded PDF's
 * header image (rasterized page 1). Re-uploading the same exam skips the OCR +
 * LLM API call and returns the cached result. Best-effort: cache misses/errors
 * simply fall through to a fresh extraction.
 */
import { createHash } from 'node:crypto';
import Redis from 'ioredis';
import { connection as sharedConnection } from './queue';
import type { HeaderFieldValues } from './examLayouts.shared';

const redis: Redis = sharedConnection ?? new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
redis.on('error', () => {});

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface CachedExtraction {
  fields: HeaderFieldValues;
  provider: string | null;
  model: string | null;
  safeZoneFraction: number;
  headerHeightPoints: number;
}

export function headerImageHash(imageBuffer: Buffer): string {
  return createHash('sha256').update(imageBuffer).digest('hex');
}

export async function getCachedExtraction(hash: string): Promise<CachedExtraction | null> {
  try {
    const raw = await redis.get(`exam-header:v2:${hash}`);
    return raw ? (JSON.parse(raw) as CachedExtraction) : null;
  } catch {
    return null;
  }
}

export async function setCachedExtraction(hash: string, payload: CachedExtraction): Promise<void> {
  try {
    await redis.set(`exam-header:v2:${hash}`, JSON.stringify(payload), 'EX', TTL_SECONDS);
  } catch {
    // non-fatal
  }
}

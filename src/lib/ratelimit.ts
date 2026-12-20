import Redis from "ioredis";

// Reuse the shared ioredis connection from queue.ts so every tool route does
// not open its own client. Falls back to a standalone client if unavailable.
import { connection as sharedConnection } from "./queue";

const redis: Redis = sharedConnection ?? new Redis(process.env.REDIS_URL!);
// Don't crash the process / hang builds if Redis is unreachable.
redis.on("error", () => {});

const WINDOW = Number(process.env.RATE_LIMIT_WINDOW ?? 60000);
const MAX = Number(process.env.RATE_LIMIT_MAX ?? 100);

// Derive a rate-limit key from the request.
//
// `x-real-ip` is checked FIRST: our nginx proxy overwrites it with
// `$remote_addr` on every hop, so it cannot be spoofed by the client.
// `X-Forwarded-For` is only a fallback (nginx appends to it rather than
// overwriting, so its first entry is client-controlled and spoofable —
// see the audit note; do not trust it when x-real-ip is present).
//
// NOTE: entries may carry a `:port` suffix.
//
// Caveat: the port-stripping regex assumes IPv4 or bracketed IPv6
// (`[2001:db8::1]:8080`). A bare IPv6 literal ending in digits (`2001:db8::1`)
// loses its last hextet, so such clients share a rate-limit bucket.
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip");
  if (real) {
    const ip = real.trim();
    if (ip) return ip.replace(/:\d+$/, "");
  }
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    // last hop is the one our trusted proxy appended; strip optional port
    const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.replace(/:\d+$/, "");
  }
  return "anon";
}

// Fail-open: if Redis is down we let the request through rather than
// blocking every public tool with a 500.
export async function rateLimit(key: string): Promise<boolean> {
  try {
    const k = `rl:${key}`;
    const count = await redis.incr(k);
    if (count === 1) await redis.pexpire(k, WINDOW);
    return count <= MAX;
  } catch {
    return true;
  }
}

/**
 * Rate limit with an explicit max / window (unlike `rateLimit`, which uses the
 * global env defaults). Used by low-risk public write endpoints (school
 * ratings, view counters) where a per-IP cap is enough abuse control.
 * Fail-open like `rateLimit`: Redis being down must not break the feature.
 */
export async function rateLimitN(key: string, max: number, windowMs: number): Promise<boolean> {
  try {
    const k = `rl:${key}`;
    const count = await redis.incr(k);
    if (count === 1) await redis.pexpire(k, windowMs);
    return count <= max;
  } catch {
    return true;
  }
}

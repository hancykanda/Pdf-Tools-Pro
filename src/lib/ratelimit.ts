import Redis from "ioredis";

// Reuse the shared ioredis connection from queue.ts so every tool route does
// not open its own client. Falls back to a standalone client if unavailable.
import { connection as sharedConnection } from "./queue";

const redis: Redis = sharedConnection ?? new Redis(process.env.REDIS_URL!);
// Don't crash the process / hang builds if Redis is unreachable.
redis.on("error", () => {});

const WINDOW = Number(process.env.RATE_LIMIT_WINDOW ?? 60000);
const MAX = Number(process.env.RATE_LIMIT_MAX ?? 100);

// Derive a rate-limit key from the request. `X-Forwarded-For` is a
// comma-separated list (`client, proxy1, proxy2`) whose first hop is the
// original client, and entries may carry a `:port` suffix.
//
// NOTE: these headers are client-controlled. In production a trusted reverse
// proxy (nginx / load balancer) must *overwrite* `X-Forwarded-For` rather than
// append to it, otherwise a caller can spoof the first hop and evade limits.
//
// Caveat: the port-stripping regex assumes IPv4 or bracketed IPv6
// (`[2001:db8::1]:8080`). A bare IPv6 literal ending in digits (`2001:db8::1`)
// loses its last hextet, so such clients share a rate-limit bucket.
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    // first hop is the original client; strip optional port
    const first = xff.split(",")[0]?.trim();
    if (first) return first.replace(/:\d+$/, "");
  }
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim().replace(/:\d+$/, "");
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

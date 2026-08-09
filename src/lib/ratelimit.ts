import Redis from "ioredis";

// Reuse the shared ioredis connection from queue.ts so every tool route does
// not open its own client. Falls back to a standalone client if unavailable.
import { connection as sharedConnection } from "./queue";

const redis: Redis = sharedConnection ?? new Redis(process.env.REDIS_URL!);
// Don't crash the process / hang builds if Redis is unreachable.
redis.on("error", () => {});

const WINDOW = Number(process.env.RATE_LIMIT_WINDOW ?? 60000);
const MAX = Number(process.env.RATE_LIMIT_MAX ?? 100);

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

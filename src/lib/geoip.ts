/**
 * IPinfo Lite country lookup for the /jobs page.
 *
 * - Uses the `x-real-ip` header that our nginx proxy OVERWRITES with the real
 *   client address (never the spoofable first X-Forwarded-For entry).
 * - Calls https://ipinfo.io/<ip>/json — the free Lite response includes the
 *   ISO country code. An optional IPINFO_TOKEN can be added in .env for a
 *   higher allowance.
 * - Only the country is used. No IP address is stored or logged.
 * - Results are cached in-process for 12 hours; failures fail open (null).
 */
const CACHE_TTL = 12 * 60 * 60 * 1000;
const cache = new Map<string, { country: string | null; at: number }>();

const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const IPV6 = /^[0-9a-f:]{2,45}$/i;

type HeaderBag = { get(name: string): string | null };

function clientIp(req?: Request | HeaderBag): string | null {
  const h = req instanceof Request ? req.headers : req;
  if (!h) return null;
  const real = h.get('x-real-ip')?.trim();
  if (real && (IPV4.test(real) || IPV6.test(real))) return real;
  // Fallback: the last hop appended by our trusted proxy.
  const xff = h.get('x-forwarded-for');
  const last = xff?.split(',').pop()?.trim();
  if (last && (IPV4.test(last) || IPV6.test(last))) return last;
  return null;
}

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

export async function visitorCountry(req?: Request | HeaderBag): Promise<{ code: string; name: string } | null> {
  const ip = clientIp(req);
  if (!ip) return null;
  const hit = cache.get(ip);
  if (hit && Date.now() - hit.at < CACHE_TTL) {
    return hit.country ? { code: hit.country, name: countryName(hit.country) } : null;
  }
  try {
    const token = process.env.IPINFO_TOKEN?.trim();
    const url = `https://ipinfo.io/${encodeURIComponent(ip)}/json${token ? `?token=${encodeURIComponent(token)}` : ''}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4_000), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`IPinfo ${res.status}`);
    const data = await res.json() as { country?: string };
    const code = /^[A-Z]{2}$/.test(data.country || '') ? data.country! : null;
    cache.set(ip, { country: code, at: Date.now() });
    return code ? { code, name: countryName(code) } : null;
  } catch {
    cache.set(ip, { country: null, at: Date.now() });
    return null;
  }
}

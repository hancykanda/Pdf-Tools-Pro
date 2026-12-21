/**
 * Semrush-style SEO job (uses Google Search Console + public site checks;
 * no paid API required).
 *
 * - Pulls 28 days of GSC query/page data and daily clicks/impressions.
 * - Finds low-CTR opportunities (position 3–15, impressions, zero clicks).
 * - Compares last 7 days vs the previous 7 days for trend direction.
 * - Checks robots.txt sitemap pointer, sitemap index chunks and a sample of
 *   the biggest opportunity pages for HTTP status.
 * - Writes docs/seo-opportunities.md for the SEO bot / human review.
 *
 * Usage: npm run seo:semrush
 */
import { readFileSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { prisma } from '../../src/lib/prisma';

const b64 = (v: string | Buffer) => Buffer.from(v).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const SITE = 'https://zevpdf.com';

type Row = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };

async function gscToken(): Promise<string> {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON!;
  const cfg = JSON.parse(raw.trim().startsWith('{') ? raw : readFileSync(raw, 'utf8'));
  const iat = Math.floor(Date.now() / 1000);
  const jwt = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({
    iss: cfg.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600,
  }))}`;
  const signer = createSign('RSA-SHA256'); signer.update(jwt);
  const assertion = `${jwt}.${b64(signer.sign(cfg.private_key.replace(/\\n/g, '\n')))}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`GSC token ${res.status}`);
  return (await res.json() as { access_token: string }).access_token;
}

async function gsc(token: string, dimensions: string[], days: number, limit = 5000): Promise<Row[]> {
  const end = new Date(); const start = new Date(end.getTime() - (days - 1) * 864e5);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const res = await fetch(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(process.env.GSC_SITE_URL!)}/searchAnalytics/query`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ startDate: fmt(start), endDate: fmt(end), dimensions, type: 'WEB', rowLimit: limit }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`GSC ${res.status}: ${(await res.text()).slice(0, 150)}`);
  const data = await res.json() as { rows?: Row[] };
  return data.rows || [];
}

async function status(url: string): Promise<string> {
  try {
    const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) });
    return String(r.status);
  } catch { return 'ERR'; }
}

async function main() {
  if (!process.env.GSC_SERVICE_ACCOUNT_JSON || !process.env.GSC_SITE_URL) {
    console.log('[seo:semrush] GSC not configured — skipping'); return;
  }
  const token = await gscToken();
  const [qp, daily] = await Promise.all([
    gsc(token, ['query', 'page'], 28),
    gsc(token, ['date'], 28),
  ]);
  const opp = qp.filter((r) => r.clicks === 0 && r.impressions >= 3 && r.position >= 3 && r.position <= 15)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 30);
  const last7 = daily.slice(-7).reduce((a, r) => a + r.clicks, 0);
  const prior7 = daily.slice(-14, -7).reduce((a, r) => a + r.clicks, 0);
  const clicks28 = daily.reduce((a, r) => a + r.clicks, 0);
  const impr28 = daily.reduce((a, r) => a + r.impressions, 0);

  const robots = await fetch(`${SITE}/robots.txt`, { signal: AbortSignal.timeout(15_000) }).then((r) => r.text()).catch(() => '');
  const index = await fetch(`${SITE}/sitemap-index.xml`, { signal: AbortSignal.timeout(20_000) }).then((r) => r.text()).catch(() => '');
  const chunks = (index.match(/<sitemap>/g) || []).length;
  const checked: string[] = [];
  for (const r of opp.slice(0, 10)) checked.push(`${await status(r.keys[1])} ${r.keys[1]}`);

  const lines = [
    '# SEO opportunities — Semrush-style report',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    `## 28-day totals\n- Clicks: **${clicks28}**\n- Impressions: **${impr28}**\n- Last 7d clicks: **${last7}** vs prior 7d: **${prior7}** (${last7 >= prior7 ? 'up' : 'down'})`,
    '',
    `## Site health\n- robots sitemap: ${robots.match(/Sitemap:\s*(\S+)/)?.[1] || 'MISSING'}\n- sitemap index chunks: ${chunks}\n- indexed school count: ${await prisma.school.count({ where: { published: true } })}`,
    '',
    '## Top low-CTR opportunities (position 3–15, zero clicks)',
    '',
    '| Impr | Pos | Query | Page |',
    '|---:|---:|---|---|',
    ...opp.map((r) => `| ${r.impressions} | ${r.position.toFixed(1)} | ${r.keys[0].replace(/\|/g, '\\|').slice(0, 80)} | ${r.keys[1].replace(SITE, '').slice(0, 70)} |`),
    '',
    '## Sample page status',
    '',
    ...checked.map((x) => `- ${x}`),
    '',
  ];
  const { writeFileSync } = await import('node:fs');
  writeFileSync('docs/seo-opportunities.md', lines.join('\n'));
  console.log(`[seo:semrush] wrote docs/seo-opportunities.md | clicks ${clicks28} impr ${impr28} opportunities ${opp.length}`);
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });

/**
 * Shared helpers for the SEO keyword bot.
 *
 * These scripts run outside Next.js (via tsx), so they load `.env` themselves
 * and talk to Prisma directly. Nothing here is imported by the web app.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash, createSign } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

// ── env ──────────────────────────────────────────────────────────────────────
// Prisma Client does not read .env on its own (the Prisma CLI does), so load it
// once, without adding a dependency.
function loadEnv() {
  if (process.env.DATABASE_URL) return;
  for (const file of ['.env.local', '.env']) {
    try {
      const text = readFileSync(resolve(process.cwd(), file), 'utf8');
      for (const line of text.split('\n')) {
        const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
        if (!m) continue;
        const key = m[1];
        let value = m[2].trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = value;
      }
      return;
    } catch {
      // try next file
    }
  }
}
loadEnv();

export const prisma = new PrismaClient();

export const NTFY_TOPIC = process.env.NTFY_TOPIC ?? 'zev_root_vps6444384';

export function log(...args: unknown[]) {
  console.log(`[seo ${new Date().toISOString()}]`, ...args);
}

export function todayUtc(): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export async function sendNtfy(title: string, message: string): Promise<void> {
  try {
    await fetch(`https://ntfy.sh/${NTFY_TOPIC}`, {
      method: 'POST',
      headers: { Title: title, Tags: 'chart_with_upwards_trend' },
      body: message,
    });
  } catch (err) {
    log('ntfy send failed', err instanceof Error ? err.message : err);
  }
}

// ── topic seeds ──────────────────────────────────────────────────────────────
/** Head terms the bot expands with autocomplete. Edit freely. */
export const SEED_TOPICS = [
  'necta past papers',
  'form four past papers',
  'form six past papers',
  'standard seven past papers',
  'psle past papers',
  'study notes',
  'tie books',
  'kiswahili notes',
  'mathematics notes',
  'biology notes',
  'physics notes',
  'chemistry notes',
  'geography notes',
  'history notes',
  'civics notes',
  'english notes',
  'book analysis',
  'uchambuzi wa vitabu',
  'secondary schools in tanzania',
  'primary schools in tanzania',
  'pdf tools',
  'merge pdf',
  'compress pdf',
  'word to pdf',
  'how to study for exams',
  'how to pass exams',
  'scholarships in tanzania',
];


/** PDF-tool head terms — high commercial intent, each maps to a /tools/<slug> page. */
export const TOOL_SEEDS = [
  'pdf to word', 'pdf to word converter', 'word to pdf', 'word to pdf converter',
  'pdf to jpg', 'jpg to pdf', 'png to pdf', 'pdf to excel', 'excel to pdf',
  'pdf to powerpoint', 'powerpoint to pdf', 'merge pdf', 'merge pdf files',
  'split pdf', 'split pdf pages', 'compress pdf', 'compress pdf to 100kb',
  'rotate pdf', 'unlock pdf', 'protect pdf', 'sign pdf', 'ocr pdf', 'scan to pdf',
  'edit pdf', 'pdf editor', 'watermark pdf', 'remove watermark from pdf',
  'add page numbers to pdf', 'crop pdf', 'redact pdf', 'compare pdf', 'repair pdf',
  'html to pdf', 'pdf to markdown', 'pdf to pdfa', 'summarize pdf', 'translate pdf',
];

/** Modifiers that make sense for PDF-tool queries (not exam years). */
export const TOOL_MODIFIERS = [
  '', ' free', ' online', ' converter', ' free online', ' without email',
  ' on phone', ' to 100kb', ' without sign up',
];

/** Query modifiers the bot appends to seeds and to autocomplete tail terms. */
export const MODIFIERS = [
  '',
  ' 2024',
  ' 2025',
  ' with answers',
  ' answers',
  ' pdf',
  ' download',
  ' free',
  ' online',
  ' form 1',
  ' form 2',
  ' form 3',
  ' form 4',
  ' form 5',
  ' form 6',
  ' standard 7',
  ' a level',
  ' o level',
  ' swahili',
  ' english',
];

/** Words that mean the query is not worth targeting (brand/navigational/off-topic). */
export const BLOCKED_TERMS = [
  'zevpdf', 'login', 'sign in', 'sign up', 'facebook', 'whatsapp', 'instagram',
  'youtube', 'tiktok', 'download apk', 'torrent', 'free movies', 'porn',
  'online jobs', 'betting', 'loan', 'visa', 'hotel', 'pizza', 'weather',
];

export function isBlocked(term: string): boolean {
  const t = ` ${term.toLowerCase()} `;
  return BLOCKED_TERMS.some((b) => t.includes(` ${b} `) || t.includes(` ${b}`));
}

export function slugifyTerm(term: string): string {
  return term
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 70)
    .replace(/^-|-$/g, '');
}

export function hash(term: string): string {
  return createHash('sha1').update(term).digest('hex').slice(0, 12);
}

// ── HTML handling (no extra deps) ────────────────────────────────────────────
const ALLOWED_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'a',
  'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr',
]);

/** Strip everything except a small allow-list of block/inline tags. */
export function sanitizeHtml(input: string): string {
  let html = input.replace(/<script[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  // Keep only allowed tags, and strip attributes — EXCEPT a safe href on <a>
  // (site-relative or https only). Dropping href here would remove every
  // internal link from published articles.
  html = html.replace(/<([a-zA-Z0-9]+)(\s[^>]*)?>/g, (_m, tag: string, attrs?: string) => {
    const name = tag.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) return '';
    if (name === 'a') {
      const hm = (attrs || '').match(/href\s*=\s*["']([^"']*)["']/i);
      const href = hm ? hm[1].trim() : '';
      if (/^(https:\/\/|\/)/i.test(href) && !/[\s"'<>]/.test(href)) {
        return `<a href="${href}" rel="noopener">`;
      }
      return '<a>';
    }
    return `<${name}>`;
  });
  html = html.replace(/<\/([a-zA-Z0-9]+)\s*>/g, (_m, tag: string) => {
    const name = tag.toLowerCase();
    return ALLOWED_TAGS.has(name) ? `</${name}>` : '';
  });
  return html.replace(/\n{3,}/g, '\n\n').trim();
}

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function wordCount(html: string): number {
  const text = htmlToText(html);
  return text ? text.split(/\s+/).length : 0;
}

/** Claims an auto-published page must never make without a source. */
const BANNED_CLAIMS = [
  /studies show/i,
  /according to research/i,
  /research shows/i,
  /a survey (found|shows)/i,
  /statistics show/i,
  /experts say/i,
];

export function bannedClaim(html: string): string | null {
  const text = htmlToText(html);
  for (const re of BANNED_CLAIMS) {
    if (re.test(text)) return re.source;
  }
  return null;
}

// ── Google Search Console (service account, no SDK) ──────────────────────────
type GscConfig = { clientEmail: string; privateKey: string; siteUrl: string };

export function gscConfig(): GscConfig | null {
  const siteUrl = process.env.GSC_SITE_URL;
  const inline = process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (!siteUrl || !inline) return null;
  try {
    const raw = inline.trim().startsWith('{')
      ? inline
      : readFileSync(resolve(process.cwd(), inline), 'utf8');
    const parsed = JSON.parse(raw) as { client_email?: string; private_key?: string };
    if (!parsed.client_email || !parsed.private_key) return null;
    return { clientEmail: parsed.client_email, privateKey: parsed.private_key.replace(/\\n/g, '\n'), siteUrl };
  } catch (err) {
    log('GSC config unreadable:', err instanceof Error ? err.message : err);
    return null;
  }
}

function base64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function gscAccessToken(cfg: GscConfig): Promise<string> {
  const iat = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(
    JSON.stringify({
      iss: cfg.clientEmail,
      scope: 'https://www.googleapis.com/auth/webmasters.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat,
      exp: iat + 3600,
    }),
  );
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claim}`);
  const signature = base64url(signer.sign(cfg.privateKey));
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`GSC token ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { access_token: string };
  return json.access_token;
}

export type GscRow = {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};

/** Query Search Console for the last `days` days, dimension = query | page. */
export async function gscQuery(days = 28, dimension: 'query' | 'page' = 'query', rowLimit = 5000): Promise<GscRow[] | null> {
  const cfg = gscConfig();
  if (!cfg) return null;
  const token = await gscAccessToken(cfg);
  const end = new Date();
  const start = new Date(end.getTime() - days * 86_400_000);
  const url = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(cfg.siteUrl)}/searchAnalytics/query`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      dimensions: [dimension],
      rowLimit,
      dataState: 'all',
    }),
  });
  if (!res.ok) throw new Error(`GSC query ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { rows?: GscRow[] };
  return json.rows ?? [];
}

// ── site facts (real numbers, used to ground generated content) ──────────────
export async function siteFacts() {
  const [papers, notes, books, schools, paperByLevel] = await Promise.all([
    prisma.pastPaper.count().catch(() => 0),
    prisma.resource.count({ where: { published: true, category: 'notes' } }).catch(() => 0),
    prisma.resource.count({ where: { published: true, category: 'books' } }).catch(() => 0),
    prisma.school.count({ where: { published: true } }).catch(() => 0),
    prisma.pastPaper.groupBy({ by: ['level'], _count: { _all: true } }).catch(() => []),
  ]);
  const levels = paperByLevel
    .map((r) => `${r._count._all} ${r.level}`)
    .slice(0, 8)
    .join(', ');
  return { papers, notes, books, schools, levels };
}

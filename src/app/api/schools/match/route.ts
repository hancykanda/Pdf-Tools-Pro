import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { generateWithGemini } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

/* ────────────────────────── rate limiting ────────────────────────── */
// Simple in-memory limiter: 20 requests / 10 minutes per hashed IP.
// No DB, no Redis — deliberately lightweight for this endpoint.
const RL_WINDOW_MS = 10 * 60 * 1000;
const RL_MAX = 20;
const buckets = new Map<string, { count: number; reset: number }>();

function clientIp(req: NextRequest): string {
  // `x-real-ip` is set by our nginx proxy to `$remote_addr` (overwritten on
  // every hop) so it cannot be spoofed; XFF's first entry is client-controlled.
  const real = req.headers.get('x-real-ip');
  if (real && real.trim()) return real.trim().replace(/:\d+$/, '');
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const last = xff.split(',').pop()?.trim();
    if (last) return last.replace(/:\d+$/, '');
  }
  return 'anon';
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const key = createHash('sha256').update(ip).digest('hex');
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + RL_WINDOW_MS });
    return false;
  }
  b.count += 1;
  return b.count > RL_MAX;
}

/* ────────────────────────── validation ────────────────────────── */
const LEVELS = ['Any', 'Nursery & Primary', 'Secondary'] as const;
const BUDGET_KEYS = ['any', 'under-500k', '500k-1m', '1m-2m', '2m-plus', 'not-sure'] as const;
const BOARDING_KEYS = ['any', 'day', 'boarding'] as const;

const VALUE_KEYWORDS: Record<string, string[]> = {
  'Academic excellence': ['academic', 'excellence', 'high performance', 'best', 'necta', 'top'],
  'Strong science': ['science', 'physics', 'chemistry', 'biology', 'laboratory', ' lab', 'stem'],
  'Religious values': ['christian', 'islamic', 'religious', 'catholic', 'muslim', 'adventist', 'seminary', 'faith', 'madrasa'],
  Sports: ['sports', 'football', 'soccer', 'athletic', 'netball', 'basketball', 'swimming', 'games', 'cricket'],
  'Arts & music': ['art', 'music', 'drama', 'theatre', 'theater', 'choir', 'performing', 'dance'],
  'Small class sizes': ['small class', 'low ratio', 'student ratio', 'individual attention', 'tutorial', 'small group'],
  'Close to home': ['near', 'town centre', 'town center', 'city centre', 'city center', 'transport', 'bus', 'walking'],
  'Affordable fees': ['affordable', 'low fee', 'bursary', 'scholarship', 'government', 'subsid'],
  'English medium': ['english medium', 'english', 'bilingual', 'international'],
};

const ALL_VALUES = Object.keys(VALUE_KEYWORDS);
const MAX_VALUES = 12;

type Budget = { min: number; max: number } | null;

type Prefs = {
  mode: 'form' | 'natural';
  type: string | null;
  region: string | null;
  district: string | null;
  budgetKey: (typeof BUDGET_KEYS)[number];
  budget: Budget;
  boarding: (typeof BOARDING_KEYS)[number];
  values: string[];
  needs: string;
  query: string;
  tokens: string[];
};

function capString(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

function budgetFromKey(key: string): Budget {
  switch (key) {
    case 'under-500k':
      return { min: 0, max: 500_000 };
    case '500k-1m':
      return { min: 500_000, max: 1_000_000 };
    case '1m-2m':
      return { min: 1_000_000, max: 2_000_000 };
    case '2m-plus':
      return { min: 2_000_000, max: Number.MAX_SAFE_INTEGER };
    default:
      return null;
  }
}

function levelToType(level: string): string | null {
  if (level === 'Nursery & Primary') return 'Nursery & Primary';
  if (level === 'Secondary') return 'Secondary';
  return null;
}

/* ────────────────────────── parsing helpers ────────────────────────── */
function parseArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string');
  } catch {
    /* not JSON — ignore */
  }
  return [];
}

function parseFee(raw: string | null): number | null {
  if (!raw) return null;
  const m = raw.replace(/[,\s]/g, '').match(/(\d{4,})/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

type Necta = { year: number; type: string; gpa: number | null; gpaLabel: string | null };

function latestNecta(raw: string | null): Necta | null {
  if (!raw) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  let best: { entry: Record<string, unknown>; year: number } | null = null;
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    const entry = (obj as Record<string, unknown>)[key];
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const year = Number(e.year);
    if (!Number.isFinite(year)) continue;
    if (!best || year > best.year) best = { entry: e, year };
  }
  if (!best) return null;
  const gpaRaw = best.entry.gpa;
  const gpa = gpaRaw === null || gpaRaw === undefined || gpaRaw === '' ? null : Number(gpaRaw);
  return {
    year: best.year,
    type: typeof best.entry.type === 'string' ? best.entry.type : '',
    gpa: gpa !== null && Number.isFinite(gpa) ? gpa : null,
    gpaLabel: typeof best.entry.gpaLabel === 'string' ? best.entry.gpaLabel : null,
  };
}

function detectBoarding(combined: string): boolean | null {
  if (/dormitor|boarding|boarder/.test(combined)) return true;
  if (/\bday\b/.test(combined)) return false;
  return null;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'school', 'schools', 'child', 'need', 'needs',
  'want', 'looking', 'good', 'best', 'any', 'our', 'that', 'this', 'some', 'from',
  'have', 'has', 'are', 'was', 'who', 'you', 'your', 'his', 'her', 'them', 'they',
  'affordable', 'coed', 'co-ed', 'boarding', 'day',
]);

function tokenize(query: string): string[] {
  return Array.from(
    new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !STOPWORDS.has(t)),
    ),
  ).slice(0, 24);
}

function parseNatural(query: string, knownRegions: string[]): Prefs {
  const lower = query.toLowerCase();
  let type: string | null = null;
  if (/secondary|o-level|o level|a-level|a level|ordinary level|advanced level|high school/.test(lower)) {
    type = 'Secondary';
  } else if (/nursery|primary|kindergarten|pre-?school|day ?care/.test(lower)) {
    type = 'Nursery & Primary';
  }

  let region: string | null = null;
  for (const r of knownRegions) {
    if (r && lower.includes(r.toLowerCase())) {
      region = r;
      break;
    }
  }

  let boarding: Prefs['boarding'] = 'any';
  if (/boarding|dormitor|boarder/.test(lower)) boarding = 'boarding';
  else if (/day school|day-only|day only|non-boarding/.test(lower)) boarding = 'day';

  let budgetKey: Prefs['budgetKey'] = 'any';
  if (/affordable|cheap|low cost|low-cost|budget|low fee/.test(lower)) budgetKey = '500k-1m';
  else if (/expensive|premium|high end|high-end|luxury/.test(lower)) budgetKey = '2m-plus';
  else if (/free|no fees|no fee/.test(lower)) budgetKey = 'under-500k';

  const values = ALL_VALUES.filter((v) =>
    VALUE_KEYWORDS[v].some((k) => lower.includes(k)),
  );

  return {
    mode: 'natural',
    type,
    region,
    district: null,
    budgetKey,
    budget: budgetFromKey(budgetKey),
    boarding,
    values,
    needs: '',
    query,
    tokens: tokenize(query),
  };
}

/* ────────────────────────── scoring ────────────────────────── */
const SELECT = {
  id: true,
  slug: true,
  name: true,
  type: true,
  region: true,
  district: true,
  curriculum: true,
  features: true,
  facilities: true,
  subjects: true,
  combinations: true,
  tagline: true,
  feePrimary: true,
  feeNursery: true,
  description: true,
  logoUrl: true,
  coverUrl: true,
  foundedYear: true,
  featured: true,
  verified: true,
  ratingAvg: true,
  ratingCount: true,
  nectaResults: true,
  teachersCount: true,
  studentsCount: true,
  studentRatio: true,
  phone: true,
  email: true,
  website: true,
} as const;

type Candidate = Prisma.SchoolGetPayload<{ select: typeof SELECT }>;

type Scored = {
  c: Candidate;
  score: number;
  matched: string[];
  feeText: string | null;
  feeValue: number | null;
  boarding: boolean | null;
  necta: Necta | null;
  features: string[];
  subjects: string[];
};

function levelFeeText(c: Candidate, prefs: Prefs): string | null {
  if (prefs.type === 'Nursery & Primary') return c.feeNursery || c.feePrimary || null;
  return c.feePrimary || c.feeNursery || null;
}

function scoreCandidate(c: Candidate, prefs: Prefs): Scored {
  const features = parseArray(c.features);
  const subjects = parseArray(c.subjects);
  const combinations = parseArray(c.combinations);
  const feeText = levelFeeText(c, prefs);
  const feeValue = parseFee(feeText);
  const necta = latestNecta(c.nectaResults);

  const combined = [
    features.join(' '),
    subjects.join(' '),
    combinations.join(' '),
    c.facilities || '',
    c.curriculum || '',
    c.description || '',
    c.tagline || '',
  ]
    .join(' ')
    .toLowerCase();

  const boarding = detectBoarding(combined);

  let score = 0;

  // Fee fit (max 20).
  if (feeValue === null) {
    score += 8;
  } else if (!prefs.budget) {
    score += 12;
  } else if (feeValue >= prefs.budget.min && feeValue <= prefs.budget.max) {
    score += 20;
  } else if (feeValue < prefs.budget.min) {
    score += 17;
  } else {
    const over = (feeValue - prefs.budget.max) / prefs.budget.max;
    score += Math.max(0, 20 - over * 25);
  }

  // Location fit (max 15).
  const hasLocationPref = Boolean(prefs.region || prefs.district);
  if (!hasLocationPref) {
    score += 6;
  } else {
    if (prefs.region && c.region.toLowerCase() === prefs.region.toLowerCase()) score += 10;
    if (prefs.district) {
      const d = prefs.district.toLowerCase();
      if (
        (c.district || '').toLowerCase().includes(d) ||
        c.name.toLowerCase().includes(d) ||
        c.region.toLowerCase().includes(d)
      ) {
        score += 5;
      }
    }
  }

  // Boarding fit (max 15).
  if (prefs.boarding === 'boarding') {
    score += boarding === true ? 15 : boarding === null ? 6 : 0;
  } else if (prefs.boarding === 'day') {
    score += boarding === false ? 15 : boarding === null ? 6 : 0;
  } else {
    score += 6;
  }

  // Values fit (max 20).
  const matched = prefs.values.filter((v) =>
    (VALUE_KEYWORDS[v] || []).some((k) => combined.includes(k)),
  );
  if (prefs.values.length > 0) {
    score += (matched.length / prefs.values.length) * 20;
  } else {
    score += 6;
  }

  // Rating (max 10).
  if (c.ratingCount > 0) score += Math.min(10, (c.ratingAvg / 5) * 10);

  // NECTA latest GPA — lower is better (max 10).
  if (necta && necta.gpa !== null) {
    const g = necta.gpa;
    score += g <= 2 ? 10 : g <= 3 ? 7 : g <= 4 ? 4 : 1;
  } else {
    score += 3;
  }

  // Profile completeness (max 10).
  const signals = [
    Boolean(c.logoUrl),
    Boolean(c.coverUrl),
    Boolean(c.description && c.description.length > 40),
    Boolean(c.phone || c.email || c.website),
    Boolean(c.facilities),
    Boolean(c.foundedYear),
    parseArray(c.subjects).length > 0,
  ];
  score += (signals.filter(Boolean).length / signals.length) * 10;

  // Natural-language keyword relevance (bonus, clamped later).
  if (prefs.mode === 'natural' && prefs.tokens.length > 0) {
    const haystack = [
      c.name,
      c.type,
      c.region,
      c.district || '',
      c.description || '',
      c.tagline || '',
      features.join(' '),
      subjects.join(' '),
    ]
      .join(' ')
      .toLowerCase();
    const hits = prefs.tokens.filter((t) => haystack.includes(t)).length;
    score += Math.min(10, hits * 2);
  }

  return {
    c,
    score: Math.max(0, Math.min(100, Math.round(score))),
    matched,
    feeText,
    feeValue,
    boarding,
    necta,
    features,
    subjects,
  };
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function ruleExplanation(s: Scored, prefs: Prefs, rank: number): string {
  const lines: string[] = [];
  const c = s.c;

  if (s.matched.length > 0) {
    lines.push(`Matches your interest in ${joinList(s.matched).toLowerCase()}.`);
  }

  if (s.feeValue !== null && s.feeText) {
    if (prefs.budget && s.feeValue >= prefs.budget.min && s.feeValue <= prefs.budget.max) {
      lines.push(`Annual fees are listed as ${s.feeText}, within your stated budget.`);
    } else if (prefs.budget && s.feeValue > prefs.budget.max) {
      lines.push(`Annual fees are listed as ${s.feeText}, above your stated budget.`);
    } else {
      lines.push(`Annual fees are listed as ${s.feeText}.`);
    }
  } else {
    lines.push('Annual fees are not listed on the profile — confirm directly with the school.');
  }

  if (prefs.region || prefs.district) {
    lines.push(`Located in ${c.region}${c.district ? `, ${c.district}` : ''}.`);
  }

  if (prefs.boarding === 'boarding' && s.boarding === true) {
    lines.push('Offers boarding.');
  } else if (prefs.boarding === 'day' && s.boarding === false) {
    lines.push('Operates as a day school.');
  } else if (s.boarding === true) {
    lines.push('Offers boarding.');
  } else if (s.boarding === false) {
    lines.push('Operates as a day school.');
  }

  if (s.necta && (s.necta.gpaLabel || s.necta.gpa !== null)) {
    const gpa = s.necta.gpa !== null ? ` (GPA ${s.necta.gpa})` : '';
    lines.push(`Latest NECTA result: ${s.necta.gpaLabel || 'on record'}${gpa}.`);
  }

  if (c.ratingCount > 0) {
    lines.push(
      `Rated ${c.ratingAvg.toFixed(1)} out of 5 by ${c.ratingCount} ${
        c.ratingCount === 1 ? 'parent or student' : 'parents and students'
      }.`,
    );
  }

  if (c.verified) lines.push('This profile is verified by ZevPdf.');

  // Keep it focused: a few evidence lines, always in ranking context.
  const selected = lines.slice(0, 4);
  return `Ranked #${rank} for these reasons:\n${selected.map((l) => `• ${l}`).join('\n')}`;
}

/* ────────────────────────── AI ranking ────────────────────────── */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('AI request timed out')), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

function parseAiPayload(text: string): { index: number; explanation: string }[] | null {
  let raw = text.trim();
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) raw = fence[1].trim();

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    const start = raw.search(/[[{]/);
    const end = Math.max(raw.lastIndexOf('}'), raw.lastIndexOf(']'));
    if (start === -1 || end <= start) return null;
    try {
      data = JSON.parse(raw.slice(start, end + 1));
    } catch {
      return null;
    }
  }

  let arr: unknown = data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>;
    arr = obj.results ?? obj.matches ?? obj.schools ?? null;
  }
  if (!Array.isArray(arr)) return null;

  const out: { index: number; explanation: string }[] = [];
  for (const item of arr) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const index = Number(o.index);
    const explanation = typeof o.explanation === 'string' ? o.explanation.trim() : '';
    if (Number.isInteger(index) && index >= 1 && explanation) {
      out.push({ index, explanation: explanation.slice(0, 700) });
    }
  }
  return out.length > 0 ? out : null;
}

function buildAiPrompt(prefs: Prefs, payload: unknown, limit: number): string {
  return [
    'You rank schools for a parent in Tanzania.',
    'You will receive a JSON array of candidate schools, each with an "index".',
    'Use ONLY the facts in the supplied JSON. Never invent facts, fees, results, awards or facilities.',
    'Every explanation must reference only values present in the supplied data for that school.',
    `Return STRICT JSON only, no markdown, no prose outside JSON, in this exact shape:`,
    `{"results":[{"index":1,"explanation":"one or two sentences"}]}`,
    `Choose at most ${limit} schools, best first. Each "index" must be one of the supplied indices.`,
    '',
    `Parent preferences: ${JSON.stringify({
      level: prefs.type || 'Any',
      region: prefs.region,
      district: prefs.district,
      budget: prefs.budgetKey,
      boarding: prefs.boarding,
      values: prefs.values,
      needs: prefs.needs,
      query: prefs.query,
    })}`,
    '',
    `Candidates: ${JSON.stringify(payload)}`,
  ].join('\n');
}

/* ────────────────────────── handler ────────────────────────── */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a few minutes and try again.' },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const query = capString(body.query, 400);
  const mode: Prefs['mode'] = query ? 'natural' : 'form';

  const limitRaw = Number(body.limit);
  const limit = Number.isInteger(limitRaw) ? Math.min(12, Math.max(1, limitRaw)) : 8;

  // Known regions (only needed to interpret free text).
  let knownRegions: string[] = [];
  if (mode === 'natural') {
    try {
      const rows = await prisma.school.groupBy({
        by: ['region'],
        where: { published: true },
      });
      knownRegions = rows.map((r) => r.region).filter(Boolean);
    } catch {
      knownRegions = [];
    }
  }

  let prefs: Prefs;
  if (mode === 'natural') {
    prefs = parseNatural(query, knownRegions);
  } else {
    const level = LEVELS.includes(body.level as (typeof LEVELS)[number])
      ? (body.level as (typeof LEVELS)[number])
      : 'Any';
    const budgetKey = BUDGET_KEYS.includes(body.budget as (typeof BUDGET_KEYS)[number])
      ? (body.budget as (typeof BUDGET_KEYS)[number])
      : 'any';
    const boarding = BOARDING_KEYS.includes(body.boarding as (typeof BOARDING_KEYS)[number])
      ? (body.boarding as (typeof BOARDING_KEYS)[number])
      : 'any';
    const values = Array.isArray(body.values)
      ? body.values
          .map((v) => (typeof v === 'string' ? v.trim().slice(0, 40) : ''))
          .filter((v): v is string => v.length > 0)
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .slice(0, MAX_VALUES)
      : [];

    prefs = {
      mode: 'form',
      type: levelToType(level),
      region: capString(body.region, 80) || null,
      district: capString(body.district, 80) || null,
      budgetKey,
      budget: budgetFromKey(budgetKey),
      boarding,
      values,
      needs: capString(body.needs, 600),
      query: '',
      tokens: [],
    };
  }

  // Fetch candidates.
  const where: Prisma.SchoolWhereInput = { published: true };
  if (prefs.type) where.type = prefs.type;
  if (prefs.region) where.region = prefs.region;

  let candidates: Candidate[] = [];
  try {
    candidates = await prisma.school.findMany({
      where,
      select: SELECT,
      orderBy: [{ featured: 'desc' }, { ratingCount: 'desc' }, { name: 'asc' }],
      take: 250,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not read the school directory right now.' },
      { status: 500 },
    );
  }

  const ranked: Scored[] = candidates
    .map((c) => scoreCandidate(c, prefs))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.c.ratingCount !== a.c.ratingCount) return b.c.ratingCount - a.c.ratingCount;
      return a.c.name.localeCompare(b.c.name);
    });

  const top = ranked.slice(0, limit);

  // Deterministic result set (rule-based explanations).
  let results = top.map((s, i) => toResult(s, i + 1, ruleExplanation(s, prefs, i + 1)));
  let ai = false;

  // Optional AI re-ranking over the top 20 candidates.
  const aiCandidates = ranked.slice(0, 20);
  if (aiCandidates.length > 0) {
    try {
      const payload = aiCandidates.map((s, i) => ({
        index: i + 1,
        name: s.c.name,
        type: s.c.type,
        region: s.c.region,
        district: s.c.district,
        boarding: s.boarding === true ? 'Boarding' : s.boarding === false ? 'Day' : 'Unknown',
        fee: s.feeText,
        gpa: s.necta?.gpa ?? null,
        gpaLabel: s.necta?.gpaLabel ?? null,
        rating: s.c.ratingCount > 0 ? s.c.ratingAvg : null,
        ratingCount: s.c.ratingCount,
        verified: s.c.verified,
        matchedInterests: s.matched,
        features: s.features.slice(0, 8),
        subjects: s.subjects.slice(0, 8),
      }));

      const text = await withTimeout(
        generateWithGemini(buildAiPrompt(prefs, payload, Math.min(limit, 8))),
        25_000,
      );
      const parsed = parseAiPayload(text);

      if (parsed) {
        const seen = new Set<number>();
        const aiResults: typeof results = [];
        for (const item of parsed) {
          const s = aiCandidates[item.index - 1];
          if (!s || seen.has(item.index)) continue;
          seen.add(item.index);
          aiResults.push(toResult(s, aiResults.length + 1, item.explanation));
          if (aiResults.length >= limit) break;
        }
        if (aiResults.length > 0) {
          results = aiResults.map((r, i) => ({ ...r, rank: i + 1 }));
          ai = true;
        }
      }
    } catch {
      // AI unavailable, timed out, or returned invalid JSON — keep deterministic ranking.
      ai = false;
    }
  }

  return NextResponse.json({
    ok: true,
    mode: prefs.mode,
    ai,
    count: results.length,
    candidatesEvaluated: candidates.length,
    results,
  });
}

type MatchResult = {
  rank: number;
  slug: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  verified: boolean;
  ratingAvg: number;
  ratingCount: number;
  fee: string | null;
  feeValue: number | null;
  boarding: boolean | null;
  nectaGpa: number | null;
  nectaLabel: string | null;
  score: number;
  explanation: string;
};

function toResult(s: Scored, rank: number, explanation: string): MatchResult {
  return {
    rank,
    slug: s.c.slug,
    name: s.c.name,
    type: s.c.type,
    region: s.c.region,
    district: s.c.district,
    logoUrl: s.c.logoUrl,
    coverUrl: s.c.coverUrl,
    verified: s.c.verified,
    ratingAvg: s.c.ratingAvg,
    ratingCount: s.c.ratingCount,
    fee: s.feeText,
    feeValue: s.feeValue,
    boarding: s.boarding,
    nectaGpa: s.necta?.gpa ?? null,
    nectaLabel: s.necta?.gpaLabel ?? null,
    score: s.score,
    explanation,
  };
}

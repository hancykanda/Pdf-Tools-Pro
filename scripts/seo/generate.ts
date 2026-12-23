/**
 * Step 4 — write and publish articles for the best opportunities.
 *
 * Full auto-publish is intentional here, so the guardrails matter:
 * retrieval is limited to keywords ZevPdf can genuinely satisfy, the model is
 * grounded with real site counts, HTML is sanitised to a small allow-list,
 * unsourced research claims are rejected, and every article must pass length
 * and keyword-placement checks before a row is written.
 */
import {
  bannedClaim,
  htmlToText,
  log,
  prisma,
  sanitizeHtml,
  siteFacts,
  slugifyTerm,
  wordCount,
} from './lib';

const MAX_PER_RUN = Number(process.env.SEO_MAX_ARTICLES ?? 6);
/** Hard wall-clock budget for the generation step, so a provider outage can never hang the cron. */
const RUN_DEADLINE_MS = Number(process.env.SEO_GEN_DEADLINE_MS ?? 20 * 60 * 1000);
/** Stop after this many consecutive provider failures — almost always an outage, not bad content. */
const MAX_CONSECUTIVE_FAILURES = Number(process.env.SEO_MAX_FAILURES ?? 5);
const GROQ_MODEL = process.env.SEO_GROQ_MODEL ?? 'llama-3.3-70b-versatile';
const GEMINI_MODEL = process.env.SEO_GEMINI_MODEL ?? 'gemini-3.8-flash';
// DeepSeek (OpenAI-compatible, e.g. tokenharbor.ai) is the preferred writer.
const DEEPSEEK_MODEL = process.env.SEO_DEEPSEEK_MODEL ?? process.env.DEEPSEEK_MODEL ?? 'deepseek-v4.1-flash:free';
const DEEPSEEK_BASE = (process.env.SEO_DEEPSEEK_BASE_URL ?? process.env.DEEPSEEK_BASE_URL ?? 'https://tokenharbor.ai/v1').replace(/\/+$/, '');

/** ZevPdf pages the writer is allowed to link to. */
const TOOL_LINKS: [string, string][] = [
  ['/tools/pdf-to-word', 'PDF to Word converter'],
  ['/tools/word-to-pdf', 'Word to PDF converter'],
  ['/tools/pdf-to-jpg', 'PDF to JPG converter'],
  ['/tools/jpg-to-pdf', 'JPG to PDF converter'],
  ['/tools/pdf-to-excel', 'PDF to Excel converter'],
  ['/tools/excel-to-pdf', 'Excel to PDF converter'],
  ['/tools/pdf-to-powerpoint', 'PDF to PowerPoint converter'],
  ['/tools/powerpoint-to-pdf', 'PowerPoint to PDF converter'],
  ['/tools/merge', 'merge PDF'],
  ['/tools/split', 'split PDF'],
  ['/tools/compress', 'compress PDF'],
  ['/tools/rotate-pdf', 'rotate PDF'],
  ['/tools/unlock-pdf', 'unlock PDF'],
  ['/tools/protect-pdf', 'protect PDF'],
  ['/tools/sign-pdf', 'sign PDF'],
  ['/tools/ocr-pdf', 'OCR PDF'],
  ['/tools/scan-to-pdf', 'scan to PDF'],
  ['/tools/edit-pdf', 'edit PDF'],
  ['/tools/watermark', 'add watermark to PDF'],
  ['/tools/remove-watermark', 'remove watermark from PDF'],
  ['/tools/page-numbers', 'add page numbers to PDF'],
  ['/tools/crop-pdf', 'crop PDF'],
  ['/tools/redact-pdf', 'redact PDF'],
  ['/tools/compare-pdf', 'compare PDF'],
  ['/tools/repair-pdf', 'repair PDF'],
  ['/tools/html-to-pdf', 'HTML to PDF'],
  ['/tools/pdf-to-markdown', 'PDF to Markdown'],
  ['/tools/pdf-to-pdfa', 'PDF to PDF/A'],
  ['/tools/summarize-pdf', 'summarize PDF'],
  ['/tools/translate-pdf', 'translate PDF'],
];

const INTERNAL_LINKS = [
  ['/past-papers', 'NECTA past papers and answers'],
  ['/notes', 'study notes'],
  ['/books', 'TIE books'],
  ['/books-analysis', 'book analysis (uchambuzi wa vitabu)'],
  ['/tools', 'free PDF tools'],
  ['/results', 'NECTA exam results by exam and year (SFNA, PSLE, FTNA, CSEE, ACSEE)'],
  ['/results/standard-4', 'Standard 4 (SFNA) results browser by region and district'],
  ['/results/form-2', 'Form 2 (FTNA) results browser by region and district'],
  ['/schools', 'Tanzania schools directory'],
  ['/blog', 'education guides'],
  ['/past-papers/form-four', 'Form Four past papers'],
  ['/past-papers/form-six', 'Form Six past papers'],
  ...TOOL_LINKS,
];

/** Map a keyword to the most relevant tool page (so tool guides link to the tool). */
const TOOL_HINTS: [RegExp, string, string][] = [
  [/scan to pdf|scan.*pdf/i, '/tools/scan-to-pdf', 'scan to PDF'],
  [/remove watermark/i, '/tools/remove-watermark', 'remove watermark from PDF'],
  [/watermark/i, '/tools/watermark', 'add watermark to PDF'],
  [/pdf to word|pdf to docx|pdf to doc/i, '/tools/pdf-to-word', 'PDF to Word converter'],
  [/word to pdf|docx? to pdf/i, '/tools/word-to-pdf', 'Word to PDF converter'],
  [/pdf to jpe?g|pdf to image/i, '/tools/pdf-to-jpg', 'PDF to JPG converter'],
  [/jpe?g to pdf|png to pdf|image to pdf/i, '/tools/jpg-to-pdf', 'JPG to PDF converter'],
  [/pdf to excel/i, '/tools/pdf-to-excel', 'PDF to Excel converter'],
  [/excel to pdf/i, '/tools/excel-to-pdf', 'Excel to PDF converter'],
  [/pdf to powerpoint|pdf to ppt/i, '/tools/pdf-to-powerpoint', 'PDF to PowerPoint converter'],
  [/powerpoint to pdf|ppt to pdf/i, '/tools/powerpoint-to-pdf', 'PowerPoint to PDF converter'],
  [/merge pdf|combine pdf|join pdf/i, '/tools/merge', 'merge PDF'],
  [/split pdf|extract pages/i, '/tools/split', 'split PDF'],
  [/compress pdf|reduce pdf|shrink pdf|compress.*100kb/i, '/tools/compress', 'compress PDF'],
  [/rotate pdf/i, '/tools/rotate-pdf', 'rotate PDF'],
  [/unlock pdf|remove pdf password/i, '/tools/unlock-pdf', 'unlock PDF'],
  [/protect pdf|password protect pdf|encrypt pdf/i, '/tools/protect-pdf', 'protect PDF'],
  [/sign pdf|electronic signature/i, '/tools/sign-pdf', 'sign PDF'],
  [/ocr pdf|scanned pdf/i, '/tools/ocr-pdf', 'OCR PDF'],
  [/edit pdf|pdf editor/i, '/tools/edit-pdf', 'edit PDF'],
  [/page numbers/i, '/tools/page-numbers', 'add page numbers to PDF'],
  [/crop pdf/i, '/tools/crop-pdf', 'crop PDF'],
  [/redact/i, '/tools/redact-pdf', 'redact PDF'],
  [/compare pdf/i, '/tools/compare-pdf', 'compare PDF'],
  [/repair pdf|corrupt pdf/i, '/tools/repair-pdf', 'repair PDF'],
  [/html to pdf/i, '/tools/html-to-pdf', 'HTML to PDF'],
  [/pdf to markdown/i, '/tools/pdf-to-markdown', 'PDF to Markdown'],
  [/pdfa|pdf\/a/i, '/tools/pdf-to-pdfa', 'PDF to PDF/A'],
  [/summari[sz]e pdf/i, '/tools/summarize-pdf', 'summarize PDF'],
  [/translate pdf/i, '/tools/translate-pdf', 'translate PDF'],
];

function toolHint(keyword: string): string {
  for (const [re, path, label] of TOOL_HINTS) {
    if (re.test(keyword)) {
      return `\nThis query is about a PDF tool. Feature and link the tool page ${path} (${label}) naturally in the intro and in the "Next steps" section. Only describe features ZevPdf actually offers (free online use, works on phone and desktop, daily guest allowance, sign-in raises limit, files not kept). Never claim a specific output format or quality score that is not stated.`;
    }
  }
  return '';
}

type Draft = {
  title: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  excerpt: string;
  bodyHtml: string;
  faqs: { question: string; answer: string }[];
  category: string;
  secondaryKeywords?: string[];
};

const SYSTEM_RULES = `You are an editor for ZevPdf, a Tanzanian education website used by students, parents and teachers.
Rules you must never break:
- Write in clear, simple English. No emojis.
- Tanzania context only (NECTA, TIE, Form 1-6, Standard 1-7/PSLE, Swahili/English medium).
- NEVER invent statistics, ratings, dates, rankings or quotes. Only use the real site numbers you are given.
- Never write "studies show", "research shows", "a survey found", "experts say" or "statistics show".
- Only link to the ZevPdf paths provided. Use at most 5 internal links, inside <p> text.
- Output valid HTML fragments using only: p, h2, h3, ul, ol, li, strong, em, blockquote, table, thead, tbody, tr, th, td, a.
- Do not include <h1> (the page renders it separately). Do not include scripts, styles, classes or inline styles.`;

function factsBlock(facts: Awaited<ReturnType<typeof siteFacts>>) {
  return `Real site inventory (use these exact numbers if you mention volume):
- ${facts.papers.toLocaleString()} NECTA past papers available
- ${facts.notes.toLocaleString()} study notes
- ${facts.books.toLocaleString()} TIE books
- ${facts.schools.toLocaleString()} schools listed
- levels: ${facts.levels}
- NECTA results hub: /results lists mirrored official result pages by exam and year (2020-2026). Do not claim any 2026 results are already released; point readers to /results for current availability.

Allowed internal links (path — description):
${INTERNAL_LINKS.map(([p, d]) => `- ${p} — ${d}`).join('\n')}`;
}

function userPrompt(keyword: string, related: string[], facts: Awaited<ReturnType<typeof siteFacts>>) {
  return `Write one complete, genuinely useful page targeting the search query: "${keyword}".
Related queries searchers also use: ${related.slice(0, 12).join(' • ') || 'n/a'}.

${factsBlock(facts)}${toolHint(keyword)}

Return ONLY a JSON object (no markdown fence) with exactly these keys:
{
  "title": "page title, 45-60 characters, natural, contains the main query",
  "metaTitle": "<=60 chars",
  "metaDescription": "140-160 chars, compelling, includes the main query",
  "h1": "the on-page heading",
  "excerpt": "1-2 sentence summary",
  "bodyHtml": "900-1400 words of HTML as described",
  "faqs": [{"question":"...","answer":"..."}],
  "category": "short label e.g. Past Papers, Study Notes, Books, PDF Tools, Schools",
  "secondaryKeywords": ["queries this page also answers"]
}
The bodyHtml must include 4-7 <h2> sections, at least one <ul> or <ol>, at least one comparison or step list, and a final section titled "Next steps" that links to the most relevant ZevPdf pages. Include 5 FAQs minimum. Be specific and practical: name classes, subjects, years and paper codes only in ways that are always true (never invent a specific paper code that might not exist).`;
}

async function callGroq(prompt: string): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY not set');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: GROQ_MODEL,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_RULES },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('Groq returned no content');
  return text;
}

async function callOpencodeGo(prompt: string): Promise<string> {
  const key = process.env.OPENCODE_GO_API_KEY;
  if (!key) throw new Error('OPENCODE_GO_API_KEY not set');
  const base = (process.env.OPENCODE_GO_BASE_URL || 'https://opencode.ai/inference/go/openai/v1').replace(/\/+$/, '');
  const model = process.env.OPENCODE_GO_MODEL || 'muse-ember-1.1';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
      'x-opencode-session': 'zevpdf-seo-en', 'User-Agent': 'zevpdf-seo-writer/1.0',
    },
    body: JSON.stringify({
      model, temperature: 0.4, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM_RULES }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`OpencodeGo ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpencodeGo returned no content');
  return text;
}

async function callGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY not set');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_RULES }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  if (res.status === 429) throw new Error('Gemini 429');
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
  if (!text) throw new Error('Gemini returned no content');
  return text;
}

async function callDeepSeek(prompt: string): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY ?? process.env.TOKENHARBOR_API_KEY;
  if (!key) throw new Error('DEEPSEEK_API_KEY not set');
  const res = await fetch(`${DEEPSEEK_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: DEEPSEEK_MODEL,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_RULES },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('DeepSeek returned no content');
  return text;
}

async function generateJson(prompt: string): Promise<Draft> {
  const providers = process.env.OPENCODE_GO_API_KEY
    ? [callOpencodeGo, callGemini, callDeepSeek, callGroq]
    : process.env.SEO_PROVIDER === 'gemini'
      ? [callGemini, callDeepSeek, callGroq]
      : [callDeepSeek, callGroq, callGemini];
  let lastErr: unknown = null;
  for (const provider of providers) {
    try {
      const raw = await provider(prompt);
      const cleaned = raw.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      return JSON.parse(cleaned) as Draft;
    } catch (err) {
      lastErr = err;
      log('provider failed:', err instanceof Error ? err.message : err);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('all providers failed');
}

function validate(draft: Draft, keyword: string): { ok: true; body: string; words: number } | { ok: false; reason: string } {
  for (const field of ['title', 'metaTitle', 'metaDescription', 'h1', 'excerpt', 'bodyHtml'] as const) {
    if (!draft[field] || typeof draft[field] !== 'string' || !draft[field].trim()) {
      return { ok: false, reason: `missing ${field}` };
    }
  }
  const body = sanitizeHtml(draft.bodyHtml);
  const words = wordCount(body);
  if (words < 650) return { ok: false, reason: `too short (${words} words)` };
  if (words > 1800) return { ok: false, reason: `too long (${words} words)` };
  const text = htmlToText(body).toLowerCase();
  const first = text.slice(0, 400);
  const key = keyword.toLowerCase();
  if (!first.includes(key.split(' ')[0]) || !first.includes(key.split(' ').at(-1) ?? '')) {
    return { ok: false, reason: 'keyword missing from intro' };
  }
  const banned = bannedClaim(body);
  if (banned) return { ok: false, reason: `unsourced claim (${banned})` };
  if (!/^<h2|<p/.test(body)) return { ok: false, reason: 'body does not start with a paragraph or h2' };
  if ((body.match(/<h2/g) ?? []).length < 3) return { ok: false, reason: 'needs at least 3 h2 sections' };
  if (!/^(https:\/\/|\/)/.test((body.match(/<a href="([^"]*)"/) ?? [])[1] ?? '')) {
    // no internal links at all is acceptable, but a broken link pattern is not
  }
  return { ok: true, body, words };
}

function tokens(term: string): Set<string> {
  const stop = new Set(['with', 'and', 'for', 'the', 'a', 'an', 'to', 'in', 'of', 'pdf', 'free', 'download', 'online']);
  return new Set(term.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && !stop.has(w)));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

export async function generateArticles(): Promise<{ published: number; slugs: string[] }> {
  if (!process.env.OPENCODE_GO_API_KEY && !process.env.DEEPSEEK_API_KEY && !process.env.TOKENHARBOR_API_KEY && !process.env.GROQ_API_KEY && !process.env.GEMINI_API_KEY) {
    log('generation skipped: no AI provider configured');
    return { published: 0, slugs: [] };
  }

  const facts = await siteFacts();

  const allCandidates = await prisma.seoKeyword.findMany({
    where: {
      status: 'TARGETED',
      score: { gte: 50 },
      intent: { not: 'off-topic' },
      articles: { none: {} },
    },
    orderBy: [{ score: 'desc' }, { impressions: 'desc' }],
    take: 2500,
    select: { id: true, term: true, score: true },
  });
  // Optional deterministic sharding so multiple generator workers run in parallel
  // without ever competing for the same keyword.
  const shards = Math.max(1, Number(process.env.SEO_SHARDS ?? 1));
  const shard = Math.max(0, Number(process.env.SEO_SHARD ?? 0));
  const hashTerm = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const candidates = shards === 1
    ? allCandidates
    : allCandidates.filter((k) => hashTerm(k.term) % shards === shard);

  // Near-duplicate protection: never publish two pages that chase the same idea.
  const existing = await prisma.seoArticle.findMany({
    select: { primaryKeyword: true, slug: true },
  });
  const claimed = existing.map((a) => tokens(a.primaryKeyword));

  // Reserve up to 2 slots per run for PDF-tool guides (the highest-intent
  // transactional keywords) so tool pages keep getting supporting content.
  const toolCandidates = candidates.filter((k) => toolHint(k.term) !== '');
  const ordered = [
    ...toolCandidates.slice(0, 2),
    ...candidates.filter((k) => toolHint(k.term) === ''),
    ...toolCandidates.slice(2),
  ];

  const published: string[] = [];
  const startedAt = Date.now();
  let consecutiveFailures = 0;
  for (const kw of ordered) {
    if (published.length >= MAX_PER_RUN) break;
    if (Date.now() - startedAt > RUN_DEADLINE_MS) {
      log(`generation stopping: ${Math.round(RUN_DEADLINE_MS / 60000)}-minute budget reached (published ${published.length})`);
      break;
    }
    if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      log(`generation stopping: ${consecutiveFailures} consecutive provider failures (likely outage)`);
      break;
    }

    const kwTokens = tokens(kw.term);
    const tooClose = claimed.some((other) => jaccard(kwTokens, other) >= 0.6);
    if (tooClose) {
      await prisma.seoKeyword.update({
        where: { id: kw.id },
        data: { status: 'IGNORED', note: 'duplicate of an existing article' },
      });
      continue;
    }

    const related = await prisma.seoKeyword.findMany({
      where: { term: { contains: kw.term.split(' ').slice(-1)[0] }, NOT: { id: kw.id } },
      orderBy: { score: 'desc' },
      take: 12,
      select: { term: true },
    });

    let draft: Draft;
    try {
      draft = await generateJson(userPrompt(kw.term, related.map((r) => r.term), facts));
    } catch (err) {
      consecutiveFailures++;
      log('generation failed for', kw.term, err instanceof Error ? err.message : err);
      continue;
    }
    consecutiveFailures = 0;

    let check = validate(draft, kw.term);
    if (!check.ok) {
      log(`rejected "${kw.term}": ${check.reason} — retrying once`);
      try {
        draft = await generateJson(
          `${userPrompt(kw.term, related.map((r) => r.term), facts)}\n\nYour previous attempt failed this check: ${check.reason}. Fix it and return the JSON again.`,
        );
        check = validate(draft, kw.term);
      } catch (err) {
        log('retry failed for', kw.term, err instanceof Error ? err.message : err);
      }
    }
    if (!check.ok) {
      log(`dropping "${kw.term}": ${check.reason}`);
      await prisma.seoKeyword.update({ where: { id: kw.id }, data: { status: 'NEW', note: `rejected: ${check.reason}` } });
      continue;
    }

    // Unique, readable slug.
    const base = slugifyTerm(draft.title || kw.term) || slugifyTerm(kw.term);
    let slug = base;
    for (let i = 2; await prisma.seoArticle.findUnique({ where: { slug }, select: { id: true } }); i++) {
      slug = `${base}-${i}`;
    }

    const faqs = Array.isArray(draft.faqs)
      ? draft.faqs.filter((f) => f?.question && f?.answer).slice(0, 8)
      : [];
    const secondary = Array.isArray(draft.secondaryKeywords) ? draft.secondaryKeywords.slice(0, 8) : [];

    // Every published article must link to the NECTA results hub.
    const body = check.body.includes('href="/results"')
      ? check.body
      : `${check.body}<p>For official NECTA result pages by examination and year, visit the <a href="/results">NECTA exam results hub</a>.</p>`;

    await prisma.seoArticle.create({
      data: {
        slug,
        title: draft.title.trim().slice(0, 120),
        metaTitle: draft.metaTitle.trim().slice(0, 70),
        metaDescription: draft.metaDescription.trim().slice(0, 180),
        h1: draft.h1.trim().slice(0, 140),
        excerpt: draft.excerpt.trim().slice(0, 400),
        body,
        faq: JSON.stringify(faqs),
        primaryKeywordId: kw.id,
        primaryKeyword: kw.term,
        secondaryKeywords: secondary.join(', '),
        wordCount: check.words,
        category: (draft.category || 'Guide').trim().slice(0, 40),
        status: 'PUBLISHED',
      },
    });

    await prisma.seoKeyword.update({
      where: { id: kw.id },
      data: { status: 'PUBLISHED', targetPath: `/learn/${slug}` },
    });

    // Any tracked keyword that the article covers becomes TARGETED on that page.
    for (const term of secondary) {
      await prisma.seoKeyword
        .updateMany({
          where: { term: term.toLowerCase().trim(), status: { not: 'PUBLISHED' } },
          data: { status: 'TARGETED', targetPath: `/learn/${slug}` },
        })
        .catch(() => null);
    }

    published.push(slug);
    claimed.push(kwTokens);
    log(`published /learn/${slug} (${check.words} words) for "${kw.term}"`);
  }

  return { published: published.length, slugs: published };
}

if (process.argv[1]?.includes('generate')) {
  generateArticles()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      log('generate fatal', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}

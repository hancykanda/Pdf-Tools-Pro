/**
 * Publish original Tanzanian-Kiswahili SEO guides for NECTA results keywords.
 * Uses the same DeepSeek writer and guardrails as generate.ts, but writes
 * natural Kiswahili (not translated English) and never invents facts, dates,
 * statistics, rankings or release claims.
 *
 * Env: SEO_MAX_ARTICLES, SEO_GEN_DEADLINE_MS, SEO_SHARDS, SEO_SHARD.
 */
import {
  bannedClaim, htmlToText, log, prisma, sanitizeHtml, siteFacts, slugifyTerm, wordCount,
} from './lib';

const MAX_PER_RUN = Number(process.env.SEO_MAX_ARTICLES ?? 40);
const DEADLINE_MS = Number(process.env.SEO_GEN_DEADLINE_MS ?? 45 * 60 * 1000);
const MODEL = process.env.SEO_DEEPSEEK_MODEL ?? process.env.DEEPSEEK_MODEL ?? 'deepseek-v4.1-flash:free';
const BASE = (process.env.SEO_DEEPSEEK_BASE_URL ?? process.env.DEEPSEEK_BASE_URL ?? 'https://tokenharbor.ai/v1').replace(/\/+$/, '');
const SHARDS = Math.max(1, Number(process.env.SEO_SHARDS ?? 1));
const SHARD = Math.max(0, Number(process.env.SEO_SHARD ?? 0));

const LINKS: [string, string][] = [
  ['/results', 'ukurasa wa matokeo ya NECTA kwa mtihani na mwaka (2020-2026)'],
  ['/results/standard-4', 'matokeo ya Darasa la Nne kwa mkoa na wilaya'],
  ['/results/form-2', 'matokeo ya Kidato cha Pili kwa mkoa na wilaya'],
  ['/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams', 'mwongozo wa hali ya mkopo wa HESLB (OLAMS)'],
  ['/schools', 'saraka ya shule za Tanzania'],
  ['/past-papers', 'karatasi za mitihani ya zamani za NECTA'],
  ['/notes', 'vidokezo vya masomo'],
  ['/books', 'vitabu vya TIE'],
];

const SYSTEM = `Wewe ni mhariri wa ZevPdf, tovuti ya elimu ya Tanzania inayotumiwa na wanafunzi, wazazi na walimu.
Kanuni usizovunja kamwe:
- Andika kwa Kiswahili safi, wazi na cha asili cha Tanzania. Hakuna emoji. Usitafsiri sentensi za Kiingereza kihalisi.
- Mada ya Tanzania pekee: NECTA, SFNA (Darasa la Nne), FTNA (Kidato cha Pili), PSLE (Darasa la Saba), CSEE, ACSEE, TIE, shule za Tanzania.
- USIBUNI takwimu, tarehe, saa, nafasi, alama, majina ya shule au taarifa za matokeo ya 2026. Usiseme matokeo ya 2026 yametoka; elekeza msomaji kwenye /results kuona upatikanaji wa sasa.
- Katazima maneno: "studies show", "research shows", "according to research", "a survey found", "experts say", "statistics show".
- Tumia viungo vya ZevPdf vilivyotolewa tu, hadi viungo 5, ndani ya <p> tu.
- Rudia HTML halali ukitumia tu: p, h2, h3, ul, ol, li, strong, em, table, thead, tbody, tr, th, td, a.
- Usiweke <h1>, script, style, class wala inline style.`;

type Draft = {
  title?: string; metaTitle?: string; metaDescription?: string; h1?: string;
  excerpt?: string; body?: string; faq?: { question: string; answer: string }[];
};

const GEMINI_MODEL = process.env.SEO_GEMINI_MODEL ?? 'gemini-3.5-flash-lite';

async function askGemini(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY not set');
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 160)}`);
    const json = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
    if (!text) throw new Error('Gemini returned no content');
    return text;
  }
  throw new Error('Gemini 429 after retries');
}

async function askDeepSeek(prompt: string): Promise<string> {
  const key = process.env.DEEPSEEK_API_KEY ?? process.env.TOKENHARBOR_API_KEY;
  if (!key) throw new Error('DEEPSEEK_API_KEY not set');
  const res = await fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL, temperature: 0.4, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const json = await res.json() as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('no content from writer');
  return text;
}

async function askOpencodeGo(prompt: string): Promise<string> {
  const key = process.env.OPENCODE_GO_API_KEY;
  if (!key) throw new Error('OPENCODE_GO_API_KEY not set');
  const base = (process.env.OPENCODE_GO_BASE_URL || 'https://opencode.ai/inference/go/openai/v1').replace(/\/+$/, '');
  const model = process.env.OPENCODE_GO_MODEL || 'muse-ember-1.1';
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`, 'Content-Type': 'application/json',
      'x-opencode-session': `zevpdf-seo-${SHARD}`, 'User-Agent': 'zevpdf-seo-writer/1.0',
    },
    body: JSON.stringify({
      model, temperature: 0.4, response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`OpencodeGo ${res.status}: ${(await res.text()).slice(0, 160)}`);
  const json = await res.json() as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpencodeGo returned no content');
  return text;
}

async function askAi(keyword: string, related: string[], facts: Awaited<ReturnType<typeof siteFacts>>): Promise<Draft> {
  const prompt = `Andika ukurasa mmoja kamili, wenye manufaa halisi, unaolenga swali hili la utafutaji: "${keyword}".
Maswali yanayohusiana: ${related.slice(0, 10).join(' • ') || 'hapana'}.

Hesabu halisi za tovuti (tumia tu ikiwa unataja idadi):
- Karatasi za mitihani ya zamani: ${facts.papers}
- Vidokezo: ${facts.notes}, Vitabu vya TIE: ${facts.books}, Shule zilizoorodheshwa: ${facts.schools}
- Ukurasa wa matokeo: /results una matokeo yaliyohifadhiwa kwa miaka 2020-2026; 2026 SFNA/FTNA inaonyeshwa "Coming Soon" mpaka NECTA itakapotoa.

Viungo vinavyoruhusiwa (njia — maelezo):
${LINKS.map(([p, d]) => `- ${p} — ${d}`).join('\n')}

Rudia JSON HALALI tu (bila alama za markdown) yenye funguo hizi:
{
  "title": "Kichwa cha ukurasa, herufi 45-60, kina swali kuu",
  "metaTitle": "Kichwa cha SEO, herufi <= 65",
  "metaDescription": "Maelezo mafupi ya SEO, herufi 120-155",
  "h1": "Kichwa kikuu cha ukurasa (kinatumika kwenye ukurasa)",
  "excerpt": "Muhtasari wa sentensi 1-2",
  "body": "HTML yenye angalau sehemu 4 za <h2>, aya za <p>, orodha na/au jedwali, maneno 700-1100; swali kuu limo kwenye aya ya kwanza; lazima iwe na <a href=\\"/results\\">",
  "faq": [{"question": "...", "answer": "..."}, ...] (maswali 3-4 yenye majibu mafupi, bila taarifa za kubuni)
}`;
  const providers = process.env.OPENCODE_GO_API_KEY
    ? [askOpencodeGo, askGemini, askDeepSeek]
    : [askGemini, askDeepSeek];
  let lastErr: unknown;
  for (const p of providers) {
    try { return JSON.parse((await p(prompt)).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()) as Draft; }
    catch (e) { lastErr = e; }
  }
  throw lastErr;
}

export async function generateSwahiliArticles(): Promise<{ published: number; slugs: string[] }> {
  if (!process.env.OPENCODE_GO_API_KEY && !process.env.GEMINI_API_KEY && !process.env.DEEPSEEK_API_KEY && !process.env.TOKENHARBOR_API_KEY) {
    return { published: 0, slugs: [] };
  }
  const facts = await siteFacts();
  const all = await prisma.seoKeyword.findMany({
    where: { status: 'TARGETED', sources: { contains: 'sw2026' }, articles: { none: {} } },
    orderBy: [{ score: 'desc' }, { volume: 'desc' }],
    take: 2000,
    select: { id: true, term: true },
  });
  const hashTerm = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const candidates = SHARDS === 1 ? all : all.filter((k) => hashTerm(k.term) % SHARDS === SHARD);
  const existing = await prisma.seoArticle.findMany({ select: { primaryKeyword: true } });
  const claimed = new Set(existing.map((a) => a.primaryKeyword.toLowerCase().replace(/\s+/g, ' ')));

  const published: string[] = [];
  const started = Date.now();
  let fails = 0;
  for (const kw of candidates) {
    if (published.length >= MAX_PER_RUN || Date.now() - started > DEADLINE_MS || fails >= 6) break;
    const norm = kw.term.toLowerCase().replace(/\s+/g, ' ');
    if (claimed.has(norm)) continue;
    try {
      const draft = await askAi(kw.term, candidates.slice(0, 15).map((x) => x.term).filter((x) => x !== kw.term), facts);
      const body = sanitizeHtml(draft.body || '');
      if (wordCount(body) < 450) { fails++; log('sw too short:', kw.term); continue; }
      const bad = bannedClaim(body);
      if (bad) { fails++; log('sw banned claim:', kw.term, bad); continue; }
      const intro = htmlToText(body).slice(0, 400).toLowerCase();
      const head = norm.split(' ').slice(0, 4).join(' ');
      if (!intro.includes(head) && !(draft.h1 || '').toLowerCase().includes(head)) {
        fails++; log('sw keyword missing from intro:', kw.term); continue;
      }
      // Every published article must link to the NECTA results hub.
      const finalBody = body.includes('href="/results"')
        ? body
        : `${body}<p>Angalia upatikanaji wa matokeo ya NECTA kwa mtihani na mwaka kwenye <a href="/results">ukurasa wa matokeo ya NECTA</a>.</p>`;
      const slug = slugifyTerm(draft.h1 || draft.title || kw.term).slice(0, 90);
      if (!slug || await prisma.seoArticle.findUnique({ where: { slug }, select: { id: true } })) continue;
      const faq = Array.isArray(draft.faq) ? draft.faq.filter((x) => x && x.question && x.answer).slice(0, 5) : [];
      await prisma.seoArticle.create({
        data: {
          slug,
          title: (draft.title || draft.h1 || kw.term).slice(0, 140),
          metaTitle: (draft.metaTitle || draft.title || kw.term).slice(0, 140),
          metaDescription: (draft.metaDescription || draft.excerpt || kw.term).slice(0, 220),
          h1: (draft.h1 || draft.title || kw.term).slice(0, 140),
          excerpt: (draft.excerpt || '').slice(0, 400),
          body: finalBody, faq: JSON.stringify(faq),
          primaryKeyword: kw.term,
          secondaryKeywords: candidates.slice(0, 6).map((x) => x.term).join(', '),
          wordCount: wordCount(body),
          category: 'Matokeo ya NECTA (Kiswahili)',
          status: 'PUBLISHED',
          primaryKeywordId: kw.id,
        },
      });
      await prisma.seoKeyword.update({ where: { id: kw.id }, data: { status: 'PUBLISHED' } });
      claimed.add(norm);
      published.push(slug);
      fails = 0;
      log(`sw published /learn/${slug} (${wordCount(body)} words) for "${kw.term}"`);
      await new Promise((r) => setTimeout(r, Number(process.env.SEO_DELAY_MS ?? 2000)));
    } catch (e) {
      fails++;
      log('sw error:', kw.term, e instanceof Error ? e.message.slice(0, 120) : e);
    }
  }
  log(`SW DONE published ${published.length}`);
  return { published: published.length, slugs: published };
}

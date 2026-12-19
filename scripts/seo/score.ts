/**
 * Step 3 — score every tracked keyword into an opportunity score.
 *
 * Signals (all free):
 * - demand  : how many autocomplete lists the term appeared in (`volume`)
 * - ease    : a heuristic competition proxy (long-tail + our content verticals score easier)
 * - fit     : how well the term matches what ZevPdf actually has (papers, notes, books, tools, schools)
 * - GSC     : real impressions/clicks/position when a service account is configured
 */
import { log, prisma } from './lib';

/** Verticals we can genuinely satisfy, with how strongly they match intent. */
const FITS: { re: RegExp; weight: number; intent: string }[] = [
  { re: /past paper|past papers|exam paper|mtihani|necta|psle|national exam/, weight: 1, intent: 'informational' },
  { re: /\banswers?\b|marking scheme|solved/, weight: 0.98, intent: 'informational' },
  { re: /note|notes|revision|study guide|syllabus/, weight: 0.95, intent: 'informational' },
  { re: /tie book|textbook|books?|library|uchambuzi|book analysis|literature|riwaya|tamthiliya|hadithi|shairi/, weight: 0.95, intent: 'informational' },
  { re: /pdf|merge|compress|split|word to pdf|pdf to word|jpg to pdf|pdf to jpg|png to pdf|excel|powerpoint|convert|converter|ocr|edit pdf|pdf editor|watermark|sign pdf|rotate|unlock|protect|redact|crop|page numbers|remove pages|extract pages|repair|compare pdf|scan to pdf|html to pdf|summarize|translate|markdown|pdfa/, weight: 0.95, intent: 'transactional' },
  { re: /school|schools|shule|secondary school|primary school|boarding|madrasa|nursery/, weight: 0.9, intent: 'navigational' },
  { re: /how to|how do|why |what is|guide|tips|best way|steps/, weight: 0.85, intent: 'informational' },
  { re: /form (one|two|three|four|five|six|1|2|3|4|5|6)|standard (one|two|three|four|five|six|seven|1|2|3|4|5|6|7)/, weight: 0.95, intent: 'informational' },
  { re: /subject|mathematics|biology|physics|chemistry|geography|history|civics|kiswahili|english|commerce|bookkeeping|accounting/, weight: 0.9, intent: 'informational' },
  { re: /scholarship|bursary|loan|admission|results|selection|joining instructions/, weight: 0.7, intent: 'informational' },
];

const OFF_TOPIC = /jobs?|vacanc|salary|betting|movie|music download|recipe|hotel|flight|car |phone price/;

function fitOf(term: string): { score: number; intent: string } {
  if (OFF_TOPIC.test(term)) return { score: 0.05, intent: 'off-topic' };
  let best = 0.25;
  let intent = 'informational';
  for (const f of FITS) {
    if (f.re.test(term)) {
      if (f.weight > best) {
        best = f.weight;
        intent = f.intent;
      }
    }
  }
  return { score: best, intent };
}

function difficultyOf(term: string): number {
  const words = term.split(/\s+/).length;
  let d = 48;
  if (words === 1) d += 25;
  else if (words === 2) d += 12;
  else if (words >= 4) d -= 14;
  else if (words === 3) d -= 6;
  if (/\b(best|top|free|online|download)\b/.test(term)) d += 6;
  if (/\b(pdf|download|answers?|swahili|notes?|uchambuzi|\d{4})\b/.test(term)) d -= 12;
  return Math.max(5, Math.min(95, Math.round(d)));
}

export async function scoreKeywords(): Promise<number> {
  const keywords = await prisma.seoKeyword.findMany({
    select: {
      id: true, term: true, volume: true, impressions: true, clicks: true, ctr: true,
      position: true, status: true, targetPath: true,
    },
  });

  let updated = 0;
  for (const k of keywords) {
    const demand = Math.min(100, Math.max(4, (k.volume ?? 1) * 9));
    const difficulty = difficultyOf(k.term);
    const fit = fitOf(k.term);

    let gscBoost = 0;
    if (k.impressions > 0) {
      const pos = k.position ?? 100;
      if (pos <= 3) gscBoost += 8; // already visible: small tasks only
      else if (pos <= 10) gscBoost += 22;
      else if (pos <= 20) gscBoost += 40; // page 2: the cheapest wins live here
      else if (pos <= 35) gscBoost += 28;
      else gscBoost += 12;
      if (k.impressions >= 50 && k.ctr < 0.02) gscBoost += 12; // high demand, bad click-through
      if (k.clicks > 0) gscBoost += 6;
    }

    const score = Math.max(
      0,
      Math.min(
        100,
        0.34 * demand + 0.26 * (100 - difficulty) + 0.30 * (fit.score * 100) + gscBoost,
      ),
    );

    // Never downgrade a keyword we have already published for.
    const status =
      k.status === 'PUBLISHED' ? 'PUBLISHED' : fit.score < 0.4 ? 'IGNORED' : score >= 45 ? 'TARGETED' : 'NEW';

    await prisma.seoKeyword.update({
      where: { id: k.id },
      data: {
        difficulty,
        intent: fit.intent,
        score: Math.round(score * 10) / 10,
        status,
      },
    });
    updated++;
  }

  log(`scored ${updated} keywords`);
  return updated;
}

if (process.argv[1]?.includes('score')) {
  scoreKeywords()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      log('score fatal', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}

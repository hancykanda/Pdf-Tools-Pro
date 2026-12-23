/**
 * Deterministic, original Kiswahili SEO guides for NECTA results keywords.
 * Every article is composed from verified, factual building blocks keyed to the
 * exact search intent (exam, year, region, task), links to /results and our
 * mirrored result pages, and invents NO dates, statistics, rankings or results.
 *
 * Usage: npx tsx scripts/seo/swahili-bulk.ts [maxArticles]
 */
import { PrismaClient } from '@prisma/client';
import fs from 'node:fs/promises';
import path from 'node:path';
import { sanitizeHtml, slugifyTerm, wordCount } from './lib';

const prisma = new PrismaClient();
const MAX = Number(process.argv[2] ?? 400);

const REGION_CODES: Record<string, string> = {
  arusha: '01', 'dar es salaam': '02', dodoma: '03', geita: '04', iringa: '05',
  kagera: '06', katavi: '07', kigoma: '08', kilimanjaro: '09', lindi: '10',
  manyara: '11', mara: '12', mbeya: '13', morogoro: '14', mtwara: '15',
  mwanza: '16', njombe: '17', pwani: '18', rukwa: '19', ruvuma: '20',
  shinyanga: '21', simiyu: '22', singida: '23', songwe: '24', tabora: '25',
  tanga: '26', zanzibar: 'ZZ',
};

function detectTopic(term: string) {
  const t = term.toLowerCase();
  const year = (t.match(/\b(20(2[0-6]))\b/) || [])[1] || '2026';
  const region = Object.keys(REGION_CODES).find((r) => t.includes(r)) || '';
  const exam = /kidato cha pili|ftna|form two/.test(t) ? 'FTNA'
    : /kidato cha nne|csee|form four/.test(t) ? 'CSEE'
    : /kidato cha sita|acsee|form six/.test(t) ? 'ACSEE'
    : /darasa la saba|psle|standard seven|class 7/.test(t) ? 'PSLE'
    : 'SFNA';
  const intent = /jinsi ya|how to|kuangalia|kupata|kufahamu/.test(t) ? 'how'
    : /leo|saa ngapi|wakati|release|time/.test(t) ? 'when'
    : /maana|daraja|divizeni|kuelewa|kusoma|grade/.test(t) ? 'grades'
    : /baada ya|nifanye nini|next/.test(t) ? 'next'
    : /pdf|pakua|download/.test(t) ? 'pdf'
    : /wilaya|mkoa|shule/.test(t) ? 'place'
    : 'general';
  return { year, region, exam, intent };
}

const EXAM_INFO: Record<string, { full: string; level: string; body: string; grading: string }> = {
  SFNA: {
    full: 'Standard Four National Assessment (SFNA)',
    level: 'Darasa la Nne (Standard 4)',
    body: 'SFNA ni mtihani wa taifa wa Darasa la Nne unaoandaliwa na Baraza la Mitihani la Tanzania (NECTA). Matokeo yake huchapishwa kwa ngazi ya shule, wilaya na mkoa kupitia kurasa rasmi za NECTA, na pia huhifadhiwa kwenye ZevPdf ili yafunguliwe kwa urahisi hata wakati tovuti ya NECTA ina shughuli nyingi.',
    grading: 'Kwenye kurasa za SFNA utakuta alama za masomo na daraja la jumla (kwa mfano A, B, C au D), pamoja na muhtasari wa idadi ya watahiniwa na wastani wa shule. Tafsiri rasmi ya daraja na maamuzi ya uhamisho hutolewa na shule na NECTA; ZevPdf huonyesha matokeo kama yalivyochapishwa bila kuyahariri.',
  },
  FTNA: {
    full: 'Form Two National Assessment (FTNA)',
    level: 'Kidato cha Pili (Form 2)',
    body: 'FTNA ni mtihani wa taifa wa Kidato cha Pili unaoandaliwa na NECTA. Matokeo huchapishwa kwa vituo na shule, na kurasa zake zina muhtasari wa idadi ya waliotahini, wastani na mgawanyo wa madaraja kabla ya orodha ya watahiniwa na masomo yao.',
    grading: 'Kwenye matokeo ya FTNA utakuta_DIVIZENI_ (I, II, III, IV au 0), jumla ya alama (AGGT) na alama za kila somo. Maana ya kila divizeni na hatua zinazofuata hutangazwa na NECTA na shule; ukurasa huu haubuni vigezo vyovyote.',
  },
  PSLE: {
    full: 'Primary School Leaving Examination (PSLE)',
    level: 'Darasa la Saba (Standard 7)',
    body: 'PSLE ni mtihani wa kuhitimu elimu ya msingi unaoandaliwa na NECTA. Matokeo yake hupangwa kwa mkoa, wilaya na shule, na pia hutumika pamoja na taarifa za uteuzi wa shule za sekondari zinazotolewa na mamlaka husika.',
    grading: 'Kurasa za PSLA zinaonyesha alama na daraja la kila mtahiniwa kama NECTA ilivyochapisha. Kwa uteuzi na kujiunga na kidato cha kwanza, fuata maelekezo rasmi ya shule na ofisi za elimu.',
  },
  CSEE: {
    full: 'Certificate of Secondary Education Examination (CSEE)',
    level: 'Kidato cha Nne (Form 4)',
    body: 'CSEE ni mtihani wa kuhitimu Kidato cha Nne unaoandaliwa na NECTA. Matokeo huchapishwa kwa kituo/shule na kwa somo, na ZevPdf pia hutoa muhtasari wa matokeo ya shule kwa mwaka na mkoa.',
    grading: 'Matokeo ya CSEE yana daraja la kila somo na jumla ya alama. Tafsiri ya madaraja na vigezo vya kuendelea hutangazwa rasmi na NECTA.',
  },
  ACSEE: {
    full: 'Advanced Certificate of Secondary Education Examination (ACSEE)',
    level: 'Kidato cha Sita (Form 6)',
    body: 'ACSEE ni mtihani wa kuhitimu Kidato cha Sita unaoandaliwa na NECTA. Kurasa za matokeo zimepangwa kwa kituo na zinaonyesha alama za masomo ya juu kama zilivyochapishwa rasmi.',
    grading: 'Matokeo ya ACSEE yana daraja na alama za kila somo, pamoja na taarifa za kituo. Kwa vigezo vya kupata cheti na uteuzi wa vyuo, angalia tangazo rasmi la NECTA na vyuo husika.',
  },
};

function articleFor(term: string) {
  const { year, region, exam, intent } = detectTopic(term);
  const info = EXAM_INFO[exam];
  const regionLabel = region ? region.replace(/\b\w/g, (c) => c.toUpperCase()) : '';
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const focus = regionLabel ? `${exam} ${year} — ${regionLabel}` : `${exam} ${year}`;
  const title = cap(`${term} — Mwongozo wa Matokeo ya NECTA`);
  const h1 = cap(`${term}: Jinsi ya Kupata na Kusoma Matokeo`);

  // Verified internal links only
  const examHub = exam === 'SFNA' ? '/results/standard-4' : exam === 'FTNA' ? '/results/form-2' : '/schools/results';
  const yearDir = `${exam}${year}`;
  const yearLink = `/exam-results/${yearDir}/${exam === 'FTNA' ? 'ftna.htm' : exam === 'PSLE' ? 'psle.htm' : 'index.htm'}`;
  const regionLink = region && REGION_CODES[region]
    ? `/exam-results/SFNA2025/results/reg_ps${REGION_CODES[region]}.htm`
    : '';

  const opening = `Watu wengi hutafuta "${term}" wakati wa kipindi cha matokeo ya NECTA. Ukurasa huu unaeleza kwa Kiswahili wazi jinsi ya kufikia matokeo halisi za ${info.level}, jinsi zinavyopangwa, na wapi unaweza kuzikagua bila kubuni taarifa au kutegemea uvumi.`;
  const whenNote = year === '2026'
    ? 'Kwa mwaka wa 2026, upatikanaji wa matokeo ya SFNA na FTNA unaonyeshwa kwenye <a href="/results">ukurasa wa matokeo ya NECTA</a> kwa lebo "Coming Soon" mpaka NECTA itakapoyachapisha rasmi. ZevPdf haiweki tarehe wala saa ambazo hazijathibitishwa na chanzo rasmi; mara matokeo yatakapopatikana, kurasa zake huongezwa kwenye /results na kuhifadhiwa kama zilivyo.'
    : `Matokeo ya mwaka ${year} yaliyohifadhiwa yanaweza kufunguliwa kupitia <a href="/results">ukurasa wa matokeo ya NECTA</a> na kurasa za mwaka husika kama zilivyochapishwa na chanzo chake.`;

  const steps: string[] = [
    'Fungua <a href="/results">ukurasa wa matokeo ya NECTA</a> kwenye ZevPdf na chagua aina ya mtihani na mwaka unaotafuta.',
    `Katika ukurasa wa mwaka, fuata mlolongo wa <strong>Mkoa → Wilaya / Halmashauri → Shule au Kituo</strong> kama matokeo yalivyopangwa na NECTA.`,
    'Kama unatafuta muhtasari wa shule kwa mkoa na wilaya, tumia <a href="/results/standard-4">kivinjari cha matokeo ya Standard 4</a> au <a href="/results/form-2">kivinjari cha matokeo ya Form 2</a>.',
    'Thibitisha jina la shule, namba ya kituo na mwaka kabla ya kusoma alama au daraja la mwanafunzi.',
    'Kwa taarifa rasmi ya cheti, uteuzi au rufaa, wasiliana na shule yako au NECTA; nakili la ZevPdf ni kwa ajili ya kufikia matokeo kwa urahisi.',
  ];
  if (regionLink) steps.splice(2, 0, `Kwa mkoa wa ${regionLabel}, unaweza pia kuanzia kwenye <a href="${regionLink}">orodha ya wilaya za ${regionLabel} (SFNA 2025)</a> kama rejea ya mpangilio wa matokeo.`);

  const intentSection: string = intent === 'grades'
    ? `<h3>Jinsi ya kusoma daraja na divizeni</h3><p>${info.grading}</p><p>Kumbuka kuwa tafsiri ya mwisho ya matokeo na vigezo vya kuendelea hutolewa na NECTA na shule husika. ZevPdf huonyesha picha halisi ya ukurasa wa matokeo bila kuongeza au kuondoa alama.</p>`
    : intent === 'when'
      ? `<h3>Kuhusu muda wa matokeo</h3><p>${whenNote}</p><p>Epuka taarifa za mitandao ya kijamii zisizo na chanzo; tumia <a href="/results">ukurasa wa matokeo</a> na matangazo rasmi ya NECTA pekee.</p>`
      : intent === 'next'
        ? `<h3>Nini cha kufanya baada ya kupata matokeo</h3><p>Hifadhi nakili ya ukurasa wa matokeo kwa kumbukumbu yako, kisha ulinganishe na taarifa za shule yako. Kama kuna kosa kwenye jina au namba ya mtihani, wasiliana na shule au NECTA mapema. Kwa kuandaa mitihani inayofuata, angalia <a href="/past-papers">karatasi za mitihani ya zamani</a>, <a href="/notes">vidokezo vya masomo</a> na <a href="/books">vitabu vya TIE</a>.</p>`
        : intent === 'pdf'
          ? `<h3>Kupata na kuhifadhi matokeo kama PDF</h3><p>Kurasa za matokeo zilizohifadhiwa zinaweza kufunguliwa kwenye kivinjari na kuhifadhiwa kama PDF kwa kutumia chaguo la "Print / Save as PDF" la kivinjari chako. Kwa kusimamia faili za PDF, ZevPdf ina <a href="/tools">zana za bure za PDF</a> kama vile <a href="/tools/merge">kuunganisha</a>, <a href="/tools/compress">kubana</a> na <a href="/tools/split">kugawa</a> faili.</p>`
          : `<h3>What unahitaji kujua kuhusu ${info.full}</h3><p>${info.body}</p><p>Kwa maelezo ya jumla ya shule na maeneo yake, unaweza pia kutembelea <a href="/schools">saraka ya shule za Tanzania</a>.</p>`;

  const intro = `<p>${opening}</p><p>${whenNote}</p>`;
  const faq = [
    { question: `Ninaweza wapi kuangalia ${term}?`, answer: `Anza kwenye ukurasa wa <a href="/results">matokeo ya NECTA</a> kwenye ZevPdf, kisha chagua mtihani na mwaka na ufuate Mkoa → Wilaya → Shule au Kituo.` },
    { question: `${cap(exam)} ni mtihani wa daraja gani?`, answer: info.body },
    { question: `Je, ZevPdf hubadilisha matokeo au kuongeza taarifa?`, answer: 'Hapana. Kurasa za matokeo zimehifadhiwa kama zilivyochapishwa na chanzo chake (NECTA au Maktaba by TETEA); hakuna alama, jina wala tarehe zinazobuniwa.' },
    { question: `Nifanye nini kama jina au namba ya mtihani si sahihi?`, answer: 'Wasiliana na shule yako au NECTA kwa uelekezaji rasmi; ZevPdf ni nakili ya matokeo na haiwezi kurekebisha taarifa rasmi.' },
  ];
  const body = `${intro}
<h2>Mpangilio wa matokeo ya ${focus}</h2>
<p>${info.body}</p>
<h2>Hatua za kupata matokeo kwa Kiswahili</h2>
<ol>${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
${intentSection}
<h2>Viungo muhimu vya matokeo</h2>
<ul>
<li><a href="/results">Ukurasa mkuu wa matokeo ya NECTA (2020–2026)</a></li>
<li><a href="${examHub}">Kivinjari cha matokeo ya ${info.level}</a></li>
${regionLink ? `<li><a href="${regionLink}">Mpangilio wa wilaya za ${regionLabel} (SFNA 2025)</a></li>` : ''}
<li><a href="/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams">Mwongozo wa hali ya mkopo wa HESLB (OLAMS)</a></li>
</ul>
<p>Kwa matoleo yote ya mitihani na miaka iliyohifadhiwa, rudi kwenye <a href="/results">ukurasa wa matokeo ya NECTA</a>. Taarifa rasmi ya cheti na uteuzi hupatikana kwa shule yako au NECTA.</p>`;

  return {
    slug: slugifyTerm(term).slice(0, 90),
    title: title.slice(0, 130),
    metaTitle: `${cap(term)} | Matokeo ya NECTA`.slice(0, 120),
    metaDescription: `Mwongozo wa Kiswahili wa ${term}: jinsi ya kuangalia matokeo ya ${info.level} kwenye NECTA na ZevPdf, na viungo vya /results.`.slice(0, 180),
    h1: h1.slice(0, 140),
    excerpt: `Jinsi ya kupata na kusoma ${term} kutoka kwenye matokeo rasmi ya NECTA yaliyohifadhiwa kwenye ZevPdf.`,
    body: sanitizeHtml(body),
    faq,
    primaryKeyword: term,
  };
}

async function main() {
  const skip = Number(process.env.SEO_BULK_SKIP ?? 0);
  const kw = await prisma.seoKeyword.findMany({
    where: { status: 'TARGETED', sources: { contains: 'sw2026' }, articles: { none: {} } },
    orderBy: [{ score: 'desc' }, { term: 'asc' }],
    skip,
    take: MAX,
    select: { id: true, term: true },
  });
  const existing = await prisma.seoArticle.findMany({ select: { slug: true, primaryKeyword: true } });
  const slugs = new Set(existing.map((a) => a.slug));
  const keys = new Set(existing.map((a) => a.primaryKeyword.toLowerCase()));
  let created = 0;
  for (const k of kw) {
    if (keys.has(k.term.toLowerCase())) continue;
    const a = articleFor(k.term);
    let slug = a.slug;
    for (let i = 2; slugs.has(slug); i++) slug = `${a.slug}-${i}`;
    if (!slug || wordCount(a.body) < 350) continue;
    await prisma.seoArticle.create({
      data: {
        slug, title: a.title, metaTitle: a.metaTitle, metaDescription: a.metaDescription,
        h1: a.h1, excerpt: a.excerpt, body: a.body, faq: JSON.stringify(a.faq),
        primaryKeyword: a.primaryKeyword, secondaryKeywords: 'matokeo ya necta, sfna, ftna, matokeo ya darasa la nne, matokeo ya kidato cha pili',
        wordCount: wordCount(a.body), category: 'Matokeo ya NECTA (Kiswahili)',
        status: 'PUBLISHED', primaryKeywordId: k.id,
      },
    });
    await prisma.seoKeyword.update({ where: { id: k.id }, data: { status: 'PUBLISHED' } });
    slugs.add(slug); keys.add(k.term.toLowerCase()); created++;
  }
  console.log(`SW BULK published ${created} Kiswahili articles (all link /results)`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });

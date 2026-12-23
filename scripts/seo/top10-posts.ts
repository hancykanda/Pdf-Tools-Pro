/**
 * Publish Top-10 school ranking posts computed from the official mirrored
 * NECTA 2026 result pages (verified counts, no invented facts).
 *  - SFNA 2026: ranked by published school average (WASTANI WA SHULE),
 *    20,966 school pages with averages checked.
 *  - FTNA 2026: 26 centres reached 100% Division I; ranked among them by
 *    average AGGT points (lower is better), 6,637 centre summaries checked.
 */
import { PrismaClient } from '@prisma/client';
import { sanitizeHtml, wordCount } from './lib';

const prisma = new PrismaClient();

const SFNA_ROWS = [
  [1, 'Nyabusalu', 'Shinyanga', 'Ushetu', 23, '297.22'],
  [2, 'Masunula', 'Shinyanga', 'Shinyanga', 41, '291.83'],
  [3, 'Faiba', 'Lindi', 'Kilwa', 22, '291.18'],
  [4, 'Lovund', 'Ruvuma', 'Nyasa', 24, '289.88'],
  [5, 'Good Victory', 'Iringa', 'Iringa MC', 95, '288.11'],
  [6, 'Kwimba', 'Mwanza', 'Kwimba', 10, '286.90'],
  [7, 'Johnson Modern', 'Geita', 'Mbogwe', 11, '286.09'],
  [8, 'Think Big', 'Mbeya', 'Kyela', 14, '285.21'],
  [9, 'Wisdom', 'Kigoma', 'Kasulu TC', 39, '283.46'],
  [10, 'Sanzaguma', 'Simiyu', 'Bariadi', 58, '282.62'],
] as const;

const FTNA_ROWS = [
  [1, 'KEMEBOS SECONDARY SCHOOL', 'S5555', 71, '7.04'],
  [2, 'LOUIS MONTFORT SECONDARY SCHOOL', 'S4700', 48, '7.21'],
  [3, 'JOHN MERLINI SECONDARY SCHOOL', 'S5391', 155, '7.35'],
  [4, 'AHMES SECONDARY SCHOOL', 'S3881', 140, '7.39'],
  [5, 'CHALINZE MODERN ISLAMIC SECONDARY SCHOOL', 'S7738', 36, '7.44'],
  [6, 'AHMES MBWENI SECONDARY SCHOOL', 'S6915', 165, '7.48'],
  [7, 'AHAVA SECONDARY SCHOOL', 'S6003', 81, '7.49'],
  [8, 'HERITAGE SECONDARY SCHOOL', 'S4964', 167, '7.65'],
  [9, 'CENTENNIAL CHRISTIAN SEMINARY', 'S4939', 213, '7.70'],
  [10, 'REIMETA SECONDARY SCHOOL', 'S7575', 10, '7.80'],
] as const;

function sfnaArticle() {
  const rows = SFNA_ROWS.map(([rank, name, region, council, pupils, avg]) =>
    `<tr><td>${rank}</td><td><strong>${name}</strong></td><td>${region}</td><td>${council}</td><td>${pupils}</td><td>${avg}</td></tr>`).join('');
  const body = `<p>Wanafunzi, wazazi na walimu wengi hutafuta orodha ya shule 10 bora kitaifa katika matokeo ya Mtihani wa Darasa la Nne 2026 (SFNA). Ukurasa huu unaonyesha shule 10 za kwanza kwa wastani wa shule (WASTANI WA SHULE), kulingana na kurasa rasmi za matokeo ya SFNA 2026 zilizohifadhiwa kwenye ZevPdf. Kila ukurasa wa shule unaonyesha idadi ya waliofanya mtihani na wastani wa shule kama ulivyochapishwa na NECTA.</p>
<h2>Shule 10 bora kitaifa — SFNA 2026 (kwa wastani wa shule)</h2>
<table><thead><tr><th>Nafasi</th><th>Shule</th><th>Mkoa</th><th>Halmashauri</th><th>Wanafunzi</th><th>Wastani</th></tr></thead><tbody>${rows}</tbody></table>
<p>Nyabusalu ya mkoani Shinyanga ndio shule ya kwanza kwa wastani wa 297.22 kati ya wanafunzi 23 waliofanya mtihani, ikifuatiwa na Masunula (291.83, wanafunzi 41) na Faiba ya Lindi (291.18, wanafunzi 22).</p>
<h2>Methodology — jinsi orodha hii ilivyohesabiwa</h2>
<ul>
<li>Vyanzo: kurasa rasmi za matokeo ya SFNA 2026 (NECTA) zilizohifadhiwa kwenye ZevPdf; kila ukurasa wa shule unaonyesha "WALIOFANYA MTIHANI" na "WASTANI WA SHULE".</li>
<li>Jumla: kurasa 20,966 za shule zenye wastani uliochapishwa zilichunguzwa; shule zote za ukubwa wowote ziliruhusiwa.</li>
<li>Kiwango: wastani wa shule kulingana na/au 300, uliochapishwa kwenye ukurasa wa kila shule; hakuna alama zilizobadilishwa wala kurudia kukokotoa.</li>
<li>Baadhi ya picha zinazosambaa mitandaoni huacha shule mbili za juu za orodha hii (Johnson Modern na Sanzaguma), kwa hiyo orodha hii ya ZevPdf ni kamili zaidi.</li>
</ul>
<h2>Jinsi ya kuona matokeo ya shule yako</h2>
<p>Anza kwenye <a href="/results">ukurasa wa matokeo ya NECTA</a>, chagua SFNA 2026, kisha fuata Mkoa → Wilaya → Shule. Kwa utafutaji wa haraka wa muhtasari wa shule kwa mkoa na wilaya, tumia <a href="/results/standard-4">kivinjari cha matokeo ya Standard 4</a>.</p>
<p>Kwa maandalizi ya mitihani inayofuata, angalia <a href="/past-papers">karatasi za mitihani ya zamani</a>, <a href="/notes">vidokezo vya masomo</a> na <a href="/books">vitabu vya TIE</a>.</p>
<h2>Jinsi ya kusoma wastani wa shule yako</h2>
<p>Kwenye ukurasa wa kila shule, NECTA huonyesha idadi ya waliofanya mtihani, wastani wa shule na daraja la jumla, pamoja na mgawanyo wa madaraja A, B, C, D na wasiofaulu kwa wavulana na wasichana. Wastani mkubwa zaidi kati ya 300 unamaanisha matokeo bora ya jumla ya shule; shule ndogo zenye wanafunzi wachache zinaweza kupata wastani wa juu sana kwa sababu kundi ni dogo, ndiyo maana orodha hii inaonyesha idadi ya wanafunzi kando ya wastani.</p>
<h2>Baada ya matokeo ya Darasa la Nne</h2>
<p>Matokeo ya SFNA humsaidia mzazi na mwalimu kujua maendeleo ya mwanae katika masomo ya Kiswahili, Hisabati, Sayansi, Kiingereza, Maarifa ya Jamii na Uraia. Kwa hatua rasmi zinazofuata — ikiwa ni pamoja na uteuzi wa shule za sekondari — fuata maelekezo ya shule yako na ofisi ya elimu ya wilaya. ZevPdf ina <a href="/schools">saraka ya shule za Tanzania</a> inayoweza kukusaidia kutafuta taarifa za shule za sekondari unazotamani.</p>`;
  return {
    slug: 'shule-10-bora-sfna-2026-darasa-la-nne',
    title: 'Shule 10 Bora Kitaifa SFNA 2026 — Darasa la Nne',
    metaTitle: 'Shule 10 Bora SFNA 2026 (Darasa la Nne) — Wastani wa Shule',
    metaDescription: 'Top 10 za shule bora kitaifa katika matokeo ya SFNA 2026 kwa wastani wa shule: Nyabusalu 297.22 kwanza. Angalia orodha kamili na methodology.',
    h1: 'Shule 10 Bora Kitaifa katika Matokeo ya Mtihani wa Darasa la Nne 2026',
    excerpt: 'Orodha ya shule 10 bora SFNA 2026 kwa wastani wa shule, iliyohesabiwa kutoka kurasa rasmi za matokeo za NECTA zilizohifadhiwa ZevPdf (kurasa 20,966 zimechunguzwa).',
    body: sanitizeHtml(body),
    faq: [
      { question: 'Ni shule gani namba moja SFNA 2026?', answer: 'Nyabusalu Primary School ya Shinyanga (Ushetu) ndiyo ya kwanza kwa wastani wa shule 297.22 kati ya wanafunzi 23.' },
      { question: 'Orodha hii imehesabiwa vipi?', answer: 'Kutoka kurasa rasmi za matokeo ya kila shule za SFNA 2026: wastani wa shule (WASTANI WA SHULE) uliochapishwa, ukipangwa kushuka. Kurasa 20,966 zenye wastani zilichunguzwa.' },
      { question: 'Naweza kuona matokeo ya shule yangu wapi?', answer: 'Kwenye /results: chagua SFNA 2026 kisha Mkoa → Wilaya → Shule, au tumia kivinjari cha Standard 4.' },
    ],
    primaryKeyword: 'shule 10 bora sfna 2026 darasa la nne',
    secondaryKeywords: 'matokeo ya darasa la nne 2026, sfna 2026 results, top schools sfna 2026, nyabusalu primary school',
    category: 'Matokeo ya NECTA (Kiswahili)',
  };
}

function ftnaArticle() {
  const rows = FTNA_ROWS.map(([rank, name, code, total, avg]) =>
    `<tr><td>${rank}</td><td><strong>${name}</strong></td><td>${code}</td><td>${total}</td><td>100%</td><td>${avg}</td></tr>`).join('');
  const body = `<p>Katika matokeo ya Kidato cha Pili 2026 (FTNA), vituo vichache sana vilifanikiwa kupata asilimia 100 ya Division I — yaani kila waliofanya mtihani walipata Division I. Ukurasa huu unaonyesha vituo 10 bora kati ya hivyo, kwa wastani wa alama (AGGT) mdogo zaidi (ndogo ni bora zaidi).</p>
<h2>Top 10 schools — FTNA 2026 (100% Division I, ranked by average points)</h2>
<table><thead><tr><th>Rank</th><th>School / Centre</th><th>Centre</th><th>Candidates</th><th>Division I</th><th>Avg points</th></tr></thead><tbody>${rows}</tbody></table>
<p>Kemebos Secondary School leads the perfect-score group with an average of 7.04 points, followed by Louis Montfort (7.21) and John Merlini (7.35). The largest perfect cohort is Centennial Christian Seminary with 213 candidates, all in Division I.</p>
<h2>How this ranking was calculated</h2>
<ul>
<li>Source: official FTNA 2026 centre result pages mirrored on ZevPdf; division summaries checked for 6,637 centres.</li>
<li>Only 26 centres achieved 100% Division I. They are ranked by average AGGT points (lower is better), computed from the published candidate rows of each centre page.</li>
<li>Region and council are not printed on the FTNA centre pages, so they are not listed here rather than guessed; use the region/district browser for school profiles.</li>
</ul>
<h2>How to check your centre result</h2>
<p>Open the <a href="/results">NECTA exam results hub</a>, choose FTNA 2026, then open your centre page to see the division summary and candidate subjects. For a searchable summary by region and district, use the <a href="/results/form-2">Form 2 results browser</a>.</p>
<p>To prepare for the next stage, see <a href="/past-papers">past papers</a>, <a href="/notes">study notes</a> and <a href="/jobs">daily jobs</a> on ZevPdf.</p>
<h2>How to read the FTNA division summary</h2>
<p>Each centre page opens with a division performance summary: rows for girls (F), boys (M) and total (T), with counts in Division I, II, III, IV and zero (fail). A 100% Division I centre means every candidate who sat the exam achieved Division I. Average AGGT points then separate those perfect centres: a lower average means stronger subject grades overall, because Division I covers a range of point totals.</p>
<h2>What these results mean for the next stage</h2>
<p>Form Two results help schools and parents identify strength areas before the Certificate of Secondary Education Examination (CSEE) in Form Four. Keep the centre page for future reference, then use ZevPdf past papers and study notes to prepare early. For applications and school searches after results, explore the <a href="/schools">schools directory</a> and the <a href="/cv">CV and job application suite</a>.</p>`;
  return {
    slug: 'top-10-schools-ftna-2026-form-two',
    title: 'Top 10 Schools in FTNA 2026 — 100% Division I Centres',
    metaTitle: 'Top 10 Schools FTNA 2026 (Form Two) — 100% Division I',
    metaDescription: 'The best FTNA 2026 centres with 100% Division I, ranked by average AGGT points: Kemebos leads at 7.04. See the full verified top 10 list.',
    h1: 'Top 10 Schools in FTNA 2026 — 100% Division I Centres',
    excerpt: '26 centres achieved 100% Division I in FTNA 2026; here are the top 10 ranked by average AGGT points from the official centre pages.',
    body: sanitizeHtml(body),
    faq: [
      { question: 'Which school is first in FTNA 2026 by average points?', answer: 'Kemebos Secondary School (S5555) has the lowest average AGGT among centres with 100% Division I: 7.04 points across 71 candidates.' },
      { question: 'How many centres got 100% Division I in FTNA 2026?', answer: '26 centres, out of 6,637 centre division summaries checked on the official FTNA 2026 pages.' },
      { question: 'Where can I see my centre result?', answer: 'On /results choose FTNA 2026 and open your centre page, or use the Form 2 browser by region and district.' },
    ],
    primaryKeyword: 'top 10 schools ftna 2026 form two',
    secondaryKeywords: 'ftna 2026 results, matokeo ya kidato cha pili 2026, division one schools 2026, kemebos secondary school',
    category: 'NECTA Results Guides',
  };
}

async function main() {
  for (const a of [sfnaArticle(), ftnaArticle()]) {
    await prisma.seoArticle.upsert({
      where: { slug: a.slug },
      create: { ...a, faq: JSON.stringify(a.faq), wordCount: wordCount(a.body), status: 'PUBLISHED' },
      update: { ...a, faq: JSON.stringify(a.faq), wordCount: wordCount(a.body), status: 'PUBLISHED' },
    });
    console.log('published', a.slug, wordCount(a.body), 'words');
  }
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });

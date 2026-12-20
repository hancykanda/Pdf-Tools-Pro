/**
 * Import NECTA result SUMMARIES (no student records) using the centre number
 * in each school's school.co.tz profile URL (e.g. s3881 -> S3881).
 *
 * For every available exam/year we store only:
 *   - school name, centre, region, division counts (I–IV, 0)
 *   - GPA / grade label and total passed candidates
 *   - the original NECTA URL, so visitors can open the full results themselves
 *
 * Sources:
 *   CSEE (Form 4): https://onlinesys.necta.go.tz/results/{year}/csee/results/{centre}.htm
 *   FTNA (Form 2): https://onlinesys.necta.go.tz/results/{year}/ftna/results/{centre}.htm
 *
 * Primary PSLE/SFNA need a centre number not present in school.co.tz links,
 * so they are not imported automatically.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/import-necta-results.ts --limit=10          # dry run
 *   npx tsx scripts/import-necta-results.ts --apply --limit=10
 *   npx tsx scripts/import-necta-results.ts --apply             # all
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const LIMIT = Number(process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);
// `--new` limits the run to the 121 profiles added on 20 Dec 2026.
const NEW_ONLY = process.argv.includes('--new');
const EXPANSION_AT = new Date('2026-12-20T09:00:00Z');
const YEARS = [2022, 2023, 2024, 2025, 2026];
const TYPES = ['csee', 'ftna'] as const;

async function get(url: string): Promise<string> {
  try {
    const { stdout } = await exec('curl', ['-sL', '--max-time', '25', url], { maxBuffer: 8 * 1024 * 1024 });
    return stdout;
  } catch { return ''; }
}

function clean(s: string): string {
  return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

type ExamSummary = {
  title: string;
  year: number;
  type: string;
  centre: string;
  schoolName: string;
  region: string | null;
  gpa: string | null;
  gpaLabel: string | null;
  totalPassed: number | null;
  divisions: { I: number; II: number; III: number; IV: number; zero: number } | null;
  sourceUrl: string;
};

function parseSummary(html: string, year: number, type: string, centre: string, url: string): ExamSummary | null {
  if (!html || !/EXAMINATION RESULTS/i.test(html)) return null;
  const text = clean(html);
  const header = text.match(new RegExp(`${centre}\\s+([A-Z0-9 ,.'&\\-]+?)(?:DIVISION PERFORMANCE|$)`, 'i'));
  const schoolName = header ? header[1].trim().slice(0, 160) : '';
  const gpaM = text.match(/EXAMINATION CENTRE GPA\s+([0-9.]+)\s+GRADE\s+([A-Za-z ()]+?)\s+(?:EXAMINATION CENTRE|$)/i);
  const passedM = text.match(/TOTAL PASSED CANDIDATES\s+(\d+)/i);
  const regionM = text.match(/EXAMINATION CENTRE REGION\s+([A-Z ]+?)(?:TOTAL PASSED|$)/i);
  // Division summary rows: F (female) and M (male) — add them for the total.
  const female = text.match(/F\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/i);
  const male = text.match(/M\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/i);
  const sum = (i: number) => (female ? +female[i] : 0) + (male ? +male[i] : 0);
  const divisions = female && male
    ? { I: sum(1), II: sum(2), III: sum(3), IV: sum(4), zero: sum(5) }
    : null;
  return {
    title: `${type.toUpperCase()} ${year} EXAMINATION RESULTS`,
    year, type, centre, schoolName,
    region: regionM ? regionM[1].trim() : null,
    gpa: gpaM ? gpaM[1] : null,
    gpaLabel: gpaM ? gpaM[2].trim() : null,
    totalPassed: passedM ? Number(passedM[1]) : null,
    divisions,
    sourceUrl: url,
  };
}

function centreFromSource(sourceUrl: string): string | null {
  const m = sourceUrl.match(/school\.co\.tz\/([sS]\d+)\//);
  return m ? m[1].toUpperCase() : null;
}

async function main() {
  let schools = await prisma.school.findMany({
    where: {
      published: true,
      sourceUrl: { not: null },
      ...(NEW_ONLY ? { createdAt: { gte: EXPANSION_AT }, nectaResults: null } : {}),
    },
    select: { id: true, name: true, sourceUrl: true },
    orderBy: { name: 'asc' },
  });
  if (LIMIT) schools = schools.slice(0, LIMIT);
  console.log(`Checking NECTA summaries for ${schools.length} schools (${APPLY ? 'APPLY' : 'dry run'})`);

  let found = 0, saved = 0;
  for (const s of schools) {
    const centre = centreFromSource(s.sourceUrl!);
    if (!centre) continue;
    const summaries: Record<string, ExamSummary> = {};
    const jobs = TYPES.flatMap((type) => YEARS.map((year) => ({ type, year })));
    // Fetch in small concurrent batches so 371 schools finish in minutes.
    for (let i = 0; i < jobs.length; i += 5) {
      const batch = jobs.slice(i, i + 5);
      const results = await Promise.all(batch.map(async ({ type, year }) => {
        const url = `https://onlinesys.necta.go.tz/results/${year}/${type}/results/${centre.toLowerCase()}.htm`;
        const html = await get(url);
        return parseSummary(html, year, type, centre, url);
      }));
      for (const summary of results) {
        if (summary && summary.schoolName) {
          summaries[`${summary.type}-${summary.year}`] = summary;
          found++;
        }
      }
    }
    if (Object.keys(summaries).length === 0) continue;
    console.log(`  ${s.name} (${centre}): ${Object.keys(summaries).join(', ')}`);
    if (!APPLY) continue;
    await prisma.school.update({ where: { id: s.id }, data: { nectaResults: JSON.stringify(summaries) } });
    saved++;
  }
  console.log(APPLY ? `Saved summaries for ${saved} schools (${found} exam records)` : `Dry run — ${found} exam records found`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });

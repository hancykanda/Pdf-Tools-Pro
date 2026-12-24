/**
 * Daily Ajira Portal (Tanzania) job ingestion.
 *
 * Public GraphQL endpoint: https://portal.ajira.go.tz/candidates/graphql
 * (the same endpoint the portal's own vacancies page uses). We store only
 * facts returned by the API: title, employer, salary scale, duties,
 * qualifications, opening/closing dates and number of posts. No invented
 * fields. Link goes back to the portal's vacancies page (the detail route uses
 * an encrypted token we do not fabricate).
 *
 * Usage: npx tsx scripts/jobs/ingest-ajira.ts [--apply]
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const ENDPOINT = 'https://portal.ajira.go.tz/candidates/graphql';
const PORTAL = 'https://portal.ajira.go.tz/vacancies';

const LIST_QUERY = `query GetVacancies {
  getVacancies {
    id
    scheme { id codeNo emp { id name } }
    openDate closeDate noOfPost shortlistConfirmed
    vacancyStatus { isClosed daysClosedAgo statusText daysRemaining }
  }
}`;

const DETAIL_QUERY = `query GetVacancy($vacancyId: Int!) {
  getVacancy(vacancyId: $vacancyId) {
    id
    scheme { id codeNo dutiesResponsibilities qualifications salaryScale { id name } emp { id name } }
    openDate closeDate noOfPost shortlistConfirmed
  }
}`;

type Vacancy = {
  id: number;
  openDate: string; closeDate: string; noOfPost: number;
  scheme: { codeNo?: string; dutiesResponsibilities?: string | null; qualifications?: string | null; salaryScale?: { name?: string } | null; emp?: { name?: string } | null };
};

async function gql(query: string, variables?: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`Ajira GraphQL ${res.status}`);
  const json = await res.json() as { data?: Record<string, unknown>; errors?: unknown };
  if (json.errors) throw new Error(`Ajira GraphQL errors: ${JSON.stringify(json.errors).slice(0, 200)}`);
  return json.data || {};
}

const strip = (html?: string | null) => (html || '')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|li|div|h[1-6]|tr)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;|&#039;/g, "'")
  .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

async function main() {
  const data = await gql(LIST_QUERY);
  const list = (data.getVacancies as Vacancy[]) || [];
  console.log(`[ajira] ${list.length} open vacancies`);
  const details: Vacancy[] = [];
  for (let i = 0; i < list.length; i += 3) {
    const batch = list.slice(i, i + 3);
    const got = await Promise.all(batch.map(async (v) => {
      try {
        const d = await gql(DETAIL_QUERY, { vacancyId: v.id });
        return (d.getVacancy as Vacancy) || v;
      } catch { return v; }
    }));
    details.push(...got);
    await new Promise((r) => setTimeout(r, 150));
  }

  const keys: string[] = [];
  let saved = 0;
  for (const v of details) {
    const title = (v.scheme?.codeNo || '').trim();
    const company = (v.scheme?.emp?.name || '').trim();
    if (!title || !company) continue;
    const key = `ajira:${v.id}`;
    keys.push(key);
    const duties = strip(v.scheme?.dutiesResponsibilities);
    const quals = strip(v.scheme?.qualifications);
    const salary = v.scheme?.salaryScale?.name?.trim() || null;
    const description = [
      `Opened: ${String(v.openDate).slice(0, 10)} · Closing: ${String(v.closeDate).slice(0, 10)} · Posts: ${v.noOfPost}`,
      duties ? `Duties and responsibilities:\n${duties}` : '',
      quals ? `Qualifications:\n${quals}` : '',
      `Apply through the Ajira Portal (public service vacancies).`,
    ].filter(Boolean).join('\n\n').slice(0, 12000);
    const slug = `${slugify(title)}-${slugify(company)}-ajira-${v.id}`.slice(0, 140);
    const data = {
      slug, sourceKey: key, title, company, location: 'Tanzania', country: 'Tanzania',
      category: null, employmentType: null, salary, description,
      applyUrl: PORTAL, sourceUrl: PORTAL, source: 'Ajira Portal',
      postedAt: new Date(v.openDate),
      validThrough: v.closeDate && !Number.isNaN(Date.parse(v.closeDate)) ? new Date(v.closeDate) : null,
    };
    console.log(`  ${title} | ${company} | ${salary || '-'} | closes ${String(v.closeDate).slice(0, 10)}`);
    if (APPLY) {
      await prisma.job.upsert({ where: { sourceKey: key }, create: data, update: data });
      saved++;
    }
  }
  if (APPLY) {
    const removed = await prisma.job.deleteMany({ where: { source: 'Ajira Portal', sourceKey: { notIn: keys } } });
    console.log(`[ajira] saved ${saved}, removed ${removed.count} closed jobs`);
  } else {
    console.log(`[ajira] dry run — ${saved} ready`);
  }
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });

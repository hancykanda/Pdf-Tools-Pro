/**
 * Verify that school images are hosted by us (R2/dev domain) and that a
 * sample of the new URLs actually load. Run after migrate-school-images.ts.
 *
 * npx tsx scripts/verify-school-images.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const schools = await prisma.school.findMany({
    where: { published: true },
    select: { slug: true, logoUrl: true, coverUrl: true, gallery: true, facilities: true },
  });
  const external: { slug: string; url: string }[] = [];
  const ours: string[] = [];
  const collect = (slug: string, url: string | null | undefined) => {
    if (!url) return;
    if (/r2\.dev|zevpdf\.com/i.test(url)) ours.push(url);
    else external.push({ slug, url });
  };
  for (const s of schools) {
    collect(s.slug, s.logoUrl); collect(s.slug, s.coverUrl);
    try { for (const u of JSON.parse(s.gallery || '[]') as string[]) collect(s.slug, u); } catch {}
    try {
      const f = JSON.parse(s.facilities || '{}') as Record<string, string[]>;
      for (const k of ['classrooms', 'dormitories', 'sports']) for (const u of f[k] || []) collect(s.slug, u);
    } catch {}
  }
  console.log(`schools ${schools.length} | hosted by us ${ours.length} | still external ${external.length}`);
  if (external.length) console.log('first external:', external.slice(0, 10));

  const sample = ours.slice(0, 8);
  let ok = 0;
  for (const url of sample) {
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(15_000) });
      if (res.ok) ok++;
      else console.log('BAD', res.status, url);
    } catch (e) { console.log('FAIL', url, e instanceof Error ? e.message : e); }
  }
  console.log(`sample load check: ${ok}/${sample.length} OK`);
  await prisma.$disconnect();
  if (external.length || ok < sample.length) process.exitCode = 1;
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });

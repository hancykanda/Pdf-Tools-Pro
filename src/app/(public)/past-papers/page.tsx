import type { Metadata } from 'next';
import { PastPapersBrowser } from '@/components/public/PastPapersBrowser';
import { pageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { fetchPastPapersInitialData } from '@/lib/publicInitialData';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Past Papers by Class, Subject and Year',
  description: 'Browse and download NECTA past papers and marking schemes by class, subject and year.',
  path: '/past-papers',
});

export default async function PastPapersPage() {
  const initialData = await fetchPastPapersInitialData();
  // Server-rendered crawlable index of real classes/subjects with <a href> links.
  const groups = await prisma.pastPaper.groupBy({
    by: ['level', 'subject'],
    _count: { _all: true },
    orderBy: [{ level: 'asc' }, { subject: 'asc' }],
  }).catch(() => []);

  const levels = new Map<string, { subject: string; count: number }[]>();
  for (const g of groups) {
    const list = levels.get(g.level) || [];
    list.push({ subject: g.subject, count: g._count._all });
    levels.set(g.level, list);
  }

  return (
    <>
      <PastPapersBrowser initialData={initialData} />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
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
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <h2 className="font-display font-extrabold text-2xl text-[#450425] mb-4">Browse by class and subject</h2>
          <p className="text-gray-600 mb-6">Direct links to NECTA past papers for every class and subject, including marking schemes where available.</p>
          <div className="grid gap-6 sm:grid-cols-2">
            {[...levels.entries()].map(([level, subjects]) => (
              <div key={level}>
                <h3 className="font-semibold text-brand-dark mb-2">
                  <Link href={`/past-papers/${slugify(level)}`} className="hover:text-[#450425]">{level}</Link>
                </h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  {subjects.slice(0, 20).map((s) => (
                    <li key={s.subject}>
                      <a href={`/past-papers/${slugify(level)}/${slugify(s.subject)}`} className="hover:text-[#450425] hover:underline">
                        {s.subject} ({s.count})
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
      <PastPapersBrowser initialData={initialData} />
    </>
  );
}

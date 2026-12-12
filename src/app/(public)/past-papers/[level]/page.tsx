import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { fromSlug, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ level: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { level: levelSlug } = await params;
  const levels = await prisma.pastPaper.findMany({ select: { level: true }, distinct: ['level'] }).catch(() => []);
  const level = fromSlug(levelSlug, levels.map((l) => l.level));
  if (!level) return pageMetadata({ title: 'Past papers not found', description: 'This class could not be found.', path: '/past-papers' });
  const count = await prisma.pastPaper.count({ where: { level } }).catch(() => 0);
  return pageMetadata({
    title: `${level} NECTA Past Papers by Subject`,
    description: `Browse ${count} ${level} NECTA past papers and marking schemes by subject and year on ZevPdf.`,
    path: `/past-papers/${levelSlug}`,
  });
}

export default async function PastPaperLevelPage({ params }: Params) {
  const { level: levelSlug } = await params;
  const levels = await prisma.pastPaper.findMany({ select: { level: true }, distinct: ['level'] }).catch(() => []);
  const level = fromSlug(levelSlug, levels.map((l) => l.level));
  if (!level) notFound();

  const subjects = await prisma.pastPaper.groupBy({
    by: ['subject'], where: { level }, _count: { _all: true }, orderBy: { subject: 'asc' },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <nav className="text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
        <Link href="/past-papers" className="hover:text-green-800">Past Papers</Link>
        <span className="mx-2">/</span><span>{level}</span>
      </nav>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-green-800 mb-3">
        {level} NECTA Past Papers
      </h1>
      <p className="text-gray-600 mb-8 leading-relaxed">
        Browse {subjects.length} subjects with past papers and marking schemes for {level}. Select a subject to see papers by year.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {subjects.map((s) => (
          <li key={s.subject}>
            <a href={`/past-papers/${slugify(level)}/${slugify(s.subject)}`} className="block bg-white border border-gray-200 rounded-lg p-4 hover:border-green-700 transition-colors">
              <span className="font-semibold text-brand-dark">{s.subject}</span>
              <span className="block text-sm text-gray-500 mt-1">{s._count._all} papers</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

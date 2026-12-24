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
  const years = await prisma.pastPaper.findMany({ where: { level }, select: { year: true }, distinct: ['year'], orderBy: { year: 'desc' } }).catch(() => []);
  const ys = years.map((y) => y.year);
  const yearLabel = ys.length ? (ys.length === 1 ? String(ys[0]) : `${ys[ys.length - 1]}–${ys[0]}`) : '';
  const nowYear = new Date().getFullYear();
  const recentYear = ys.includes(nowYear) ? nowYear : ys[0];
  return pageMetadata({
    title: `${level} Past Papers${recentYear ? ` ${recentYear}` : ''} — Free PDF & Marking Schemes`,
    description: `Download ${count} ${level} past papers with marking schemes${yearLabel ? ` (${yearLabel})` : ''}. Free NECTA PDFs by subject and year on ZevPdf.`,
    path: `/past-papers/${levelSlug}`,
  });
}

export default async function PastPaperLevelPage({ params }: Params) {
  const { level: levelSlug } = await params;
  const levels = await prisma.pastPaper.findMany({ select: { level: true }, distinct: ['level'] }).catch(() => []);
  const level = fromSlug(levelSlug, levels.map((l) => l.level));
  if (!level) notFound();

  const [subjects, yearRows] = await Promise.all([
    prisma.pastPaper.groupBy({ by: ['subject'], where: { level }, _count: { _all: true }, orderBy: { subject: 'asc' } }),
    prisma.pastPaper.findMany({ where: { level }, select: { year: true }, distinct: ['year'], orderBy: { year: 'desc' } }),
  ]);
  const yl = yearRows.map((y) => y.year);
  const yearLabel = yl.length ? (yl.length === 1 ? String(yl[0]) : `${yl[yl.length - 1]}–${yl[0]}`) : '';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <nav className="text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
        <Link href="/past-papers" className="inline-flex min-h-[44px] items-center hover:text-[#450425]">Past Papers</Link>
        <span className="mx-2">/</span><span>{level}</span>
      </nav>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#450425] mb-3 break-words">
        {level} Past Papers
      </h1>
      <p className="text-gray-600 mb-8 leading-relaxed">
        Free {level} past papers with marking schemes{yearLabel ? ` from ${yearLabel}` : ''}, grouped by subject.
        Pick a subject to download papers by year — no sign-up needed.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {subjects.map((s) => (
          <li key={s.subject}>
            <a href={`/past-papers/${slugify(level)}/${slugify(s.subject)}`} className="block bg-white border border-gray-200 rounded-lg p-4 hover:border-[#c8a45c] transition-colors">
              <span className="font-semibold text-brand-dark break-words">{s.subject}</span>
              <span className="block text-sm text-gray-500 mt-1">{s._count._all} papers</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { fromSlug, paperSlug, slugify } from '@/lib/slug';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 15;

type Params = { params: Promise<{ level: string; subject: string }>; searchParams: Promise<{ page?: string }> };

async function resolve(params: Params['params']) {
  const { level: ls, subject: ss } = await params;
  const levels = await prisma.pastPaper.findMany({ select: { level: true }, distinct: ['level'] }).catch(() => []);
  const level = fromSlug(ls, levels.map((l) => l.level));
  if (!level) return null;
  const subjects = await prisma.pastPaper.findMany({ where: { level }, select: { subject: true }, distinct: ['subject'] }).catch(() => []);
  const subject = fromSlug(ss, subjects.map((s) => s.subject));
  if (!subject) return null;
  return { level, subject, ls, ss };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return pageMetadata({ title: 'Past papers not found', description: 'This paper list could not be found.', path: '/past-papers' });
  const [count, years] = await Promise.all([
    prisma.pastPaper.count({ where: { level: r.level, subject: r.subject } }).catch(() => 0),
    prisma.pastPaper.findMany({ where: { level: r.level, subject: r.subject }, select: { year: true }, distinct: ['year'], orderBy: { year: 'desc' } }).catch(() => []),
  ]);
  const ys = years.map((y) => y.year);
  const yearLabel = ys.length ? (ys.length === 1 ? String(ys[0]) : `${ys[ys.length - 1]}–${ys[0]}`) : '';
  const mathsAlias = /mathematics/i.test(r.subject) ? ' (Maths)' : '';
  return pageMetadata({
    title: `${r.subject} ${r.level} Exam Papers PDF — Free Download`,
    description: `Download ${count} ${r.subject}${mathsAlias} ${r.level} exam papers PDF${yearLabel ? ` (${yearLabel})` : ''}. Free to read and download on ZevPdf.`,
    path: `/past-papers/${r.ls}/${r.ss}`,
  });
}

export default async function PastPaperSubjectPage({ params, searchParams }: Params) {
  const r = await resolve(params);
  if (!r) notFound();
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const [total, papers] = await Promise.all([
    prisma.pastPaper.count({ where: { level: r.level, subject: r.subject } }),
    prisma.pastPaper.findMany({
      where: { level: r.level, subject: r.subject },
      select: { id: true, level: true, subject: true, year: true, title: true, paperFileName: true, paperSize: true, markingSchemeUrl: true },
      orderBy: [{ year: 'desc' }, { title: 'asc' }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  if (page > 1 && papers.length === 0) notFound();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <nav className="text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
        <Link href="/past-papers" className="inline-flex min-h-[44px] items-center hover:text-[#450425]">Past Papers</Link>
        <span className="mx-2">/</span>
        <Link href={`/past-papers/${r.ls}`} className="inline-flex min-h-[44px] items-center hover:text-[#450425]">{r.level}</Link>
        <span className="mx-2">/</span><span>{r.subject}</span>
      </nav>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#450425] mb-3 break-words">
        {r.subject} Past Papers — {r.level}
      </h1>
      <p className="text-gray-600 mb-8 leading-relaxed">
        {total} NECTA past papers for {r.subject} ({r.level}). Each entry shows the year, file type, size and whether a marking scheme is available.
      </p>
      <ul className="space-y-3">
        {papers.map((p) => (
          <li key={p.id} className="bg-white border border-gray-200 rounded-lg p-4">
            <a href={`/past-papers/${r.ls}/${r.ss}/${paperSlug(p.year, p.title)}`} className="block min-h-[44px] font-semibold text-[#450425] hover:underline break-words">
              {p.year} — {p.title}
            </a>
            <p className="text-sm text-gray-500 mt-1">
              {p.paperFileName?.split('.').pop()?.toUpperCase() || 'PDF'} · {Math.round((p.paperSize || 0) / 1024)} KB
              {p.markingSchemeUrl ? ' · Marking scheme available' : ' · No marking scheme'}
            </p>
          </li>
        ))}
      </ul>
      {totalPages > 1 && (
        <nav className="flex gap-4 mt-8" aria-label="Pagination">
          {page > 1 && <a href={`/past-papers/${r.ls}/${r.ss}?page=${page - 1}`} className="inline-flex min-h-[44px] items-center text-[#450425] font-semibold">Previous page</a>}
          <span className="inline-flex min-h-[44px] items-center text-gray-500">Page {page} of {totalPages}</span>
          {page < totalPages && <a href={`/past-papers/${r.ls}/${r.ss}?page=${page + 1}`} className="inline-flex min-h-[44px] items-center text-[#450425] font-semibold">Next page</a>}
        </nav>
      )}
    </div>
  );
}

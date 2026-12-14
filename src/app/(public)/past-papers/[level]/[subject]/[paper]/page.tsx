import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { fromSlug, paperSlug, slugify } from '@/lib/slug';
import { fetchPaperStaticParams } from '@/lib/publicStaticParams';


export async function generateStaticParams() {
  return fetchPaperStaticParams(1000);
}

type Params = { params: Promise<{ level: string; subject: string; paper: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return pageMetadata({ title: 'Past paper not found', description: 'This past paper could not be found.', path: '/past-papers' });
  const p = r.paper;
  const facts = `${p.year} ${p.subject} ${p.level} NECTA past paper. ${p.markingSchemeUrl ? 'Marking scheme available.' : 'No marking scheme available.'}`;
  return pageMetadata({
    title: `${p.year} ${p.subject} ${p.level} Past Paper`,
    description: facts,
    path: `/past-papers/${r.ls}/${r.ss}/${r.ps}`,
  });
}

async function resolve(params: Params['params']) {
  const { level: ls, subject: ss, paper: ps } = await params;
  const levels = await prisma.pastPaper.findMany({ select: { level: true }, distinct: ['level'] }).catch(() => []);
  const level = fromSlug(ls, levels.map((l) => l.level));
  if (!level) return null;
  const subjects = await prisma.pastPaper.findMany({ where: { level }, select: { subject: true }, distinct: ['subject'] }).catch(() => []);
  const subject = fromSlug(ss, subjects.map((s) => s.subject));
  if (!subject) return null;
  const candidates = await prisma.pastPaper.findMany({
    where: { level, subject },
    select: { id: true, level: true, subject: true, year: true, title: true, paperFileName: true, paperSize: true, paperUrl: true, markingSchemeUrl: true, markingSchemeFileName: true, markingSchemeSize: true },
  }).catch(() => []);
  const paper = candidates.find((p) => paperSlug(p.year, p.title) === ps);
  if (!paper) return null;
  return { ls, ss, ps, level, subject, paper };
}

export default async function PastPaperPage({ params }: Params) {
  const r = await resolve(params);
  if (!r) notFound();
  const p = r.paper;

  // Related papers: same subject, closest years, to improve crawl depth.
  const related = await prisma.pastPaper.findMany({
    where: { level: r.level, subject: r.subject, id: { not: p.id } },
    select: { id: true, level: true, subject: true, year: true, title: true, paperUrl: true, paperFileName: true, paperSize: true },
    orderBy: [{ year: 'desc' }, { title: 'asc' }],
    take: 3,
  }).catch(() => []);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <nav className="text-sm text-gray-500 mb-6" aria-label="Breadcrumb">
        <Link href="/past-papers" className="hover:text-[#450425]">Past Papers</Link>
        <span className="mx-2">/</span>
        <Link href={`/past-papers/${r.ls}`} className="hover:text-[#450425]">{r.level}</Link>
        <span className="mx-2">/</span>
        <Link href={`/past-papers/${r.ls}/${r.ss}`} className="hover:text-[#450425]">{p.subject}</Link>
        <span className="mx-2">/</span><span>{p.year}</span>
      </nav>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#450425] mb-4">
        {p.year} {p.subject} — {p.title}
      </h1>
      <p className="text-gray-600 mb-6 leading-relaxed">
        {p.year} NECTA past paper for {p.subject}, {p.level}. File type: {p.paperFileName?.split('.').pop()?.toUpperCase() || 'PDF'}. Size: {Math.round((p.paperSize || 0) / 1024)} KB. {p.markingSchemeUrl ? 'A marking scheme is available for this paper.' : 'No marking scheme is available for this paper.'}
      </p>
      <div className="flex flex-wrap gap-3">
        <a href={`/api/public/past-papers/download?id=${p.id}&file=paper`} className="px-5 py-2.5 bg-[#5c0632] text-white font-semibold rounded hover:bg-[#450425]">
          Download paper
        </a>
        {p.markingSchemeUrl && (
          <a href={`/api/public/past-papers/download?id=${p.id}&file=scheme`} className="px-5 py-2.5 border border-[#c8a45c] text-[#450425] font-semibold rounded hover:bg-[#fbf2f5]">
            Download marking scheme
          </a>
        )}
      </div>
      <p className="text-xs text-gray-500 mt-4">Downloads are subject to the daily guest or account limit.</p>
      {related.length > 0 && (
        <div className="mt-10">
          <h2 className="font-display text-xl font-bold text-[#450425] mb-4">Related papers</h2>
          <ul className="space-y-2">
            {related.map((q) => (
              <li key={q.id}>
                <a href={`/past-papers/${r.ls}/${r.ss}/${paperSlug(q.year, q.title)}`} className="text-[#450425] hover:underline">
                  {q.year} — {q.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

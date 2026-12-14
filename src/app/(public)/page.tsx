import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { slugify, paperSlug } from '@/lib/slug';
import { HomeHub, type HubItem } from '@/components/home/HomeHub';

// The homepage renders live data and must always reference the current build's
// hashed assets — never cache the HTML for long (prevents stale-CSS breakage).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'ZevPDF - Free PDF Tools, Past Papers, Notes and Books',
    description:
      'Free PDF tools, NECTA past papers, study notes, TIE books and literature analyses — plus a Tanzania schools directory. Fast, safe and works on any device.',
    path: '/',
  }),
  title: { absolute: 'ZevPDF - Free PDF Tools, Past Papers, Notes and Books' },
};

const POPULAR_TOOLS = [
  { name: 'Merge PDF', href: '/tools/merge', desc: 'Combine several PDFs into one file.' },
  { name: 'Compress PDF', href: '/tools/compress', desc: 'Reduce the size of a PDF file.' },
  { name: 'Split PDF', href: '/tools/split', desc: 'Split a PDF or remove pages.' },
  { name: 'PDF to Word', href: '/tools/pdf-to-word', desc: 'Convert a PDF to editable Word.' },
  { name: 'JPG to PDF', href: '/tools/jpg-to-pdf', desc: 'Turn images into a single PDF.' },
  { name: 'PDF to JPG', href: '/tools/pdf-to-jpg', desc: 'Export PDF pages as images.' },
];

async function data(): Promise<{
  papers: HubItem[];
  notes: HubItem[];
  books: HubItem[];
  analyses: HubItem[];
  toolCards: typeof POPULAR_TOOLS;
  schoolCount: number;
  counts: { papers: number; notes: number; books: number; analyses: number; tools: number };
  schools: {
    slug: string; name: string; type: string; region: string; district: string | null;
    logoUrl: string | null; coverUrl: string | null; ratingAvg: number; ratingCount: number;
  }[];
}> {
  const [papers, notes, books, analyses, schoolCount, paperCount, noteCount, bookCount, analysisCount, schools] = await Promise.all([
    prisma.pastPaper
      .findMany({
        select: { level: true, subject: true, year: true, title: true },
        orderBy: [{ downloadCount: 'desc' }, { year: 'desc' }],
        take: 6,
      })
      .catch(() => []),
    prisma.resource
      .findMany({ where: { published: true, category: 'note' }, select: { id: true, title: true, subject: true, level: true }, orderBy: { updatedAt: 'desc' }, take: 6 })
      .catch(() => []),
    prisma.resource
      .findMany({ where: { published: true, category: 'book' }, select: { id: true, title: true, subject: true, level: true }, orderBy: { updatedAt: 'desc' }, take: 6 })
      .catch(() => []),
    prisma.resource
      .findMany({ where: { published: true, category: 'book_analysis' }, select: { id: true, title: true, subject: true, level: true }, orderBy: { updatedAt: 'desc' }, take: 6 })
      .catch(() => []),
    prisma.school.count({ where: { published: true } }).catch(() => 0),
    prisma.pastPaper.count().catch(() => 0),
    prisma.resource.count({ where: { published: true, category: 'note' } }).catch(() => 0),
    prisma.resource.count({ where: { published: true, category: 'book' } }).catch(() => 0),
    prisma.resource.count({ where: { published: true, category: 'book_analysis' } }).catch(() => 0),
    // Random sample on every request: a different mix of schools each visit.
    // Schools that have a logo/cover are preferred so the cards always look complete.
    prisma
      .$queryRaw<{
        slug: string; name: string; type: string; region: string; district: string | null;
        logoUrl: string | null; coverUrl: string | null; ratingAvg: number; ratingCount: number;
      }[]>`
        SELECT slug, name, type, region, district, logoUrl, coverUrl, ratingAvg, ratingCount
        FROM School
        WHERE published = 1
        ORDER BY (logoUrl IS NOT NULL OR coverUrl IS NOT NULL) DESC, RAND()
        LIMIT 12
      `
      .catch(() => []),
  ]);

  return {
    papers: papers.map((p) => ({
      title: `${p.year} ${p.subject}`,
      subtitle: p.level,
      href: `/past-papers/${slugify(p.level)}/${slugify(p.subject)}/${paperSlug(p.year, p.title)}`,
    })),
    notes: notes.map((r) => ({ title: r.title, subtitle: r.subject || r.level, href: `/notes/${r.id}` })),
    books: books.map((r) => ({ title: r.title, subtitle: r.subject || r.level, href: `/notes/${r.id}` })),
    analyses: analyses.map((r) => ({ title: r.title, subtitle: r.subject || r.level, href: `/notes/${r.id}` })),
    toolCards: POPULAR_TOOLS,
    schoolCount,
    counts: { papers: paperCount, notes: noteCount, books: bookCount, analyses: analysisCount, tools: POPULAR_TOOLS.length },
    schools,
  };
}

export default async function HomePage() {
  const d = await data();
  return <HomeHub {...d} />;
}
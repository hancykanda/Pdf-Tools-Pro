import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Calendar } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, articleJsonLd, breadcrumbJsonLd, faqJsonLd } from '@/components/seo/JsonLd';

export const revalidate = 300;

type Params = { params: Promise<{ slug: string }> };

/** Collapse mangled slugs (spaces, %20, repeated dashes) to the canonical form. */
function normalizeSlug(raw: string): string {
  let s = raw;
  try { s = decodeURIComponent(s); } catch { /* keep raw */ }
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function getArticle(slug: string) {
  const normalized = normalizeSlug(slug);
  const bySlug = await prisma.seoArticle
    .findFirst({ where: { slug: normalized, status: 'PUBLISHED' } })
    .catch(() => null);
  if (bySlug || normalized === slug) return bySlug;
  return prisma.seoArticle
    .findFirst({ where: { slug, status: 'PUBLISHED' } })
    .catch(() => null);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) {
    return pageMetadata({ title: 'Guide not found', description: 'This guide could not be found on ZevPdf.', path: '/learn' });
  }
  return {
    ...pageMetadata({
      title: article.metaTitle || article.title,
      description: article.metaDescription || article.excerpt,
      path: `/learn/${normalizeSlug(slug)}`,
      type: 'article',
    }),
    keywords: [article.primaryKeyword, ...article.secondaryKeywords.split(',').map((k) => k.trim())].filter(Boolean),
  };
}

export default async function LearnArticlePage({ params }: Params) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) {
    // Retired duplicate posts 301 to their canonical article (same intent cluster).
    const retired = await prisma.seoArticle
      .findFirst({ where: { slug: normalizeSlug(slug), status: 'RETIRED' }, select: { primaryKeyword: true, title: true, category: true } })
      .catch(() => null);
    if (retired) {
      const stop = new Set(['ya','wa','kwa','na','the','for','2026','2025','2024','2023','2027']);
      const toks = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !stop.has(w)));
      const mine = toks(`${retired.title} ${retired.primaryKeyword}`);
      const mineSlug = toks(slug.replace(/-/g, ' '));
      const cands = await prisma.seoArticle
        .findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, title: true, primaryKeyword: true, wordCount: true }, take: 300 })
        .catch(() => []);
      const retiredYear = (retired.title.match(/\b(20\d\d)\b/) || [])[1] || '';
      let best: { slug: string; score: number } | null = null;
      for (const c of cands) {
        const theirs = toks(`${c.title} ${c.primaryKeyword}`);
        const theirSlug = toks(c.slug.replace(/-/g, ' '));
        let inter = 0;
        for (const w of mine) if (theirs.has(w)) inter++;
        const sameYear = retiredYear && (c.title.includes(retiredYear) || c.slug.includes(retiredYear)) ? 10 : 0;
        let slugInter = 0; for (const w of mineSlug) if (theirSlug.has(w)) slugInter++;
        const REGIONS = ['arusha','dar-es-salaam','dodoma','geita','iringa','kagera','katavi','kigoma','kilimanjaro','lindi','manyara','mara','mbeya','morogoro','mtwara','mwanza','njombe','pwani','rukwa','ruvuma','shinyanga','simiyu','singida','songwe','tabora','tanga'];
        const retiredHasRegion = REGIONS.some((r) => slug.includes(r));
        const candHasRegion = REGIONS.some((r) => c.slug.includes(r));
        const regionPenalty = !retiredHasRegion && candHasRegion ? -4 : 0;
        const score = inter + slugInter * 3 + sameYear + regionPenalty + c.wordCount / 100000;
        if (!best || score > best.score) best = { slug: c.slug, score };
      }
      if (best && best.score > 1) permanentRedirect(`/learn/${best.slug}`);
    }
    notFound();
  }

  const canonicalSlug = normalizeSlug(slug);
  if (canonicalSlug !== slug) permanentRedirect(`/learn/${canonicalSlug}`);

  const faqs = ((): { question: string; answer: string }[] => {
    try {
      const parsed = JSON.parse(article.faq || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const related = await prisma.seoArticle
    .findMany({
      where: { status: 'PUBLISHED', category: article.category, NOT: { id: article.id } },
      orderBy: { publishedAt: 'desc' },
      take: 4,
      select: { slug: true, title: true, excerpt: true, category: true, wordCount: true },
    })
    .catch(() => []);

  const published = article.publishedAt.toISOString();
  const updated = article.updatedAt.toISOString();

  return (
    <article className="bg-white">
      <JsonLd
        data={[
          articleJsonLd({
            headline: article.h1,
            description: article.metaDescription || article.excerpt,
            datePublished: published,
            author: 'ZevPdf Team',
            path: `/learn/${slug}`,
          }),
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Learn', path: '/learn' },
            { name: article.title, path: `/learn/${slug}` },
          ]),
          ...(faqs.length ? [faqJsonLd(faqs)] : []),
        ]}
      />

      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/learn" className="mb-8 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#450425]">
          <ArrowLeft className="h-4 w-4" /> Back to all guides
        </Link>

        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide text-[#5c0632]">
            <BookOpen className="h-4 w-4" /> {article.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {Math.max(1, Math.round(article.wordCount / 220))} min read
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            <time dateTime={published}>
              {article.publishedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </time>
          </span>
          {updated !== published && <span>Updated {article.updatedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
        </div>

        <h1 className="mb-5 font-display text-3xl font-extrabold leading-tight text-brand-dark sm:text-4xl break-words">{article.h1}</h1>
        <p className="mb-10 text-lg leading-relaxed text-gray-500">{article.excerpt}</p>

        <div
          className="learn-prose max-w-none break-words text-gray-700 [&_img]:max-w-full [&_img]:h-auto [&_pre]:overflow-x-auto [&_pre]:max-w-full [&_iframe]:max-w-full [&_video]:max-w-full"
          dangerouslySetInnerHTML={{
            __html: article.body
              .replace(/<table/gi, '<div class="learn-table-wrap"><table')
              .replace(/<\/table>/gi, '</table></div>'),
          }}
        />

        {faqs.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-4 font-display text-2xl font-bold text-brand-dark">Frequently asked questions</h2>
            <div className="space-y-3">
              {faqs.map((f, i) => (
                <details key={i} className="group rounded-xl border border-gray-200 p-4 open:border-[#c8a45c]">
                  <summary className="flex min-h-[44px] cursor-pointer list-none items-center font-semibold text-brand-dark">
                    {f.question}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-14 border-t border-gray-100 pt-8">
            <h2 className="mb-4 font-display text-xl font-bold text-brand-dark">Related guides</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/learn/${r.slug}`}
                  className="group block min-h-[44px] rounded-xl border border-gray-200 p-5 transition-all hover:border-[#c8a45c] hover:shadow-sm"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#5c0632]">{r.category}</span>
                  <h3 className="mt-1 font-display text-base font-bold text-brand-dark group-hover:text-[#450425]">{r.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-12 rounded-xl border border-[#ecd8e1] bg-[#fbf2f5] p-6">
          <h2 className="mb-2 font-display text-lg font-bold text-brand-dark">Keep going</h2>
          <p className="mb-4 text-sm text-gray-700">
            Practise with real NECTA past papers, revise with study notes and TIE books, or use the free PDF tools to
            prepare your own revision material.
          </p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            <Link href="/past-papers" className="inline-flex min-h-[44px] items-center gap-1 text-[#450425] hover:underline">
              Past papers <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/notes" className="inline-flex min-h-[44px] items-center gap-1 text-[#450425] hover:underline">
              Study notes <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/books" className="inline-flex min-h-[44px] items-center gap-1 text-[#450425] hover:underline">
              TIE books <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/tools" className="inline-flex min-h-[44px] items-center gap-1 text-[#450425] hover:underline">
              PDF tools <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

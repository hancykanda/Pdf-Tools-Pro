import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: 'Study Guides and Exam Resources',
  description:
    'Practical guides for NECTA exam preparation, past papers, study notes, TIE books and free PDF tools — written for Tanzanian students, parents and teachers.',
  path: '/learn',
});

function readTime(words: number) {
  return `${Math.max(1, Math.round(words / 220))} min read`;
}

export default async function LearnIndexPage() {
  const articles = await prisma.seoArticle
    .findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      take: 60,
      select: {
        slug: true,
        title: true,
        excerpt: true,
        category: true,
        wordCount: true,
        publishedAt: true,
      },
    })
    .catch(() => []);

  const byCategory = new Map<string, typeof articles>();
  for (const a of articles) {
    const list = byCategory.get(a.category) ?? [];
    list.push(a);
    byCategory.set(a.category, list);
  }

  return (
    <div className="bg-white">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Learn', path: '/learn' },
        ])}
      />
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl font-extrabold text-brand-dark sm:text-4xl">Study guides &amp; resources</h1>
          <p className="mx-auto mt-3 max-w-2xl leading-relaxed text-gray-500">
            Straight answers to the questions students and parents ask most — past papers, notes, TIE books, exam
            preparation and free PDF tools.
          </p>
        </div>

        {articles.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#ecd8e1] bg-[#fdf9fb] p-10 text-center text-sm text-[#8a6b7b]">
            New guides are published every day. Check back shortly.
          </p>
        ) : (
          <div className="space-y-12">
            {[...byCategory.entries()].map(([category, list]) => (
              <section key={category}>
                <h2 className="font-display text-xl font-bold text-brand-dark">{category}</h2>
                <div className="mt-4 grid gap-6 sm:grid-cols-2">
                  {list.map((a) => (
                    <Link
                      key={a.slug}
                      href={`/learn/${a.slug}`}
                      className="group block rounded-xl border border-gray-200 p-6 transition-all hover:border-[#c8a45c] hover:shadow-md"
                    >
                      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide text-[#5c0632]">
                          <BookOpen className="h-4 w-4" /> {a.category}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {readTime(a.wordCount)}
                        </span>
                      </div>
                      <h3 className="mb-2 font-display text-lg font-bold text-brand-dark transition-colors group-hover:text-[#450425] break-words">
                        {a.title}
                      </h3>
                      <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-gray-600">{a.excerpt}</p>
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#450425]">
                        Read guide <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

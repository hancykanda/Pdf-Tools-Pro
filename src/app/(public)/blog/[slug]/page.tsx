import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock, Calendar, BookOpen } from 'lucide-react';
import { blogPosts } from '@/lib/blogPosts';
import { toolContent } from '@/lib/toolContent';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, articleJsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) return pageMetadata({ title: 'Article not found', description: 'This article could not be found on ZevPdf.', path: '/blog' });
  return pageMetadata({ title: post.title, description: post.excerpt, path: `/blog/${slug}`, type: 'article' });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = blogPosts.filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <article className="bg-white">
      <JsonLd data={[
        articleJsonLd({
          headline: post.title,
          description: post.excerpt,
          datePublished: post.date,
          author: post.author,
          path: `/blog/${slug}`,
        }),
        breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${slug}` },
        ]),
      ]} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link href="/blog" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#450425] mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to blog
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 mb-4">
          <span className="inline-flex items-center gap-1 text-[#5c0632] font-semibold uppercase tracking-wide">
            <BookOpen className="w-4 h-4" /> {post.category}
          </span>
          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {post.readTime}</span>
          <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {post.date}</span>
          <span>By {post.author}</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-dark leading-tight mb-5 break-words">
          {post.title}
        </h1>
        <p className="text-lg text-gray-500 leading-relaxed mb-10">{post.excerpt}</p>

        <div className="prose prose-base max-w-none break-words text-gray-700 space-y-6">
          {post.body.map((paragraph, i) => (
            <p key={i} className="leading-relaxed">{paragraph}</p>
          ))}
        </div>

        <div className="mt-12 rounded-xl bg-[#fbf2f5] border border-[#ecd8e1] p-6">
          <h2 className="font-display text-lg font-bold text-brand-dark mb-2">Put this into practice</h2>
          <p className="text-sm text-gray-700 mb-4">
            Everything you need is free on ZevPdf — tools, past papers, notes, and books, all in one place.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/tools" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#450425] hover:text-[#450425]">
              Explore the free tools <ArrowRight className="w-4 h-4" />
            </Link>
            {Object.keys(toolContent).slice(0, 4).map((slug) => (
              <Link key={slug} href={`/tools/${slug}`} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#450425] hover:text-[#450425]">
                {toolContent[slug].name} <ArrowRight className="w-4 h-4" />
              </Link>
            ))}
            <Link href="/past-papers" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#450425] hover:text-[#450425]">
              NECTA past papers <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/notes" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#450425] hover:text-[#450425]">
              Study notes and books <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-14 pt-8 border-t border-gray-200">
            <h2 className="font-display text-xl font-bold text-brand-dark mb-5">Keep reading</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {related.map((item) => (
                <Link key={item.slug} href={`/blog/${item.slug}`} className="group block min-h-[44px] py-2">
                  <span className="block text-xs text-[#5c0632] font-semibold uppercase tracking-wide mb-1">{item.category}</span>
                  <span className="block text-sm font-semibold text-brand-dark group-hover:text-[#450425] leading-snug">
                    {item.title}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

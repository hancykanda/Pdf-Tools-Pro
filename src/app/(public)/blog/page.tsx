import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Calendar } from 'lucide-react';
import { blogPosts } from '@/lib/blogPosts';

export const metadata: Metadata = pageMetadata({ title: 'Study Tips and PDF Guides', description: 'Practical study tips for NECTA students and simple guides to getting more from your documents.', path: '/blog' });
export default function BlogPage() {
  return (
    <div className="bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10 text-center">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-brand-dark mb-3">
            Study tips &amp; PDF guides
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto leading-relaxed">
            Practical advice to help you study smarter and get more from your documents. Short, useful reads — no filler.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {blogPosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group block border border-gray-200 rounded-xl p-6 hover:border-[#c8a45c] hover:shadow-md transition-all"
            >
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 mb-3">
                <span className="inline-flex items-center gap-1 text-[#5c0632] font-semibold uppercase tracking-wide">
                  <BookOpen className="w-4 h-4" /> {post.category}
                </span>
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {post.readTime}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-brand-dark mb-2 group-hover:text-[#450425] transition-colors break-words">
                {post.title}
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-4">{post.excerpt}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <Calendar className="w-3.5 h-3.5" /> {post.date}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#450425]">
                  Read article <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

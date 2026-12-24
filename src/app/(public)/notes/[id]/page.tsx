import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Download } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { LangSetter } from '@/components/seo/LangSetter';


// On-demand ISR: notes are generated on first visit and cached (no 1,000-page build cost).
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const r = await prisma.resource.findUnique({ where: { id }, select: { title: true, subject: true, level: true } }).catch(() => null);
  if (!r) return pageMetadata({ title: 'Resource not found', description: 'This study resource could not be found on ZevPdf.', path: '/notes' });
  const level = (r.level || '').replace(/-/g, ' ').trim();
  const levelLabel = level && level !== 'unknown' ? ` for ${level}` : '';
  const subject = r.subject?.trim();
  return pageMetadata({
    title: subject ? `${r.title} — ${subject} Notes` : `${r.title} — Study Notes`,
    description: `Free ${subject ? `${subject} ` : ''}study notes${levelLabel}: ${r.title}. Read online or download the PDF on ZevPdf.`,
    path: `/notes/${id}`,
  });
}

export default async function ReadResourcePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: { id: true, title: true, category: true, level: true, subject: true, medium: true, textContent: true, contentHtml: true, fileName: true, fileUrl: true, published: true },
  }).catch(() => null);
  if (!resource || !resource.published) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {resource.medium === 'swahili' && <LangSetter lang="sw" />}
      <Link href="/notes" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-gray-500 hover:text-brand-red transition-all group mb-8">
        <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" /> Back to Notes
      </Link>
      <article className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-10">
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-3 break-words">{resource.title}</h1>
        <p className="text-sm text-gray-500 mb-6 break-words">
          {resource.level.replace(/-/g, ' ')} · {resource.subject} · {resource.medium} medium
        </p>
        {resource.fileUrl && !resource.fileUrl.startsWith('http') && (
          <a href={`/api/public/resources/download?id=${resource.id}`} target="_blank" rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 mb-8">
            <Download className="w-4 h-4" /> Download PDF
          </a>
        )}
        {resource.contentHtml ? (
          <div
            className="prose prose-gray max-w-none break-words text-gray-800 leading-relaxed text-sm sm:text-base [&_img]:max-w-full [&_img]:h-auto [&_pre]:overflow-x-auto [&_pre]:max-w-full
              [&_h1]:font-display [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#450425] [&_h1]:mt-8 [&_h1]:mb-3
              [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#450425] [&_h2]:mt-8 [&_h2]:mb-3
              [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#450425] [&_h3]:mt-6 [&_h3]:mb-2
              [&_h4]:font-semibold [&_h4]:text-base [&_h4]:mt-5 [&_h4]:mb-2
              [&_p]:mb-4 [&_strong]:font-bold [&_b]:font-bold
              [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
              [&_li]:mb-1 [&_a]:text-brand-red [&_a]:underline
              [&_table]:w-full [&_table]:border-collapse [&_table]:mb-4 [&_th]:border [&_th]:border-gray-300 [&_th]:p-2 [&_th]:bg-slate-50 [&_td]:border [&_td]:border-gray-300 [&_td]:p-2
              [&_blockquote]:border-l-4 [&_blockquote]:border-brand-red [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4"
            dangerouslySetInnerHTML={{
              __html: resource.contentHtml
                .replace(/<table/gi, '<div class="learn-table-wrap"><table')
                .replace(/<\/table>/gi, '</table></div>'),
            }}
          />
        ) : resource.textContent ? (
          <div className="prose prose-gray max-w-none whitespace-pre-wrap break-words text-gray-700 leading-relaxed text-sm sm:text-base">
            {resource.textContent}
          </div>
        ) : (
          <div className="p-6 bg-slate-50 rounded-lg text-gray-600">
            The full text of this resource is being prepared. Please check back soon.
          </div>
        )}
      </article>
    </div>
  );
}

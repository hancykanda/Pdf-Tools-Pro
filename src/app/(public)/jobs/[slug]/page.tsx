import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { serverTr } from '@/lib/i18n-server';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const job = await prisma.job.findUnique({ where: { slug }, select: { title: true, company: true, location: true } }).catch(() => null);
  if (!job) return pageMetadata({ title: 'Job not found', description: 'This job listing is no longer available.', path: '/jobs' });
  return pageMetadata({
    title: `${job.title} — ${job.company} | ZevPdf Jobs`,
    description: `${job.title} at ${job.company} — ${job.location}. Apply on the original posting.`,
    path: `/jobs/${slug}`,
  });
}

export default async function JobDetail({ params }: Params) {
  const { slug } = await params;
  const job = await prisma.job.findUnique({ where: { slug } }).catch(() => null);
  if (!job) notFound();

  const jobPosting: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description || job.title,
    datePosted: job.postedAt.toISOString().slice(0, 10),
    hiringOrganization: { '@type': 'Organization', name: job.company },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: job.location, addressCountry: job.country },
    },
    url: `https://zevpdf.com/jobs/${slug}`,
    ...(job.employmentType ? { employmentType: job.employmentType } : {}),
  };

  return (
    <main className="min-h-screen bg-[#F8F9FA] text-[#2a0a1a]">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <JsonLd
          data={[
            jobPosting,
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Jobs', path: '/jobs' },
              { name: job.title, path: `/jobs/${slug}` },
            ]),
          ]}
        />
        <Link href="/jobs" className="text-sm font-semibold text-[#5c0632]">← All jobs</Link>
        <h1 className="mt-5 font-display text-3xl font-extrabold text-[#5c0632]">{job.title}</h1>
        <p className="mt-2 text-[#6b5663]">{job.company} · {job.location} · {job.country}</p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {job.category && <span className="rounded-full bg-white px-3 py-1 border border-[#ecd8e1]">{job.category}</span>}
          {job.employmentType && <span className="rounded-full bg-white px-3 py-1 border border-[#ecd8e1]">{job.employmentType}</span>}
          {job.salary && <span className="rounded-full bg-white px-3 py-1 border border-[#ecd8e1]">{job.salary}</span>}
        </div>
        <article className="mt-8 rounded-2xl border border-[#ecd8e1] bg-white p-6 leading-relaxed">
          <p className="whitespace-pre-wrap text-sm">{job.description}</p>
        </article>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href={job.applyUrl} className="rounded-lg bg-[#5c0632] px-5 py-3 font-semibold text-white" rel="noopener">{await serverTr('jobs.apply')}</a>
          {/* Remote OK terms require linking back with attribution (no nofollow). */}
          <a href={job.sourceUrl} className="text-sm font-semibold text-[#5c0632] underline">{await serverTr('jobs.source')}: {job.source}</a>
        </div>
        <p className="mt-6 text-xs text-[#8a6b7b]">Posted {job.postedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. ZevPdf does not store CVs or applicant data — apply through the source.</p>
      </div>
    </main>
  );
}

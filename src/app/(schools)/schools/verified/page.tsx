import type { Metadata } from 'next';
import Link from 'next/link';
import { BadgeCheck, ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import { SchoolCard } from '@/components/schools/SchoolCard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Verified schools in Tanzania',
  description:
    'School profiles checked by ZevPdf and marked verified. Each verified listing has been reviewed against the school’s own details before the badge was granted.',
  path: '/schools/verified',
});

export default async function VerifiedSchoolsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const current = Math.max(1, Number(page) || 1);
  const perPage = 24;

  const [schools, total] = await Promise.all([
    prisma.school.findMany({
      where: { published: true, verified: true },
      orderBy: [{ ratingCount: 'desc' }, { ratingAvg: 'desc' }, { name: 'asc' }],
      skip: (current - 1) * perPage,
      take: perPage,
      select: {
        slug: true, name: true, type: true, region: true, district: true,
        logoUrl: true, coverUrl: true, ratingAvg: true, ratingCount: true, verified: true,
      },
    }),
    prisma.school.count({ where: { published: true, verified: true } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="sc-section">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'Verified schools', path: '/schools/verified' },
        ])}
      />
      <div className="sc-inner">
        <p className="sc-label">Checked profiles</p>
        <h1 className="sc-title">Verified schools</h1>
        <p className="sc-sub">
          A verified badge means we checked the profile against the school’s own details. Verified listings are never bought —
          sponsorship is always labelled separately.
        </p>

        {schools.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
            <BadgeCheck className="mx-auto h-8 w-8 text-[#c8a45c]" />
            <p className="mt-3 text-sm text-[#8a6b7b]">
              Verified badges are being granted school by school. <Link href="/schools/for-schools" className="font-semibold text-[#5c0632] underline">Claim your school</Link> to start the check.
            </p>
          </div>
        ) : (
          <>
            <p className="mt-6 text-sm text-[#8a6b7b]">{total} verified {total === 1 ? 'school' : 'schools'}.</p>
            <div className="sc-schools-grid mt-4">
              {schools.map((s) => <SchoolCard key={s.slug} school={s} />)}
            </div>
          </>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-between text-sm" aria-label="Pagination">
            {current > 1 ? (
              <Link href={`/schools/verified?page=${current - 1}`} className="rounded-lg border border-[#ecd8e1] px-4 py-2 font-semibold text-[#5c0632]">Previous</Link>
            ) : <span />}
            <span className="text-[#8a6b7b]">Page {current} of {totalPages}</span>
            {current < totalPages ? (
              <Link href={`/schools/verified?page=${current + 1}`} className="inline-flex items-center gap-1 rounded-lg border border-[#ecd8e1] px-4 py-2 font-semibold text-[#5c0632]">
                Next <ArrowRight className="h-4 w-4" />
              </Link>
            ) : <span />}
          </nav>
        )}
      </div>
    </div>
  );
}
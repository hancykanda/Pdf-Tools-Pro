import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { getCurrentShortlist, getShortlistByToken } from '@/lib/shortlist';
import { UnifiedApplicationForm } from '@/components/schools/UnifiedApplicationForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Apply to schools',
    description: 'Apply to several Tanzanian schools from one profile on ZevPdf Schools.',
    path: '/schools/apply',
  }),
  robots: { index: false, follow: false },
};

export default async function ApplyPage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>;
}) {
  const { list: listParam } = await searchParams;
  const current = await getCurrentShortlist();
  const shared = listParam ? await getShortlistByToken(listParam) : null;
  const schools = current?.items ?? shared?.items ?? [];

  return (
    <div className="sc-section">
      <div className="sc-inner" style={{ maxWidth: 860 }}>
        <p className="sc-label">One profile, many schools</p>
        <h1 className="sc-title" style={{ marginBottom: 6 }}>Apply to your shortlist</h1>
        <p className="sc-sub">
          Fill this in once and send it to every school you selected. Each school receives your application separately and
          replies directly.
        </p>

        {schools.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
            <p className="text-sm text-[#8a6b7b]">You have no saved schools yet.</p>
            <Link href="/schools/search" className="mt-5 inline-block rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
              Find schools to apply to
            </Link>
          </div>
        ) : (
          <UnifiedApplicationForm schools={schools.map((s) => ({ slug: s.slug, name: s.name, region: s.region, type: s.type }))} />
        )}
      </div>
    </div>
  );
}
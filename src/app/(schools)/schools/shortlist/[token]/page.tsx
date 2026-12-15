import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bookmark, ArrowRight } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getShortlistByToken } from '@/lib/shortlist';
import { ShortlistGrid } from '@/components/schools/ShortlistGrid';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const list = await getShortlistByToken(token);
  if (!list) return pageMetadata({ title: 'Shortlist not found', description: 'This shared shortlist could not be found.', path: '/schools' });
  return {
    ...pageMetadata({
      title: `Shared shortlist — ${list.items.length} schools`,
      description: list.items.map((s) => s.name).slice(0, 6).join(', '),
      path: `/schools/shortlist/${token}`,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function SharedShortlistPage({ params }: Params) {
  const { token } = await params;
  const list = await getShortlistByToken(token);
  if (!list) notFound();

  return (
    <div className="sc-section">
      <div className="sc-inner" style={{ maxWidth: 1100 }}>
        <p className="sc-label">Shared shortlist</p>
        <h1 className="sc-title" style={{ marginBottom: 6 }}>
          {list.items.length} {list.items.length === 1 ? 'school' : 'schools'} to consider
        </h1>
        <p className="sc-sub">
          Shared on {list.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. View any profile for fees, results and contact details.
        </p>

        <div className="mt-8">
          {list.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-[#c8a45c]" />
              <p className="mt-3 text-sm text-[#8a6b7b]">This shortlist is empty.</p>
            </div>
          ) : (
            <ShortlistGrid schools={list.items} />
          )}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/schools/search" className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
            Browse all schools <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/schools" className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-5 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]">
            Start your own shortlist
          </Link>
        </div>
      </div>
    </div>
  );
}
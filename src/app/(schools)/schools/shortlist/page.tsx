import type { Metadata } from 'next';
import Link from 'next/link';
import { Bookmark, ArrowRight, Share2 } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getCurrentShortlist } from '@/lib/shortlist';
import { ShortlistGrid } from '@/components/schools/ShortlistGrid';
import { ShortlistButton } from '@/components/schools/ShortlistButton';
import { ShareShortlist } from '@/components/schools/ShareShortlist';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Your saved schools',
    description: 'The schools you saved on ZevPdf Schools, ready to compare and apply to.',
    path: '/schools/shortlist',
  }),
  robots: { index: false, follow: false },
};

export default async function ShortlistPage() {
  const list = await getCurrentShortlist();

  return (
    <div className="sc-section">
      <div className="sc-inner" style={{ maxWidth: 1100 }}>
        <p className="sc-label">Compare and apply</p>
        <h1 className="sc-title" style={{ marginBottom: 6 }}>Your shortlist</h1>
        {!list || list.items.length === 0 ? (
          <>
            <p className="sc-sub">Save schools while you browse, then compare them and apply from one place.</p>
            <div className="mx-auto mt-10 max-w-md rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-[#c8a45c]" />
              <p className="mt-3 text-sm text-[#8a6b7b]">Your shortlist is empty. Tap “Save school” on any profile to add it here.</p>
              <Link href="/schools/search" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
                Browse schools <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="sc-sub">
              {list.items.length} {list.items.length === 1 ? 'school' : 'schools'} saved. Share the list with family, or apply to all of them from one profile.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/schools/compare"
                className="inline-flex items-center gap-2 rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]"
              >
                Compare side by side <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={`/schools/apply?list=${list.token}`}
                className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-5 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]"
              >
                Apply to all
              </Link>
              <ShareShortlist token={list.token} />
            </div>

            <div className="mt-8">
              <ShortlistGrid
                schools={list.items}
                showRemove
                removeSlot={(s) => (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#8a6b7b]">Saved {list.items.length > 1 ? 'to your list' : 'to your list'}</span>
                    <ShortlistButton slug={s.slug} saved compact />
                  </div>
                )}
              />
            </div>

            <div className="mt-10 rounded-2xl border border-[#ecd8e1] bg-[#fdf9fb] p-6">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#2a0a1a]">
                <Share2 className="h-4 w-4 text-[#c8a45c]" /> Share this shortlist
              </h2>
              <p className="mt-1 text-sm text-[#5c2a45]">
                Anyone with the link can view these schools. They cannot change your list or see your account.
              </p>
              <p className="mt-3 break-all rounded-lg border border-[#ecd8e1] bg-white px-3 py-2 font-mono text-xs text-[#5c0632]">
                https://zevpdf.com/schools/shortlist/{list.token}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
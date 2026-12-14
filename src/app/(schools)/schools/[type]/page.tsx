import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchools, typeFromSlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = undefined;

type Params = { params: Promise<{ type: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) return pageMetadata({ title: 'Schools not found', description: 'This school category could not be found.', path: '/schools' });
  return pageMetadata({
    title: `${type} Schools in Tanzania`,
    description: `Browse ${type} schools in Tanzania by region and location on the ZevPdf Schools directory.`,
    path: `/schools/${slug}`,
  });
}

export default async function SchoolTypePage({ params, searchParams }: Params) {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) notFound();
  const { page: p } = await searchParams;
  const { items, total, page, totalPages } = await getSchools({ type, page: p ? Number(p) : 1 });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }, { name: type, path: `/schools/${slug}` }])} />
      <div className="sc-inner py-10">
        <nav className="text-sm text-slate-500 mb-4"><Link href="/schools" className="hover:text-[#0f6b46]">Schools</Link> / {type}</nav>
        <h1 className="sc-title mb-2">{type} Schools in Tanzania</h1>
        <p className="text-slate-600 mb-8">{total} schools listed in this category.</p>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No {type} schools have been listed yet.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((s) => (
              <Link key={s.id} href={`/schools/school/${s.slug}`} className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0f6b46] hover:shadow-md transition-all">
                {s.logoUrl && (
                  <img src={s.logoUrl} alt={`${s.name} logo`} className="h-14 w-14 shrink-0 rounded-lg border border-slate-100 bg-white object-contain p-1" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6b46]">{s.type}</p>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 group-hover:text-[#0f6b46]">{s.name}</h2>
                  <p className="mt-2 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
                  {s.ratingCount > 0 && (
                    <p className="mt-1 text-sm font-semibold text-amber-600">★ {s.ratingAvg.toFixed(1)} <span className="font-normal text-slate-400">({s.ratingCount})</span></p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center gap-4" aria-label="Pagination">
            {page > 1 && <Link href={`/schools/${slug}?page=${page - 1}`} className="font-semibold text-[#0f6b46]">Previous</Link>}
            <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
            {page < totalPages && <Link href={`/schools/${slug}?page=${page + 1}`} className="font-semibold text-[#0f6b46]">Next</Link>}
          </nav>
        )}
      </div>
    </>
  );
}

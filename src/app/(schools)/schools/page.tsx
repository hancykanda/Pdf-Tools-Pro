import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, GraduationCap, Search, ArrowRight, School } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getFeaturedSchools, getCountsByType, getRegions, SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = pageMetadata({
  title: 'Find Schools in Tanzania by Level and Region',
  description: 'Explore nurseries, primary, secondary, vocational schools, colleges and universities across Tanzania — all in one place.',
  path: '/schools',
});

const typeIcons: Record<string, React.ReactNode> = {
  'Nursery & Primary': <span className="text-2xl">🧒</span>,
  Secondary: <span className="text-2xl">🎓</span>,
  Vocational: <span className="text-2xl">🛠️</span>,
  University: <span className="text-2xl">🏛️</span>,
  International: <span className="text-2xl">🌍</span>,
  Boarding: <span className="text-2xl">🏠</span>,
  Religious: <span className="text-2xl">✦</span>,
};

export const dynamic = 'force-dynamic';

export default async function SchoolsHomePage() {
  const [featured, counts, regions] = await Promise.all([
    getFeaturedSchools(6),
    getCountsByType(),
    getRegions(),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }])} />

      {/* Hero */}
      <section className="bg-[#0b3d2e] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-300 mb-3">ZevPdf Schools</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-tight mb-4">
              Find the <span className="text-emerald-300">perfect school</span> for your child
            </h1>
            <p className="text-lg text-emerald-50/80 leading-relaxed mb-8">
              Explore schools across Tanzania by level, region and curriculum, then use ZevPdf&apos;s free past papers and study notes to prepare.
            </p>
            <form action="/schools/search" method="get" className="flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input name="q" type="search" placeholder="Search school name or region..." className="w-full rounded-lg bg-white px-12 py-3.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-emerald-300" />
              </div>
              <select name="region" className="rounded-lg bg-white px-4 py-3.5 text-sm text-slate-900 outline-none" defaultValue="">
                <option value="">All regions</option>
                {regions.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button type="submit" className="rounded-lg bg-emerald-400 px-6 py-3.5 text-sm font-bold text-[#0b3d2e] hover:bg-emerald-300">Search</button>
            </form>
          </div>
        </div>
      </section>

      {/* Featured institutions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-extrabold text-slate-900">Featured institutions</h2>
          <Link href="/schools/search" className="inline-flex items-center gap-1 text-sm font-semibold text-[#0f6b46] hover:underline">View all <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {featured.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            No featured schools have been listed yet.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => (
              <Link key={s.id} href={`/schools/school/${s.slug}`} className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:shadow-lg hover:-translate-y-0.5">
                <div className="h-36 w-full overflow-hidden bg-emerald-50">
                  {s.coverUrl ? <img src={s.coverUrl} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#0f6b46]"><School className="h-10 w-10" /></div>}
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6b46]">{s.type}</p>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-900 group-hover:text-[#0f6b46]">{s.name}</h3>
                  <p className="mt-2 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
                  {s.description && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{s.description}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Browse by category */}
      <section id="categories" className="bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-6">Browse by category</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {SCHOOL_TYPES.map((type) => (
              <Link key={type} href={`/schools/${schoolTypeSlug(type)}`} className="rounded-xl border border-slate-200 p-5 text-center hover:border-[#0f6b46] hover:shadow-md transition-all">
                <div className="mb-2">{typeIcons[type] || <GraduationCap className="h-6 w-6 mx-auto text-[#0f6b46]" />}</div>
                <p className="text-sm font-semibold text-slate-800">{type}</p>
                <p className="text-xs text-slate-500 mt-1">{counts.get(type) || 0} schools</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Cross-promo */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-2xl bg-[#0f6b46] p-8 text-white sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-extrabold mb-2">Preparing for exams?</h2>
            <p className="text-emerald-50/80 max-w-xl">Use free NECTA past papers, study notes and TIE books on ZevPdf — the resource library behind this directory.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="https://zevpdf.com/past-papers" className="rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-[#0f6b46]">Past Papers</Link>
            <Link href="https://zevpdf.com/notes" className="rounded-lg border border-white/60 px-5 py-2.5 text-sm font-bold">Study Notes</Link>
          </div>
        </div>
      </section>
    </>
  );
}

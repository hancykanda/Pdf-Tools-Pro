import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Phone, Mail, Globe, GraduationCap, CalendarDays } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchoolBySlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const s = await getSchoolBySlug(slug);
  if (!s) return pageMetadata({ title: 'School not found', description: 'This school could not be found in the directory.', path: '/schools' });
  return pageMetadata({
    title: `${s.name} — ${s.type} in ${s.region}`,
    description: `${s.name} is a ${s.type} school in ${s.region}${s.district ? `, ${s.district}` : ''}. ${s.curriculum || 'See profile for curriculum details.'}`,
    path: `/schools/school/${slug}`,
  });
}

export default async function SchoolDetailPage({ params }: Params) {
  const { slug } = await params;
  const s = await getSchoolBySlug(slug);
  if (!s) notFound();

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'School',
    name: s.name,
    address: { '@type': 'PostalAddress', addressLocality: s.district || undefined, addressRegion: s.region, addressCountry: 'TZ' },
    telephone: s.phone || undefined,
    email: s.email || undefined,
    url: s.website || undefined,
    image: s.coverUrl || s.logoUrl || undefined,
    description: s.description || undefined,
  };

  return (
    <>
      <JsonLd data={[
        schema,
        breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: s.type, path: '/schools/search' },
          { name: s.name, path: `/schools/school/${slug}` },
        ]),
      ]} />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <nav className="text-sm text-slate-500 mb-6">
          <Link href="/schools" className="hover:text-[#0f6b46]">Schools</Link> / <span>{s.type}</span> / <span>{s.name}</span>
        </nav>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="h-56 w-full bg-emerald-50">
            {s.coverUrl ? <img src={s.coverUrl} alt={s.name} className="h-full w-full object-cover" /> : (
              <div className="flex h-full items-center justify-center text-[#0f6b46]"><GraduationCap className="h-16 w-16" /></div>
            )}
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0f6b46]">{s.type}</p>
            <h1 className="font-display mt-1 text-3xl font-extrabold text-slate-900">{s.name}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4 text-[#0f6b46]" /> {s.region}{s.district ? `, ${s.district}` : ''}</span>
              {s.foundedYear && <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4 text-[#0f6b46]" /> Founded {s.foundedYear}</span>}
              {s.curriculum && <span className="flex items-center gap-1"><GraduationCap className="h-4 w-4 text-[#0f6b46]" /> {s.curriculum}</span>}
            </p>

            {s.description && <p className="mt-6 leading-relaxed text-slate-700">{s.description}</p>}

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-[#0f6b46]"><Phone className="h-5 w-5 text-[#0f6b46]" /><span className="text-sm">{s.phone}</span></a>}
              {s.email && <a href={`mailto:${s.email}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-[#0f6b46]"><Mail className="h-5 w-5 text-[#0f6b46]" /><span className="text-sm break-all">{s.email}</span></a>}
              {s.website && <a href={s.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 hover:border-[#0f6b46]"><Globe className="h-5 w-5 text-[#0f6b46]" /><span className="text-sm break-all">{s.website}</span></a>}
              {s.address && <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><MapPin className="h-5 w-5 text-[#0f6b46]" /><span className="text-sm">{s.address}</span></div>}
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-xl bg-[#0f6b46] p-6 text-white">
          <h2 className="font-display text-xl font-bold">Studying for exams?</h2>
          <p className="mt-1 text-sm text-emerald-50/80">Use free NECTA past papers and study notes from ZevPdf to prepare for your school&apos;s assessments.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="https://zevpdf.com/past-papers" className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-[#0f6b46]">Past Papers</Link>
            <Link href="https://zevpdf.com/notes" className="rounded-lg border border-white/60 px-4 py-2 text-sm font-bold">Study Notes</Link>
          </div>
        </div>
      </div>
    </>
  );
}

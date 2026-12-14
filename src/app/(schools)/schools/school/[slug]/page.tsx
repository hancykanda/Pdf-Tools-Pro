import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Phone, Mail, Globe, GraduationCap, CalendarDays, ArrowLeft } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchoolBySlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import { SchoolDetailTabs } from '@/components/schools/SchoolDetailTabs';
import { StarRating } from '@/components/schools/StarRating';
import { ViewTracker } from '@/components/schools/ViewTracker';
import { TrackedContact } from '@/components/schools/TrackedContact';
import { fetchSchoolStaticParams } from '@/lib/publicStaticParams';


export async function generateStaticParams() {
  return fetchSchoolStaticParams(1000);
}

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

function parseArr(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function parseFacilities(raw: string | null | undefined) {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as {
      classrooms: string[]; dormitories: string[]; sports: string[];
      library: boolean; food: boolean; transport: boolean; otherActivities: boolean;
      necta7: string | null; necta4: string | null;
    };
  } catch {
    return null;
  }
}

export default async function SchoolDetailPage({ params }: Params) {
  const { slug } = await params;
  const s = await getSchoolBySlug(slug);
  if (!s) notFound();
  const cleanDescription = s.description
    ? s.description.replace(/[a-z_]+">\s*/gi, '').replace(/<div[^>]*>/gi, '').trim()
    : null;
  const features = parseArr(s.features);
  const subjects = parseArr(s.subjects);
  const combinations = parseArr(s.combinations);
  const gallery = parseArr(s.gallery);
  const facilities = parseFacilities(s.facilities);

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
    ...(s.ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: s.ratingAvg,
            reviewCount: s.ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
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

      <div className="sc-section" style={{ paddingTop: '2rem' }}>
        <div className="school-detail-page sc-inner">
          <Link href="/schools" className="see-all" style={{ color: 'var(--navy)', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 20 }}>
            <ArrowLeft className="h-4 w-4" /> Back to schools
          </Link>

          <div className="school-profile-card">
            {/* Cover — only when the school actually has one */}
            {s.coverUrl && (
              <div className="school-profile-cover">
                <img src={s.coverUrl} alt={s.name} />
                {s.featured && <span className="school-profile-badge">Featured</span>}
              </div>
            )}

            {/* Body */}
            <div className="school-profile-body">
              <div className="school-profile-head">
                <div className="school-profile-logo">
                  {s.logoUrl ? <img src={s.logoUrl} alt={`${s.name} logo`} /> : <GraduationCap className="h-8 w-8" />}
                </div>
                <div style={{ flex: 1 }}>
                  <p className="sc-label">{s.type}</p>
                  <h1 className="school-profile-name">{s.name}</h1>
                  <p className="school-profile-loc"><MapPin className="h-4 w-4" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
                </div>
              </div>

              <div className="school-profile-meta">
                {s.foundedYear && <span><CalendarDays className="h-4 w-4" /> Founded {s.foundedYear}</span>}
              </div>

              {/* Features are shown once, inside the Basic Info tab */}

              {/* All real details, directly under the school heading */}
              <SchoolDetailTabs
                description={cleanDescription}
                features={features}
                phones={[s.phone, s.phone2].filter(Boolean).flatMap((p) => (p || '').split('/').map((x) => x.trim()).filter(Boolean))}
                email={s.email}
                website={s.website}
                facebookUrl={s.facebookUrl}
                twitterUrl={s.twitterUrl}
                address={s.address}
                tagline={s.tagline}
                region={s.region}
                district={s.district}
                curriculum={s.curriculum}
                subjects={subjects}
                combinations={combinations}
                teachersCount={s.teachersCount}
                studentsCount={s.studentsCount}
                studentRatio={s.studentRatio}
                facilities={facilities}
                feePrimary={s.feePrimary}
                feeNursery={s.feeNursery}
                gallery={gallery}
                sourceUrl={s.sourceUrl}
                nectaResults={s.nectaResults}
              />
              {/* Rating widget — no invented scores; visitors rate on their own device */}
              <StarRating slug={slug} name={s.name} initialAverage={s.ratingAvg} initialCount={s.ratingCount} />
              <ViewTracker slug={slug} />


              {cleanDescription && (
                <div className="school-profile-section">
                  <h2 className="school-profile-h2">About this school</h2>
                  <p className="school-profile-text">{cleanDescription}</p>
                </div>
              )}

              <div className="school-profile-section">
                <h2 className="school-profile-h2">Contact &amp; location</h2>
                <div className="school-profile-contact">
                  {s.phone && <TrackedContact slug={slug} href={`tel:${s.phone}`}><Phone className="h-5 w-5" /><span>{s.phone}</span></TrackedContact>}
                  {s.email && <TrackedContact slug={slug} href={`mailto:${s.email}`}><Mail className="h-5 w-5" /><span>{s.email}</span></TrackedContact>}
                  {s.website && <TrackedContact slug={slug} href={s.website} external><Globe className="h-5 w-5" /><span>{s.website}</span></TrackedContact>}
                  <div><MapPin className="h-5 w-5" /><span>{s.region}{s.district ? `, ${s.district}` : ''}</span></div>
                </div>
              </div>

            </div>
          </div>

          {/* Study CTA */}
          <div className="sc-advert school-profile-cta">
            <p><strong>Studying for exams?</strong><br />Use free NECTA past papers and study notes from ZevPdf to prepare for your school&apos;s assessments.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="https://zevpdf.com/past-papers" className="sc-advert-btn">Past Papers</Link>
              <Link href="https://zevpdf.com/notes" className="sc-btn sc-btn-outline" style={{ borderColor: '#fff' }}>Study Notes</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

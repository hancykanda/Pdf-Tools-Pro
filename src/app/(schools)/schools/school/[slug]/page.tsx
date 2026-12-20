import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin, Phone, Mail, Globe, GraduationCap, CalendarDays, ArrowLeft, BadgeCheck, Share2, Star } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getShortlistSlugs } from '@/lib/shortlist';
import { ShortlistButton } from '@/components/schools/ShortlistButton';
import { pageMetadata } from '@/lib/seo';
import { getSchoolBySlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import { SchoolDetailTabs } from '@/components/schools/SchoolDetailTabs';
import { BadgeEmbedCard } from '@/components/owner/BadgeEmbedCard';
import { StarRating } from '@/components/schools/StarRating';
import { ViewTracker } from '@/components/schools/ViewTracker';
import { TrackedContact } from '@/components/schools/TrackedContact';
import { fetchSchoolStaticParams } from '@/lib/publicStaticParams';


export async function generateStaticParams() {
  return fetchSchoolStaticParams(1000);
}

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ apply?: string }> };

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

export default async function SchoolDetailPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const { apply } = await searchParams;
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

  const [transportRows, similar, savedSlugs] = await Promise.all([
    prisma.schoolTransportRoute
      .findMany({ where: { schoolId: s.id, active: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })
      .catch(() => []),
    prisma.school
      .findMany({
        where: { published: true, NOT: { id: s.id }, OR: [{ region: s.region }, { type: s.type }] },
        orderBy: [{ ratingCount: 'desc' }, { ratingAvg: 'desc' }],
        take: 4,
        select: { slug: true, name: true, type: true, region: true, district: true, logoUrl: true, coverUrl: true, ratingAvg: true, ratingCount: true, verified: true },
      })
      .catch(() => []),
    getShortlistSlugs().catch(() => [] as string[]),
  ]);
  const transportRoutes = transportRows.map((r) => {
    let stops: string[] = [];
    try { stops = JSON.parse(r.stops); } catch { stops = []; }
    return { id: r.id, name: r.name, stops: Array.isArray(stops) ? stops : [], fare: r.fare, pickup: r.pickup, dropoff: r.dropoff, notes: r.notes };
  });
  const isSaved = savedSlugs.includes(s.slug);
  const shareUrl = `https://zevpdf.com/schools/school/${slug}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${s.name} — ${s.type} in ${s.region}${s.district ? `, ${s.district}` : ''}. See the full profile on ZevPdf: ${shareUrl}`)}`;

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
            {/* Cover — real cover only; the logo already shows in the header below */}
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
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="sc-label">{s.type}</p>
                  <h1 className="school-profile-name">
                    {s.name}
                    {s.verified && <span className="school-badge verified"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>}
                    {s.sponsoredUntil && s.sponsoredUntil > new Date() && <span className="school-badge sponsored">Sponsored</span>}
                  </h1>
                  <p className="school-profile-loc"><MapPin className="h-4 w-4" /> {s.region}{s.district ? `, ${s.district}` : ''}{s.country !== 'Tanzania' ? `, ${s.country}` : ''}</p>
                </div>
              </div>

              <div className="school-profile-meta school-profile-actions">
                {s.foundedYear && <span><CalendarDays className="h-4 w-4" /> Founded {s.foundedYear}</span>}
                <ShortlistButton slug={s.slug} saved={isSaved} />
                <a className="sc-share-wa" href={whatsapp} target="_blank" rel="noopener noreferrer">
                  <Share2 className="h-4 w-4" /> Share on WhatsApp
                </a>
                <a className="sc-share-wa is-apply" href={`/schools/school/${slug}?apply=1#school-tabs`}>
                  Apply now
                </a>
                {!s.ownerId && (
                  <Link
                    href={`/owner/claim?q=${encodeURIComponent(s.name)}`}
                    className="sc-share-wa"
                    title="School owners can claim and manage this profile"
                  >
                    <BadgeCheck className="h-4 w-4" /> Claim this profile
                  </Link>
                )}
                {s.sourceUrl && (
                  <a className="sc-share-wa" href={s.sourceUrl} target="_blank" rel="noopener noreferrer" title="Public source of this listing">
                    Source ↗
                  </a>
                )}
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
                slug={s.slug}
                schoolName={s.name}
                initialTab={apply ? 'apply' : undefined}
                transportRoutes={transportRoutes}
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

              <BadgeEmbedCard slug={s.slug} name={s.name} verified={s.verified} />

            </div>
          </div>

          {similar.length > 0 && (
            <section className="school-profile-section" style={{ marginTop: 28 }}>
              <h2 className="school-profile-h2">Similar schools</h2>
              <div className="school-similar-grid">
                {similar.map((x) => (
                  <Link key={x.slug} href={`/schools/school/${x.slug}`} className="school-similar-card">
                    <span className="school-similar-media">
                      {x.coverUrl ? <img src={x.coverUrl} alt="" loading="lazy" /> : x.logoUrl ? <img src={x.logoUrl} alt={`${x.name} logo`} loading="lazy" className="is-logo" /> : <GraduationCap className="h-6 w-6" />}
                    </span>
                    <span className="school-similar-body">
                      <span className="school-similar-type">{x.type}</span>
                      <span className="school-similar-name">{x.name}</span>
                      <span className="school-similar-loc">{x.region}{x.district ? `, ${x.district}` : ''}</span>
                      {x.ratingCount > 0 && (
                        <span className="school-similar-rating"><Star className="h-3.5 w-3.5" /> {x.ratingAvg.toFixed(1)} <em>({x.ratingCount})</em></span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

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

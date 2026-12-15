import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, GraduationCap, Search, ArrowRight, School, Sparkles, BookOpen, Award, Briefcase } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getFeaturedSchools, getCountsByType, getRegions, getTopRatedSchools, getRecentSchools, SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = pageMetadata({
  title: 'Find Schools in Tanzania by Level and Region',
  description: 'Explore nurseries, primary, secondary, vocational schools, colleges and universities across Tanzania — all in one place.',
  path: '/schools',
});

const catIcons: Record<string, React.ReactNode> = {
  'Nursery & Primary': '🧒',
  Secondary: '🎓',
  Vocational: '🛠️',
  University: '🏛️',
  International: '🌍',
  Boarding: '🏠',
  Religious: '✦',
};

export const dynamic = 'force-dynamic';

type SchoolCardData = Awaited<ReturnType<typeof getRecentSchools>>[number];

function SchoolCard({ s }: { s: SchoolCardData }) {
  return (
    <Link href={`/schools/school/${s.slug}`} className="sc-school-card">
      <div className="sc-school-cover">
        {s.coverUrl ? (
          <img src={s.coverUrl} alt="" loading="lazy" />
        ) : s.logoUrl ? (
          <img src={s.logoUrl} alt={`${s.name} logo`} className="logo-img" loading="lazy" />
        ) : (
          <School className="h-10 w-10" style={{ color: 'var(--navy)' }} aria-hidden="true" />
        )}
      </div>
      <div className="sc-school-body">
        <p className="sc-school-type">{s.type}</p>
        <h3 className="sc-school-name">{s.name}</h3>
        <p className="sc-school-loc"><MapPin className="h-4 w-4" aria-hidden="true" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
        {s.ratingCount > 0 && (
          <p className="rating-card-badge"><span className="star">★</span> {s.ratingAvg.toFixed(1)} <span style={{ color: 'var(--muted)' }}>({s.ratingCount})</span></p>
        )}
      </div>
      <span className="sc-school-arrow" aria-hidden="true"><ArrowRight className="h-4 w-4" /></span>
    </Link>
  );
}

export default async function SchoolsHomePage() {
  const [featured, counts, regions, topRated, recent] = await Promise.all([
    getFeaturedSchools(6),
    getCountsByType(),
    getRegions(),
    getTopRatedSchools(6),
    getRecentSchools(6),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }])} />

      {/* HERO */}
      <section className="sc-hero">
        <div style={{ width: '100%', maxWidth: 900, padding: '3rem 1rem 3.5rem' }}>
          <p className="sc-label" style={{ color: 'var(--gold-light)' }}>ZevPdf Schools</p>
          <h1>Find the <em>Perfect School</em><br />for Your Child</h1>
          <p>Explore schools across Tanzania by level, region and curriculum — then use ZevPdf&apos;s free past papers and study notes to prepare.</p>
          <form action="/schools/search" method="get" className="sc-hero-search" role="search" aria-label="Search schools">
            <div className="sc-hs-fields">
              <label className="sc-hs-field sc-hs-grow">
                <span className="sc-hs-label">School or location</span>
                <span className="sc-hs-control">
                  <Search className="h-[18px] w-[18px] sc-hs-icon" aria-hidden="true" />
                  <input name="q" type="search" placeholder="School name or town" aria-label="School name or location" />
                </span>
              </label>
              <label className="sc-hs-field">
                <span className="sc-hs-label">Region</span>
                <span className="sc-hs-control">
                  <select name="region" defaultValue="" aria-label="Region">
                    <option value="">All regions</option>
                    {regions.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </span>
              </label>
              <button type="submit" className="sc-hs-submit"><Search className="h-4 w-4" /> Search</button>
            </div>
            <div className="sc-hs-quick">
              <span>Popular:</span>
              <Link href="/schools/secondary">Secondary</Link>
              <Link href="/schools/nursery-primary">Nursery &amp; Primary</Link>
              <Link href="/schools#categories">All categories</Link>
            </div>
          </form>
        </div>
      </section>
      <div className="sc-divider" />

      {/* FEATURE STRIP */}
      <div className="sc-feature-strip">
        <Link href="https://zevpdf.com/past-papers" className="sc-feature-pill"><BookOpen className="h-4 w-4" /> Past Papers &amp; Answers</Link>
        <Link href="https://zevpdf.com/notes" className="sc-feature-pill"><GraduationCap className="h-4 w-4" /> Study Notes &amp; Books</Link>
        <Link href="https://zevpdf.com/tools" className="sc-feature-pill hot"><Sparkles className="h-4 w-4" /> Free PDF Tools</Link>
        <Link href="https://zevpdf.com/blog" className="sc-feature-pill"><Award className="h-4 w-4" /> Education Insights</Link>
      </div>

      {/* FEATURED INSTITUTIONS */}
      {featured.length > 0 && (
        <section className="sc-section sc-section-light">
          <div className="sc-inner">
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <p className="sc-label">Discover</p>
                <h2 className="sc-title">Featured Institutions</h2>
                <p className="sc-sub">Explore schools listed on ZevPdf Schools.</p>
              </div>
              <Link href="/schools/search" className="see-all" style={{ color: 'var(--navy)', fontWeight: 700, fontSize: 13 }}>View all →</Link>
            </div>
            <div className="sc-schools-grid">
              {featured.map((s) => <SchoolCard key={s.id} s={s} />)}
            </div>
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <section className="sc-section" id="categories">
        <div className="sc-inner">
          <div className="sc-section-header">
            <p className="sc-label">Find your fit</p>
            <h2 className="sc-title">Browse by Category</h2>
            <p className="sc-sub">Schools grouped by level and type.</p>
          </div>
          <div className="sc-cat-grid">
            {SCHOOL_TYPES.filter((type) => (counts.get(type) || 0) > 0).map((type) => (
              <Link key={type} href={`/schools/${schoolTypeSlug(type)}`} className="sc-cat-card">
                <div className="sc-cat-icon">{catIcons[type] || <GraduationCap className="h-6 w-6" />}</div>
                <div>
                  <p className="sc-cat-name">{type}</p>
                  <p className="sc-cat-count">{counts.get(type) || 0} schools</p>
                </div>
                <ArrowRight className="sc-cat-arrow h-5 w-5" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* RECENTLY ADDED */}
      {recent.length > 0 && (
        <section className="sc-section sc-section-light">
          <div className="sc-inner">
            <div className="sc-section-top">
              <div>
                <p className="sc-label">New listings</p>
                <h2 className="sc-title">Recently added schools</h2>
                <p className="sc-sub">The latest profiles added to the directory.</p>
              </div>
              <Link href="/schools/search?sort=newest" className="sc-viewall">View all <ArrowRight className="h-4 w-4" /></Link>
            </div>
            <div className="sc-schools-grid">
              {recent.map((s) => <SchoolCard key={s.id} s={s} />)}
            </div>
          </div>
        </section>
      )}

      {topRated.length > 0 && (
        <section className="sc-section">
          <div className="sc-inner">
            <div className="sc-section-header">
              <p className="sc-label">Parent rated</p>
              <h2 className="sc-title">Top-rated schools</h2>
              <p className="sc-sub">Ranked by real ratings from parents and students.</p>
            </div>
            <div className="sc-rank-list">
              {topRated.map((s, i) => (
                <Link key={s.id} href={`/schools/school/${s.slug}`} className="sc-rank-row">
                  <span className="sc-rank-num">{i + 1}</span>
                  <span className="sc-rank-logo">
                    {s.logoUrl ? (
                      <img src={s.logoUrl} alt={`${s.name} logo`} loading="lazy" />
                    ) : (
                      <School className="h-6 w-6" style={{ color: 'var(--navy)' }} aria-hidden="true" />
                    )}
                  </span>
                  <span className="sc-rank-main">
                    <span className="sc-rank-name">{s.name}</span>
                    <span className="sc-rank-meta">{s.type} · {s.region}{s.district ? `, ${s.district}` : ''}</span>
                  </span>
                  <span className="sc-rank-score">
                    <span className="star" aria-hidden="true">★</span>
                    <strong>{s.ratingAvg.toFixed(1)}</strong>
                    <em>({s.ratingCount})</em>
                  </span>
                  <span className="sc-rank-cta">View school <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ADVERT / OPPORTUNITIES */}
      <section className="sc-section sc-section-light" style={{ paddingTop: 0 }}>
        <div className="sc-inner">
          <div className="sc-advert">
            <p><strong>Opportunities.</strong><br />Scholarships, bursaries and school jobs — plus free study resources for every level.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="https://zevpdf.com/notes" className="sc-advert-btn">Find resources</Link>
              <Link href="https://zevpdf.com/contact" className="sc-btn sc-btn-outline" style={{ borderColor: '#fff' }}>Advertise</Link>
            </div>
          </div>
        </div>
      </section>

      {/* STORIES / INSIGHTS */}
      <section className="sc-testi">
        <div className="sc-inner">
          <div className="sc-section-header">
            <p className="sc-label">For families</p>
            <h2 className="sc-title">Educational insights</h2>
            <p className="sc-sub">Guides and study advice from the ZevPdf blog.</p>
          </div>
          <div className="sc-testi-grid">
            {[
              { icon: <BookOpen className="h-5 w-5" />, title: 'How to study for NECTA exams', href: 'https://zevpdf.com/blog/how-to-study-for-necta-exams' },
              { icon: <Award className="h-5 w-5" />, title: 'Why past papers are the best study tool', href: 'https://zevpdf.com/blog/why-past-papers-are-the-best-study-tool' },
              { icon: <Briefcase className="h-5 w-5" />, title: 'Choosing a TIE book or study guide', href: 'https://zevpdf.com/blog/choosing-a-tie-book-study-guide' },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="sc-testi-card" style={{ display: 'block', textDecoration: 'none' }}>
                <div style={{ color: 'var(--navy)', marginBottom: 12 }}>{item.icon}</div>
                <p className="sc-quote" style={{ fontStyle: 'normal', color: 'var(--dark)', fontWeight: 600 }}>{item.title}</p>
                <span style={{ color: 'var(--navy)', fontWeight: 700, fontSize: 13 }}>Read article →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="sc-cta">
        <div className="sc-inner">
          <h2>Is your school listed?</h2>
          <p>Reach parents and students across Tanzania. Get in touch to add your school to the directory.</p>
          <div className="sc-cta-buttons">
            <Link href="/schools/for-schools" className="sc-btn-white">List Your School</Link>
            <Link href="/schools/search" className="sc-btn-ghost">Browse Schools</Link>
          </div>
        </div>
      </section>
    </>
  );
}

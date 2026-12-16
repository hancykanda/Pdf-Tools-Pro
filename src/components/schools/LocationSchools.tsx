import Link from 'next/link';
import { ArrowRight, BadgeCheck, MapPin, Star } from 'lucide-react';
import type { LocationChip, LocationSchool, RegionWithCount } from '@/lib/geo';
import { regionToSlug } from '@/lib/geo';

function initials(name: string) {
  return name
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

/**
 * Server-rendered grid of school cards for the programmatic location pages.
 * Only real database values are shown: cover → logo → monogram media, type
 * badge, verified badge, location, published fee, real rating, profile link.
 */
export function LocationSchools({
  heading,
  region,
  typeLabel,
  schools,
  total,
  bestReasonKey,
  lang = 'en',
}: {
  heading: string;
  region: string;
  typeLabel?: string;
  schools: LocationSchool[];
  total: number;
  bestReasonKey?: string;
  lang?: 'en' | 'sw';
}) {
  const t = lang === 'sw'
    ? { verified: 'Imethibitishwa', new: 'Mpya', schools: 'shule', view: 'Ona wasifu', feesFrom: 'Ada kuanzia' }
    : { verified: 'Verified', new: 'New', schools: 'schools', view: 'View profile', feesFrom: 'Fees from' };
  return (
    <section className="loc-results" aria-label={heading}>
      <div className="loc-results-head">
        <h2 className="loc-results-title">{heading}</h2>
        <p className="loc-results-count">
          {total} {total === 1 && lang === 'en' ? 'school' : t.schools}
          {typeLabel ? ` · ${typeLabel}` : ''} · {region}
        </p>
      </div>

      <div className="loc-grid">
        {schools.map((s) => {
          const hasCover = !!s.coverUrl;
          const hasLogo = !hasCover && !!s.logoUrl;
          const reason = bestReasonKey
            ? (s as unknown as Record<string, unknown>)[bestReasonKey]
            : undefined;

          return (
            <Link key={s.slug} href={`/schools/school/${s.slug}`} className="loc-card">
              <div className={`loc-media${hasLogo ? ' loc-media-logo' : ''}`}>
                {hasCover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.coverUrl!} alt={`${s.name} campus`} loading="lazy" />
                ) : hasLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.logoUrl!} alt={`${s.name} logo`} loading="lazy" />
                ) : (
                  <span className="loc-monogram" aria-hidden="true">{initials(s.name)}</span>
                )}

                <span className="loc-type-badge">{s.type}</span>

                {s.verified && (
                  <span className="loc-verified" title="Verified by ZevPdf">
                    <BadgeCheck className="loc-ic" aria-hidden="true" />
                    {t.verified}
                  </span>
                )}

                {s.ratingCount > 0 ? (
                  <span className="loc-rating" title={`${s.ratingAvg.toFixed(1)} from ${s.ratingCount} ratings`}>
                    <Star className="loc-ic" aria-hidden="true" />
                    {s.ratingAvg.toFixed(1)}
                    <em>({s.ratingCount})</em>
                  </span>
                ) : (
                  <span className="loc-rating loc-rating-empty">{t.new}</span>
                )}
              </div>

              <div className="loc-body">
                <h3 className="loc-name">{s.name}</h3>
                <p className="loc-loc">
                  <MapPin className="loc-ic" aria-hidden="true" />
                  <span>{s.region}{s.district ? `, ${s.district}` : ''}</span>
                </p>

                {typeof reason === 'string' && reason.length > 0 && (
                  <p className="loc-reason">{reason}</p>
                )}

                {s.feePrimary && (
                  <p className="loc-fee">{t.feesFrom} <strong>{s.feePrimary}</strong></p>
                )}

                <span className="loc-foot">
                  <span className="loc-cta">{t.view}</span>
                  <span className="loc-arrow" aria-hidden="true">
                    <ArrowRight className="loc-ic" />
                  </span>
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Filter chip row linking to sibling location pages in the same region. */
export function LocationChips({ chips, current }: { chips: LocationChip[]; current?: string }) {
  if (chips.length === 0) return null;
  return (
    <nav className="loc-chips" aria-label="Related school pages">
      {chips.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className={`loc-chip${current === c.href ? ' is-active' : ''}`}
          aria-current={current === c.href ? 'page' : undefined}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

/** Previous / "Page X of Y" / Next control for a paginated location page. */
export function LocationPagination({
  basePath,
  page,
  totalPages,
  lang = 'en',
}: {
  basePath: string;
  page: number;
  totalPages: number;
  lang?: 'en' | 'sw';
}) {
  if (totalPages <= 1) return null;
  const t = lang === 'sw'
    ? { prev: 'Nyuma', next: 'Mbele', status: `Ukurasa ${page} kati ya ${totalPages}` }
    : { prev: 'Previous', next: 'Next', status: `Page ${page} of ${totalPages}` };
  return (
    <nav className="loc-pager" aria-label="Pagination">
      {page > 1 ? (
        <Link href={`${basePath}?page=${page - 1}`} className="loc-page-btn">{t.prev}</Link>
      ) : (
        <span className="loc-page-btn is-disabled">{t.prev}</span>
      )}
      <span className="loc-page-status" aria-current="page">{t.status}</span>
      {page < totalPages ? (
        <Link href={`${basePath}?page=${page + 1}`} className="loc-page-btn">{t.next}</Link>
      ) : (
        <span className="loc-page-btn is-disabled">{t.next}</span>
      )}
    </nav>
  );
}

/** Nearby regions (with real counts) and global category links. */
export function LocationLinks({
  nearby,
  categories,
  lang = 'en',
  regionBase = '/schools/region',
}: {
  nearby: RegionWithCount[];
  categories: { label: string; href: string }[];
  lang?: 'en' | 'sw';
  regionBase?: string;
}) {
  const t = lang === 'sw'
    ? { nearby: 'Shule katika mikoa ya karibu', browse: 'Vinjari kwa aina' }
    : { nearby: 'Schools in nearby regions', browse: 'Browse by category' };
  return (
    <section className="loc-links">
      {nearby.length > 0 && (
        <div className="loc-link-block">
          <h2>{t.nearby}</h2>
          <ul className="loc-link-list">
            {nearby.map((r) => (
              <li key={r.region}>
                <Link href={`${regionBase}/${r.slug}`} className="loc-link">
                  {r.region} <em>{r.count}</em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="loc-link-block">
        <h2>{t.browse}</h2>
        <ul className="loc-link-list">
          {categories.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="loc-link">{c.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** District links inside one region (real counts only), for internal linking. */
export function LocationDistricts({
  region,
  districts,
  lang = 'en',
  regionBase = '/schools/region',
}: {
  region: string;
  districts: { district: string; slug: string; count: number }[];
  lang?: 'en' | 'sw';
  regionBase?: string;
}) {
  if (districts.length < 2) return null;
  const regionSlug = regionToSlug(region);
  const heading = lang === 'sw' ? `Wilaya za ${region}` : `Districts in ${region}`;
  return (
    <section className="loc-links">
      <div className="loc-link-block">
        <h2>{heading}</h2>
        <ul className="loc-link-list">
          {districts.map((d) => (
            <li key={d.slug}>
              <Link href={`${regionBase}/${regionSlug}/${d.slug}`} className="loc-link">
                {d.district} <em>{d.count}</em>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Honest empty state: no faked content, just useful onward links. */
export function LocationEmpty({ title, body }: { title: string; body: string }) {
  return (
    <div className="loc-empty">
      <h2>{title}</h2>
      <p>{body}</p>
      <Link href="/schools" className="loc-page-btn">Browse all schools</Link>
    </div>
  );
}

/** Methodology note shown on every "best" page. */
export function BestNote() {
  return (
    <p className="loc-note">
      <BadgeCheck className="loc-ic" aria-hidden="true" />
      <span>
        <strong>Ranked only from parent ratings and NECTA results</strong> published by NECTA;
        no paid placement.
      </span>
    </p>
  );
}

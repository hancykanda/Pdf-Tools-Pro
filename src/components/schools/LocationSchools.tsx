import Link from 'next/link';
import { ArrowRight, BadgeCheck, MapPin, Star } from 'lucide-react';
import type { LocationChip, LocationSchool, RegionWithCount } from '@/lib/geo';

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
}: {
  heading: string;
  region: string;
  typeLabel?: string;
  schools: LocationSchool[];
  total: number;
  bestReasonKey?: string;
}) {
  return (
    <section className="loc-results" aria-label={heading}>
      <div className="loc-results-head">
        <h2 className="loc-results-title">{heading}</h2>
        <p className="loc-results-count">
          {total} {total === 1 ? 'school' : 'schools'}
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
                    Verified
                  </span>
                )}

                {s.ratingCount > 0 ? (
                  <span className="loc-rating" title={`${s.ratingAvg.toFixed(1)} from ${s.ratingCount} ratings`}>
                    <Star className="loc-ic" aria-hidden="true" />
                    {s.ratingAvg.toFixed(1)}
                    <em>({s.ratingCount})</em>
                  </span>
                ) : (
                  <span className="loc-rating loc-rating-empty">New</span>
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
                  <p className="loc-fee">Fees from <strong>{s.feePrimary}</strong></p>
                )}

                <span className="loc-foot">
                  <span className="loc-cta">View profile</span>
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
export function LocationPagination({ basePath, page, totalPages }: { basePath: string; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="loc-pager" aria-label="Pagination">
      {page > 1 ? (
        <Link href={`${basePath}?page=${page - 1}`} className="loc-page-btn">Previous</Link>
      ) : (
        <span className="loc-page-btn is-disabled">Previous</span>
      )}
      <span className="loc-page-status" aria-current="page">Page {page} of {totalPages}</span>
      {page < totalPages ? (
        <Link href={`${basePath}?page=${page + 1}`} className="loc-page-btn">Next</Link>
      ) : (
        <span className="loc-page-btn is-disabled">Next</span>
      )}
    </nav>
  );
}

/** Nearby regions (with real counts) and global category links. */
export function LocationLinks({
  nearby,
  categories,
}: {
  nearby: RegionWithCount[];
  categories: { label: string; href: string }[];
}) {
  return (
    <section className="loc-links">
      {nearby.length > 0 && (
        <div className="loc-link-block">
          <h2>Schools in nearby regions</h2>
          <ul className="loc-link-list">
            {nearby.map((r) => (
              <li key={r.region}>
                <Link href={`/schools/region/${r.slug}`} className="loc-link">
                  {r.region} <em>{r.count}</em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="loc-link-block">
        <h2>Browse by category</h2>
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

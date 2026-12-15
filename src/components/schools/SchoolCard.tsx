import Link from 'next/link';
import { ArrowRight, MapPin, School, Star } from 'lucide-react';

export type SchoolCardSchool = {
  slug: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
};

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
 * Directory card used on the schools home page (grid + carousel).
 * Photo-forward with a logo panel fallback and a monogram if there is no image.
 */
export function SchoolCard({ school: s }: { school: SchoolCardSchool }) {
  const hasCover = !!s.coverUrl;
  const hasLogo = !hasCover && !!s.logoUrl;

  return (
    <Link href={`/schools/school/${s.slug}`} className="sc-card group">
      <div className={`sc-card-media${hasLogo ? ' is-logo' : ''}`}>
        {hasCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.coverUrl!} alt={`${s.name} campus`} loading="lazy" />
        ) : hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.logoUrl!} alt={`${s.name} logo`} loading="lazy" />
        ) : (
          <span className="sc-card-monogram" aria-hidden="true">
            {initials(s.name) || <School className="h-9 w-9" />}
          </span>
        )}

        <span className="sc-card-type">{s.type}</span>

        {s.ratingCount > 0 ? (
          <span className="sc-card-rating" title={`${s.ratingAvg.toFixed(1)} from ${s.ratingCount} ratings`}>
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            {s.ratingAvg.toFixed(1)}
            <em>({s.ratingCount})</em>
          </span>
        ) : (
          <span className="sc-card-rating is-empty">New</span>
        )}
      </div>

      <div className="sc-card-body">
        <h3 className="sc-card-name">{s.name}</h3>
        <p className="sc-card-loc">
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{s.region}{s.district ? `, ${s.district}` : ''}</span>
        </p>
        <span className="sc-card-foot">
          <span className="sc-card-cta">View profile</span>
          <span className="sc-card-arrow" aria-hidden="true">
            <ArrowRight className="h-4 w-4" />
          </span>
        </span>
      </div>
    </Link>
  );
}

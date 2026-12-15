import Link from 'next/link';
import { MapPin, Star, School as SchoolIcon, ArrowRight, BadgeCheck } from 'lucide-react';
import type { ShortlistSchool } from '@/lib/shortlist';

export function ShortlistGrid({
  schools,
  showRemove = false,
  removeSlot,
}: {
  schools: ShortlistSchool[];
  showRemove?: boolean;
  removeSlot?: (s: ShortlistSchool) => React.ReactNode;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {schools.map((s) => (
        <article key={s.slug} className="flex flex-col overflow-hidden rounded-2xl border border-[#ecd8e1] bg-white transition hover:border-[#c8a45c] hover:shadow-md">
          <Link href={`/schools/school/${s.slug}`} className="flex flex-1 flex-col">
            <div className="relative flex h-32 items-center justify-center overflow-hidden bg-gradient-to-br from-[#fdf9fb] to-[#f3e6ec]">
              {s.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
              ) : s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logoUrl} alt={`${s.name} logo`} className="h-20 w-20 object-contain" loading="lazy" />
              ) : (
                <SchoolIcon className="h-9 w-9 text-[#c8a45c]" aria-hidden="true" />
              )}
              {s.verified && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-[#1f7a4d] shadow-sm">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#a0134b]">{s.type}</span>
              <h3 className="mt-1 line-clamp-2 font-display text-base font-bold leading-snug text-[#2a0a1a]">{s.name}</h3>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-[#8a6b7b]">
                <MapPin className="h-3.5 w-3.5 shrink-0" /> {s.region}{s.district ? `, ${s.district}` : ''}
              </p>
              <div className="mt-auto flex items-center justify-between border-t border-[#f6ecef] pt-3">
                {s.ratingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#2a0a1a]">
                    <Star className="h-4 w-4 fill-[#c8a45c] text-[#c8a45c]" /> {s.ratingAvg.toFixed(1)}
                    <span className="text-xs font-normal text-[#8a6b7b]">({s.ratingCount})</span>
                  </span>
                ) : (
                  <span className="text-xs text-[#8a6b7b]">{s.feePrimary || 'Fee not listed'}</span>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5c0632]">View <ArrowRight className="h-3.5 w-3.5" /></span>
              </div>
            </div>
          </Link>
          {showRemove && removeSlot && (
            <div className="border-t border-[#f6ecef] px-4 py-2.5">{removeSlot(s)}</div>
          )}
        </article>
      ))}
    </div>
  );
}
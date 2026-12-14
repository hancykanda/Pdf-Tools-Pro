'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { MapPin, Star, ChevronLeft, ChevronRight, School } from 'lucide-react';

export type CarouselSchool = {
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

export function SchoolsCarousel({ schools }: { schools: CarouselSchool[] }) {
  const ref = useRef<HTMLDivElement>(null);

  function scrollByDir(dir: number) {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: 'smooth' });
  }

  if (schools.length === 0) return null;

  return (
    <div className="relative">
      {/* Arrows */}
      <div className="pointer-events-none absolute -top-14 right-0 hidden gap-2 sm:flex">
        <button
          type="button"
          onClick={() => scrollByDir(-1)}
          aria-label="Previous schools"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#ecd8e1] bg-white text-[#5c0632] shadow-sm transition-colors hover:border-[#c8a45c] hover:bg-[#fbf2f5]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollByDir(1)}
          aria-label="Next schools"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#ecd8e1] bg-white text-[#5c0632] shadow-sm transition-colors hover:border-[#c8a45c] hover:bg-[#fbf2f5]"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div
        ref={ref}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {schools.map((s) => (
          <Link
            key={s.slug}
            href={`/schools/school/${s.slug}`}
            className="group w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#ecd8e1] bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-[#c8a45c] hover:shadow-xl sm:w-[280px]"
          >
            {/* Media */}
            <div className="relative flex h-40 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#fbf2f5] to-[#f3e6ec]">
              {s.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.coverUrl} alt={`${s.name} cover`} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
              ) : s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logoUrl} alt={`${s.name} logo`} loading="lazy" className="h-24 w-24 object-contain" />
              ) : (
                <School className="h-14 w-14 text-[#c8a45c]" />
              )}
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#a0134b] shadow-sm backdrop-blur">
                {s.type}
              </span>
            </div>

            {/* Body */}
            <div className="p-4">
              <h3 className="line-clamp-2 font-display text-base font-bold leading-snug text-[#2a0a1a] group-hover:text-[#5c0632]">{s.name}</h3>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-[#7a5a6a]">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.region}{s.district ? `, ${s.district}` : ''}</span>
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-[#f3e6ec] pt-3">
                {s.ratingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#2a0a1a]">
                    <Star className="h-4 w-4 fill-[#c8a45c] text-[#c8a45c]" />
                    {s.ratingAvg.toFixed(1)}
                    <span className="font-normal text-[#8a6b7b]">({s.ratingCount})</span>
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#8a6b7b]">No ratings yet</span>
                )}
                <span className="text-sm font-semibold text-[#5c0632] group-hover:underline">View</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
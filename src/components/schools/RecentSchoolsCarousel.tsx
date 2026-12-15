'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SchoolCard, type SchoolCardSchool } from './SchoolCard';

const AUTOPLAY_MS = 5000;

export function RecentSchoolsCarousel({ schools, label = 'Recently added schools' }: { schools: SchoolCardSchool[]; label?: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [maxIndex, setMaxIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap || '20') || 20;
    const step = first.getBoundingClientRect().width + gap;
    const visible = Math.max(1, Math.round((el.clientWidth + gap) / step));
    setMaxIndex(Math.max(0, schools.length - visible));
  }, [schools.length]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const goTo = useCallback((i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    if (!first) return;
    const gap = parseFloat(getComputedStyle(el).columnGap || '20') || 20;
    const step = first.getBoundingClientRect().width + gap;
    const clamped = Math.max(0, Math.min(i, maxIndex));
    el.scrollTo({ left: clamped * step, behavior: 'smooth' });
    setIndex(clamped);
  }, [maxIndex]);

  // Auto-advance, pausing on hover/focus, when the tab is hidden, or for reduced motion.
  useEffect(() => {
    if (paused || schools.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((current) => {
        const next = current >= maxIndex ? 0 : current + 1;
        const el = trackRef.current;
        const first = el?.firstElementChild as HTMLElement | null;
        if (el && first) {
          const gap = parseFloat(getComputedStyle(el).columnGap || '20') || 20;
          el.scrollTo({ left: next * (first.getBoundingClientRect().width + gap), behavior: 'smooth' });
        }
        return next;
      });
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [paused, maxIndex, schools.length]);

  // Keep the dots in sync with manual scrolling / swiping.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let t: number | undefined;
    const onScroll = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const first = el.firstElementChild as HTMLElement | null;
        if (!first) return;
        const gap = parseFloat(getComputedStyle(el).columnGap || '20') || 20;
        const step = first.getBoundingClientRect().width + gap;
        setIndex(Math.round(el.scrollLeft / step));
      }, 120);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.clearTimeout(t);
    };
  }, []);

  if (schools.length === 0) return null;

  return (
    <div
      className="sc-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div className="sc-carousel-head">
        <div className="sc-carousel-dots" role="tablist" aria-label="Slide">
          {Array.from({ length: Math.max(1, maxIndex + 1) }).map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-label={`Show schools ${i + 1} of ${maxIndex + 1}`}
              aria-selected={i === index}
              onClick={() => goTo(i)}
              className={`sc-dot${i === index ? ' is-active' : ''}`}
            />
          ))}
        </div>
        <div className="sc-carousel-nav">
          <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous schools">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => goTo(index + 1)} disabled={index >= maxIndex} aria-label="Next schools">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="sc-carousel-track" ref={trackRef}>
        {schools.map((s) => (
          <div className="sc-carousel-item" key={s.slug}>
            <SchoolCard school={s} />
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type TrendingPost = { title: string; href: string };

/**
 * Floating "Trending Now" bar (bottom of every public page).
 * Auto-slides through posts, pauses on hover/focus/touch, closable, and
 * respects prefers-reduced-motion. Hidden on the result viewer and tool
 * editor screens so it never covers their floating actions.
 */
export default function TrendingSlider({
  posts: initialPosts,
  delay = 4500,
}: {
  posts?: TrendingPost[];
  delay?: number;
}) {
  const pathname = usePathname();
  const [posts, setPosts] = useState<TrendingPost[]>(initialPosts ?? []);
  // Public pages are statically prerendered, so server-baked posts can be
  // empty/stale. Refetch on mount when we have none.
  useEffect(() => {
    if (posts.length > 0) return;
    let alive = true;
    fetch('/api/trending')
      .then((r) => (r.ok ? r.json() : []))
      .then((data: TrendingPost[]) => { if (alive && Array.isArray(data)) setPosts(data); })
      .catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [open, setOpen] = useState(true);
  const [closing, setClosing] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const timer = setInterval(() => {
      const el = track.current;
      if (!el || paused.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      const next = Math.round(el.scrollLeft / el.clientWidth) + 1;
      el.scrollTo({ left: atEnd ? 0 : next * el.clientWidth, behavior: "smooth" });
    }, delay);
    return () => clearInterval(timer);
  }, [delay]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const close = () => {
    paused.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 350);
  };

  const pause = () => { paused.current = true; };
  const resume = () => { paused.current = false; };

  if (posts.length === 0) return null;
  if (pathname?.startsWith("/results/view") || pathname?.startsWith("/tools") || pathname?.startsWith("/cv")) return null;

  return (
    <aside className="tn" aria-label="Trending posts">
      <style>{css}</style>

      {open ? (
        <div className={closing ? "tn-box tn-closing" : "tn-box"}>
          <div className="tn-tab">
            <span>Trending Now</span>
            <svg width="32" height="28" viewBox="0 0 32 28" aria-hidden="true">
              <path d="M0 0H4C16 0 18 28 32 28H0Z" fill="#800000" />
            </svg>
          </div>

          <div className="tn-bar">
            <span className="tn-dot" aria-hidden="true" />
            <div
              ref={track}
              className="tn-track"
              onMouseEnter={pause}
              onMouseLeave={resume}
              onTouchStart={pause}
              onTouchEnd={resume}
              onTouchCancel={resume}
              onFocus={pause}
              onBlur={resume}
            >
              {posts.map((post, i) => (
                <Link key={`${post.href}-${i}`} href={post.href} className="tn-item">
                  <span>{post.title}</span>
                </Link>
              ))}
            </div>
            <button type="button" className="tn-close" aria-label="Funga" onClick={close}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2L12 12M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="tn-open" aria-label="Fungua trending posts" onClick={() => setOpen(true)}>
          <span className="tn-dot" />
        </button>
      )}
    </aside>
  );
}

const css = `
  .tn, .tn * { box-sizing: border-box; }
  .tn { position: fixed; left: 0; right: 0; bottom: 0; z-index: 9999; overflow: hidden; pointer-events: none; color: #101828; font-family: Inter, Arial, sans-serif; }
  .tn-box, .tn-open { pointer-events: auto; }
  .tn-box { animation: tn-up .5s cubic-bezier(.22,1,.36,1) .3s backwards; }
  .tn-box.tn-closing { animation: tn-down .35s ease-in forwards; }
  .tn-tab { display: flex; height: 28px; width: max-content; }
  .tn-tab span { display: flex; align-items: center; padding: 0 4px 0 16px; background: #800000; color: #fff; font-size: 13px; font-weight: 700; letter-spacing: .02em; }
  .tn-tab svg { display: block; margin-left: -1px; }
  .tn-bar { display: flex; align-items: center; gap: 8px; padding: 4px 8px 4px 16px; background: rgba(255,255,255,.72); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); border-top: 2px solid #800000; box-shadow: 0 -6px 20px rgba(16,24,40,.08); }
  .tn-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: #e04f16; animation: tn-beep 1.2s ease-out infinite; }
  .tn-track { flex: 1; min-width: 0; display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .tn-track::-webkit-scrollbar { display: none; }
  .tn-item { flex: 0 0 100%; min-width: 0; min-height: 44px; display: flex; align-items: center; padding: 0 10px; scroll-snap-align: start; scroll-snap-stop: always; color: inherit; text-decoration: none; font-size: 13px; font-weight: 500; line-height: 1.35; }
  .tn-item:hover { color: #800000; }
  .tn-item span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .tn-close, .tn-open { display: flex; align-items: center; justify-content: center; border: 0; border-radius: 50%; cursor: pointer; padding: 0; }
  .tn-close { flex: none; width: 44px; height: 44px; background: rgba(16,24,40,.07); color: #101828; }
  .tn-close:hover { background: rgba(16,24,40,.16); }
  .tn-open { width: 48px; height: 48px; margin: 0 0 12px 12px; background: #fff; box-shadow: 0 4px 16px rgba(16,24,40,.25); }
  @keyframes tn-beep { from { box-shadow: 0 0 0 0 rgba(224,79,22,.6); } to { box-shadow: 0 0 0 9px rgba(224,79,22,0); } }
  @keyframes tn-up { from { transform: translateY(100%); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes tn-down { to { transform: translateY(100%); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .tn-box, .tn-dot { animation: none; } }
  @media print { .tn { display: none !important; } }
`;

import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowRight, BookCheck, Camera, ClipboardCheck, FolderOpen, FileDown, FilePlus2,
  Mail, MessagesSquare,
} from 'lucide-react';
import type { CvLocaleUi } from '@/lib/cv/locales';
import type { CvTool } from '@/lib/cv/urls';

export const CV_TOOL_ICONS: Record<CvTool, typeof Mail> = {
  'application-letter': Mail,
  'reference-letter': BookCheck,
  'cv-checker': ClipboardCheck,
  'cv-builder': FilePlus2,
  'cv-to-pdf': FileDown,
  'passport-photo': Camera,
  'document-organizer': FolderOpen,
  'interview-questions': MessagesSquare,
};

/** Burgundy hero band used at the top of CV hub and country pages. */
export function CvHero({ eyebrow, title, intro, children }: {
  eyebrow?: string;
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl bg-[#5c0632] text-white shadow-lg ring-1 ring-[#450425]">
      <div className="border-b-[3px] border-[#c8a45c] px-5 py-8 sm:px-8 sm:py-10">
        {eyebrow && (
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-[#e8c88a]">{eyebrow}</p>
        )}
        <h1 className="max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#f5e3ec] sm:text-base">{intro}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}

export function CvSectionHeading({ id, title, subtitle }: { id: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-4 scroll-mt-40 border-b-2 border-[#c8a45c]/70 pb-3">
      <h2 id={id} className="font-display text-xl font-extrabold text-[#450425] sm:text-2xl">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    </div>
  );
}

/** Uniform tool cards (2 columns on mobile, 4 on desktop) with icons and CTA. */
export function CvToolGrid({ tools, country, ui, hrefFor }: {
  tools: CvTool[];
  country: string;
  locale: string;
  ui: CvLocaleUi;
  hrefFor: (tool: CvTool) => string;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tools.map((tool) => {
        const Icon = CV_TOOL_ICONS[tool];
        return (
          <li key={tool}>
            <Link
              href={hrefFor(tool)}
              aria-label={`${ui.tools[tool].name} — ${country}`}
              className="group flex h-full cursor-pointer touch-manipulation flex-col rounded-2xl border border-[#ecd8e1] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#c8a45c] hover:shadow-md sm:p-5"
            >
              <span className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#5c0632] text-[#f3d9a4] ring-1 ring-[#c8a45c]/60">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold leading-snug text-[#450425] sm:text-base">{ui.tools[tool].name}</h3>
              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-gray-500 sm:text-sm">{ui.tools[tool].description}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-bold text-[#5c0632] sm:text-sm">
                {ui.buttons.openTool}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Small pill link used for quick navigation chips. */
export function CvChipLink({ href, active, children }: { href: string; active?: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-10 cursor-pointer touch-manipulation items-center rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
        active
          ? 'border-[#5c0632] bg-[#5c0632] text-white'
          : 'border-[#dcc3cf] bg-white text-[#5c0632] hover:border-[#c8a45c] hover:bg-[#fbf2f5]'
      }`}
    >
      {children}
    </Link>
  );
}

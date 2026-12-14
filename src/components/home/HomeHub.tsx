import Link from 'next/link';
import {
  FileText, BookOpen, Library, BookMarked, GraduationCap, School, Wrench,
  Search, ArrowRight, Zap, ShieldCheck, Smartphone, Gift, Sparkles, CheckCircle2,
} from 'lucide-react';

export type HubItem = { title: string; subtitle?: string; href: string };

type Props = {
  papers: HubItem[];
  notes: HubItem[];
  books: HubItem[];
  analyses: HubItem[];
  toolCards: { name: string; href: string; desc: string }[];
  schoolCount: number;
};

const services = [
  { icon: Wrench, name: 'PDF Tools', desc: 'Unganisha, geuza na uhariri PDF bure.', href: '/tools' },
  { icon: FileText, name: 'Past Papers', desc: 'NECTA past papers kwa kila darasa.', href: '/past-papers' },
  { icon: BookOpen, name: 'Notes', desc: 'Notes za masomo kwa Form 1–6.', href: '/notes' },
  { icon: Library, name: 'Books', desc: 'Vitabu vya TIE (PDF) bure.', href: '/books' },
  { icon: BookMarked, name: 'Books Analysis', desc: 'Uchambuzi wa vitabu vya fasihi.', href: '/books-analysis' },
  { icon: School, name: 'Schools Directory', desc: 'Tafuta shule Tanzania nzima.', href: '/schools' },
];

const benefits = [
  { icon: Gift, title: 'Bila malipo', text: 'Huduma zote za msingi ni bure kabisa.' },
  { icon: Zap, title: 'Haraka', text: 'Inafanya kazi papo hapo, bila usajili.' },
  { icon: ShieldCheck, title: 'Salama', text: 'Faili zinasindikwa kwa usalama.' },
  { icon: Smartphone, title: 'Kwenye simu', text: 'Inafaa simu, tablet na kompyuta.' },
];

const quickAccess = [
  { icon: Wrench, title: 'PDF Tools', sub: 'Zana 30+', href: '/tools' },
  { icon: FileText, title: 'Past Papers', sub: 'NECTA', href: '/past-papers' },
  { icon: BookOpen, title: 'Notes', sub: 'Form 1–6', href: '/notes' },
  { icon: School, title: 'Schools', sub: 'Tanzania', href: '/schools' },
];

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-8 flex flex-col gap-1">
      <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#a0134b]">{eyebrow}</span>
      <h2 className="font-display text-3xl font-bold text-[#2a0a1a] sm:text-4xl">{title}</h2>
      {subtitle && <p className="text-sm text-[#7a5a6a]">{subtitle}</p>}
    </div>
  );
}

function ListCard({ heading, items, seeAll, empty }: { heading: string; items: HubItem[]; seeAll: string; empty: string }) {
  return (
    <div className="rounded-2xl border border-[#ecd8e1] bg-white p-6 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-xl font-bold text-[#2a0a1a]">{heading}</h3>
        <Link href={seeAll} className="inline-flex items-center gap-1 text-sm font-semibold text-[#5c0632] hover:text-[#a0134b]">
          Ona vyote <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-[#8a6b7b]">{empty}</p>
      ) : (
        <ul className="divide-y divide-[#f3e6ec]">
          {items.map((it) => (
            <li key={it.href + it.title}>
              <Link href={it.href} className="group flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#2a0a1a] group-hover:text-[#5c0632]">{it.title}</span>
                  {it.subtitle && <span className="block truncate text-xs text-[#8a6b7b]">{it.subtitle}</span>}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#c8a45c] transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function HomeHub({ papers, notes, books, analyses, toolCards, schoolCount }: Props) {
  return (
    <>
      {/* HERO — split layout */}
      <section className="border-b border-[#ecd8e1] bg-[#fbf2f5]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e6cfd9] bg-white px-3 py-1 text-xs font-semibold text-[#5c0632]">
              <Sparkles className="h-3.5 w-3.5 text-[#c8a45c]" /> Elimu na PDF — bure, mahali pamoja
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.12] tracking-tight text-[#2a0a1a] sm:text-5xl lg:text-6xl">
              Zana za PDF, Past Papers, Notes na Vitabu,{' '}
              <span className="text-[#a0134b]">Bure</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5c2a45] sm:text-lg">
              ZevPdf ni hub moja ya huduma za elimu na PDF: zana za PDF, NECTA past papers, notes, vitabu vya TIE na orodha ya shule.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/tools" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c0632] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#450425]">
                <Wrench className="h-4 w-4" /> Tumia PDF Tools
              </Link>
              <Link href="/past-papers" className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d9beca] bg-white px-6 py-3 text-sm font-bold text-[#5c0632] transition-colors hover:border-[#5c0632]">
                <FileText className="h-4 w-4" /> Pata Past Papers
              </Link>
            </div>

            <form action="/search" method="get" className="relative mt-6 max-w-xl">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8a6b7b]" />
              <input
                name="q"
                type="search"
                placeholder="Tafuta PDF tools, past papers, notes au vitabu..."
                aria-label="Search ZevPdf"
                className="w-full rounded-xl border border-[#e6cfd9] bg-white py-3.5 pl-12 pr-4 text-sm text-[#2a0a1a] shadow-sm placeholder:text-[#8a6b7b] focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#c8a45c]/30"
              />
            </form>
          </div>

          {/* Quick access card */}
          <div className="relative">
            <div className="rounded-3xl border border-[#ecd8e1] bg-white p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#2a0a1a]">Anza hapa</h2>
                <span className="rounded-full bg-[#fbf2f5] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#a0134b]">Bure</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {quickAccess.map((q) => (
                  <Link key={q.href} href={q.href} className="group rounded-2xl border border-[#ecd8e1] bg-[#fdf9fb] p-4 transition-all hover:-translate-y-0.5 hover:border-[#c8a45c] hover:bg-white hover:shadow-md">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fbf2f5] text-[#5c0632]">
                      <q.icon className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-bold text-[#2a0a1a] group-hover:text-[#5c0632]">{q.title}</p>
                    <p className="text-xs text-[#8a6b7b]">{q.sub}</p>
                  </Link>
                ))}
              </div>
              <Link href="/schools" className="mt-4 flex items-center justify-between rounded-2xl bg-[#5c0632] px-4 py-3 text-white transition-colors hover:bg-[#450425]">
                <span className="text-sm font-bold">{schoolCount > 0 ? `${schoolCount}+ shule` : 'Shule'} kwenye orodha</span>
                <ArrowRight className="h-4 w-4 text-[#e7cfa8]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HUDUMA ZETU */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Huduma" title="Huduma Zetu" subtitle="Huduma zote za ZevPdf kwa mkupuo mmoja." />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <Link key={s.name} href={s.href} className="group rounded-2xl border border-[#ecd8e1] bg-white p-6 transition-all hover:-translate-y-1 hover:border-[#c8a45c] hover:shadow-lg">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fbf2f5] text-[#5c0632] ring-1 ring-[#ecd8e1]">
                  <s.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-[#2a0a1a] group-hover:text-[#5c0632]">{s.name}</h3>
                <p className="mt-1 text-sm text-[#7a5a6a]">{s.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#5c0632]">
                  Fungua <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PDF TOOLS */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <SectionHeading eyebrow="Zana" title="Zana Maarufu za PDF" subtitle="Zana zinazotumika zaidi — bure na za haraka." />
            </div>
            <Link href="/tools" className="mb-8 hidden shrink-0 items-center gap-1 text-sm font-semibold text-[#5c0632] hover:underline sm:inline-flex">
              Ona zana zote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {toolCards.map((t) => (
              <Link key={t.href} href={t.href} className="group flex items-start gap-3 rounded-2xl border border-[#ecd8e1] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#c8a45c] hover:shadow-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fbf2f5] text-[#a0134b]">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-[#2a0a1a] group-hover:text-[#5c0632]">{t.name}</span>
                  <span className="block text-sm text-[#7a5a6a]">{t.desc}</span>
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center sm:hidden">
            <Link href="/tools" className="inline-flex items-center gap-1 text-sm font-semibold text-[#5c0632] hover:underline">
              Ona zana zote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PAST PAPERS + NOTES */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Masomo" title="Past Papers na Notes" subtitle="Nenda mbioni na past papers na notes za hivi karibuni." />
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Past Papers" items={papers} seeAll="/past-papers" empty="Past papers hazijapatikana kwa sasa." />
            <ListCard heading="Notes" items={notes} seeAll="/notes" empty="Notes hazijapatikana kwa sasa." />
          </div>
        </div>
      </section>

      {/* BOOKS + BOOKS ANALYSIS */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Vitabu" title="Vitabu na Uchambuzi" subtitle="Vitabu vya TIE na uchambuzi wa vitabu vya fasihi." />
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Vitabu (TIE Books)" items={books} seeAll="/books" empty="Vitabu havijapatikana kwa sasa." />
            <ListCard heading="Books Analysis" items={analyses} seeAll="/books-analysis" empty="Uchambuzi wa vitabu haujapatikana kwa sasa." />
          </div>
        </div>
      </section>

      {/* SCHOOLS DIRECTORY */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#5c0632] to-[#2a0a1a] p-8 text-white shadow-xl sm:p-12">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a45c]/40 bg-white/5 px-3 py-1 text-xs font-semibold text-[#e7cfa8]">
                <GraduationCap className="h-3.5 w-3.5" /> Schools Directory
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Tafuta shule Tanzania nzima</h2>
              <p className="mt-2 text-sm text-white/80">
                {schoolCount > 0 ? `${schoolCount}+ shule` : 'Shule nyingi'} za msingi, sekondari na zaidi — kwa mikoa, wilaya, ada na alama za wazazi.
              </p>
              <ul className="mt-4 space-y-1.5 text-sm text-white/75">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e7cfa8]" /> Alama halisi za wazazi</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e7cfa8]" /> Maelezo kamili ya shule</li>
              </ul>
            </div>
            <div className="w-full max-w-sm">
              <form action="/schools/search" method="get" className="flex gap-2" role="search">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a6b7b]" />
                  <input name="q" type="search" placeholder="Jina la shule au mkoa..." aria-label="Tafuta shule"
                    className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-9 pr-3 text-sm text-[#2a0a1a] placeholder:text-[#8a6b7b] focus:outline-none" />
                </div>
                <button type="submit" className="rounded-xl bg-[#c8a45c] px-4 py-2.5 text-sm font-bold text-[#2a0a1a] hover:bg-[#d8b878]">Tafuta</button>
              </form>
              <Link href="/schools" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#e7cfa8] hover:underline">
                Fungua Schools Directory <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY ZEVPDF */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <SectionHeading eyebrow="Kwa nini" title="Kwa nini ZevPdf?" subtitle="Huduma za kisasa, za kuaminika, kwa kila mwanafunzi na mwalimu." />
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {benefits.map((b) => (
              <div key={b.title} className="rounded-2xl border border-[#ecd8e1] bg-[#fdf9fb] p-6 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fbf2f5] text-[#5c0632] ring-1 ring-[#ecd8e1]">
                  <b.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-[#2a0a1a]">{b.title}</h3>
                <p className="mt-1 text-sm text-[#7a5a6a]">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
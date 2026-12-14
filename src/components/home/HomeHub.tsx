import Link from 'next/link';
import {
  FileText, BookOpen, Library, BookMarked, GraduationCap, School, Wrench,
  Search, ArrowRight, Zap, ShieldCheck, Smartphone, Gift,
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
  { icon: Wrench, name: 'PDF Tools', desc: 'Unganisha, geuza, na hariri PDF bure.', href: '/tools' },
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

function ListCard({ heading, items, seeAll, empty }: { heading: string; items: HubItem[]; seeAll: string; empty: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-brand-dark">{heading}</h3>
        <Link href={seeAll} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-red hover:underline">
          Ona vyote <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">{empty}</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {items.map((it) => (
            <li key={it.href + it.title}>
              <Link href={it.href} className="group flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-gray-800 group-hover:text-brand-red">{it.title}</span>
                  {it.subtitle && <span className="block truncate text-xs text-gray-500">{it.subtitle}</span>}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-gray-300 group-hover:text-brand-red" />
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
      {/* HERO */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 text-center">
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl text-brand-dark tracking-tight leading-[1.1] mb-4">
            Zana za PDF, Past Papers, Notes na Vitabu,{' '}
            <span className="text-brand-red">Bure</span>
          </h1>
          <p className="mx-auto mb-7 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
            ZevPdf ni hub moja ya huduma za elimu na PDF: zana za PDF, NECTA past papers, notes, vitabu vya TIE na orodha ya shule — vyote mahali pamoja.
          </p>

          <div className="mb-8 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <Link href="/tools" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f6b46] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#0b5436] sm:w-auto">
              <Wrench className="h-4 w-4" /> Tumia PDF Tools
            </Link>
            <Link href="/past-papers" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-brand-dark transition-colors hover:border-brand-red sm:w-auto">
              <FileText className="h-4 w-4" /> Pata Past Papers
            </Link>
          </div>

          <form action="/search" method="get" className="relative mx-auto max-w-xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              name="q"
              type="search"
              placeholder="Tafuta PDF tools, past papers, notes au vitabu..."
              aria-label="Search ZevPdf"
              className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm shadow-sm focus:border-brand-red focus:outline-none focus:ring-2 focus:ring-green-500/20"
            />
          </form>
        </div>
      </section>

      {/* HUDUMA ZETU */}
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">Huduma Zetu</h2>
            <p className="mt-1 text-sm text-gray-500">Huduma zote za ZevPdf kwa mkupuo mmoja.</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <Link key={s.name} href={s.href} className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-red hover:shadow-md">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-[#0f6b46]">
                  <s.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-gray-900 group-hover:text-[#0f6b46]">{s.name}</h3>
                <p className="mt-1 text-sm text-gray-500">{s.desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-red">
                  Fungua <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PDF TOOLS */}
      <section className="bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">Zana Maarufu za PDF</h2>
              <p className="mt-1 text-sm text-gray-500">Zana zinazotumika zaidi — bure na za haraka.</p>
            </div>
            <Link href="/tools" className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-brand-red hover:underline sm:inline-flex">
              Ona zana zote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {toolCards.map((t) => (
              <Link key={t.href} href={t.href} className="group flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-red hover:shadow-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-[#ea580c]">
                  <FileText className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-gray-900 group-hover:text-brand-red">{t.name}</span>
                  <span className="block text-sm text-gray-500">{t.desc}</span>
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-5 text-center sm:hidden">
            <Link href="/tools" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-red hover:underline">
              Ona zana zote <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* PAST PAPERS + NOTES */}
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">Past Papers na Notes</h2>
            <p className="mt-1 text-sm text-gray-500">Nenda mbioni na past papers na notes za hivi karibuni.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Past Papers" items={papers} seeAll="/past-papers" empty="Past papers hazijapatikana kwa sasa." />
            <ListCard heading="Notes" items={notes} seeAll="/notes" empty="Notes hazijapatikana kwa sasa." />
          </div>
        </div>
      </section>

      {/* BOOKS + BOOKS ANALYSIS */}
      <section className="bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">Vitabu na Uchambuzi</h2>
            <p className="mt-1 text-sm text-gray-500">Vitabu vya TIE na uchambuzi wa vitabu vya fasihi.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Vitabu (TIE Books)" items={books} seeAll="/books" empty="Vitabu havijapatikana kwa sasa." />
            <ListCard heading="Books Analysis" items={analyses} seeAll="/books-analysis" empty="Uchambuzi wa vitabu haujapatikana kwa sasa." />
          </div>
        </div>
      </section>

      {/* SCHOOLS DIRECTORY */}
      <section className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f6b46] to-[#0b5436] p-8 text-white sm:p-10">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <GraduationCap className="h-3.5 w-3.5" /> Schools Directory
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Tafuta shule Tanzania nzima</h2>
              <p className="mt-2 text-sm text-white/85">
                {schoolCount > 0 ? `${schoolCount}+ shule` : 'Shule nyingi'} za msingi, sekondari na zaidi — kwa mikoa, wilaya, ada na alama za wazazi.
              </p>
            </div>
            <div className="w-full max-w-sm">
              <form action="/schools/search" method="get" className="flex gap-2" role="search">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input name="q" type="search" placeholder="Jina la shule au mkoa..." aria-label="Tafuta shule"
                    className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 focus:outline-none" />
                </div>
                <button type="submit" className="rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/25">Tafuta</button>
              </form>
              <Link href="/schools" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-white hover:underline">
                Fungua Schools Directory <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* WHY ZEVPdf */}
      <section className="bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 text-center">
            <h2 className="font-display text-2xl font-extrabold text-brand-dark sm:text-3xl">Kwa nini ZevPdf?</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {benefits.map((b) => (
              <div key={b.title} className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-green-50 text-[#0f6b46]">
                  <b.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-gray-900">{b.title}</h3>
                <p className="mt-1 text-sm text-gray-500">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
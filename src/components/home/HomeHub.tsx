import Link from 'next/link';
import {
  FileText, BookOpen, Library, BookMarked, GraduationCap, School, Wrench,
  Search, ArrowRight, Zap, ShieldCheck, Smartphone, Gift, Sparkles, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { SchoolsCarousel, type CarouselSchool } from '@/components/schools/SchoolsCarousel';

export type HubItem = { title: string; subtitle?: string; href: string };

type Counts = { papers: number; notes: number; books: number; analyses: number; tools: number };
type Props = {
  papers: HubItem[];
  notes: HubItem[];
  books: HubItem[];
  analyses: HubItem[];
  toolCards: { name: string; href: string; desc: string }[];
  schoolCount: number;
  counts: Counts;
  schools: CarouselSchool[];
};

const services = [
  { icon: Wrench, name: 'PDF Tools', desc: 'Merge, convert and edit PDFs for free.', href: '/tools' },
  { icon: FileText, name: 'Past Papers', desc: 'NECTA past papers for every class.', href: '/past-papers' },
  { icon: BookOpen, name: 'Notes', desc: 'Study notes for Form 1–6.', href: '/notes' },
  { icon: Library, name: 'Books', desc: 'Free TIE books (PDF).', href: '/books' },
  { icon: BookMarked, name: 'Books Analysis', desc: 'Literature analysis of set books.', href: '/books-analysis' },
  { icon: School, name: 'Schools Directory', desc: 'Find schools across Tanzania.', href: '/schools' },
];

const benefits = [
  { icon: Gift, title: 'Free', text: 'All core services are completely free.' },
  { icon: Zap, title: 'Fast', text: 'Works instantly, with no sign-up.' },
  { icon: ShieldCheck, title: 'Safe', text: 'Files are processed securely.' },
  { icon: Smartphone, title: 'Made for mobile', text: 'Works on phone, tablet and desktop.' },
];

const quickAccess = [
  { icon: Wrench, title: 'PDF Tools', sub: '30+ tools', href: '/tools' },
  { icon: FileText, title: 'Past Papers', sub: 'NECTA', href: '/past-papers' },
  { icon: BookOpen, title: 'Notes', sub: 'Form 1–6', href: '/notes' },
  { icon: School, title: 'Schools', sub: 'Tanzania', href: '/schools' },
];

function fmt(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k+`;
  return n > 0 ? `${n}+` : '0';
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mx-auto mb-10 max-w-2xl text-center">
      <Badge variant="secondary" className="mb-3 border-[#e6cfd9] bg-[#fbf2f5] uppercase tracking-[0.18em] text-[#a0134b]">{eyebrow}</Badge>
      <h2 className="font-display text-3xl font-bold text-[#2a0a1a] sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-2 text-sm text-[#7a5a6a]">{subtitle}</p>}
    </div>
  );
}

function ListCard({ heading, items, seeAll, empty }: { heading: string; items: HubItem[]; seeAll: string; empty: string }) {
  return (
    <Card className="min-w-0 border-[#ecd8e1] shadow-sm transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="min-w-0 font-display text-xl text-[#2a0a1a]">{heading}</CardTitle>
        <Button asChild variant="link" size="sm" className="h-auto shrink-0 p-0 text-[#5c0632]">
          <Link href={seeAll}>See all <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Button>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#8a6b7b]">{empty}</p>
        ) : (
          <ul className="divide-y divide-[#f3e6ec]">
            {items.map((it) => (
              <li key={it.href + it.title}>
                <Link href={it.href} className="group flex min-w-0 items-center justify-between gap-3 py-2.5">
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
      </CardContent>
    </Card>
  );
}

export function HomeHub({ papers, notes, books, analyses, toolCards, schoolCount, counts, schools }: Props) {
  const stats = [
    { value: fmt(counts.papers), label: 'Past papers' },
    { value: fmt(counts.notes), label: 'Notes' },
    { value: fmt(counts.books), label: 'Books' },
    { value: fmt(schoolCount), label: 'Schools' },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-[#ecd8e1] bg-gradient-to-b from-[#fbf2f5] to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <Badge variant="secondary" className="rounded-full border-[#e6cfd9] bg-white px-3 py-1 text-xs font-semibold text-[#5c0632]">
              <Sparkles className="h-3.5 w-3.5 text-[#c8a45c]" /> Education &amp; PDF — free, all in one place
            </Badge>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight text-[#2a0a1a] sm:text-5xl lg:text-6xl">
              PDF Tools, Past Papers, Notes and Books,{' '}
              <span className="bg-gradient-to-r from-[#5c0632] to-[#a0134b] bg-clip-text text-transparent">Free</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5c2a45] sm:text-lg">
              ZevPdf is one hub for education and PDF services: PDF tools, NECTA past papers, notes, TIE books and a schools directory.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-12 rounded-xl bg-[#5c0632] px-6 text-base shadow-sm hover:bg-[#450425]">
                <Link href="/tools"><Wrench className="h-4 w-4" /> Use PDF Tools</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-xl border-[#d9beca] px-6 text-base text-[#5c0632] hover:border-[#5c0632] hover:bg-[#fbf2f5]">
                <Link href="/past-papers"><FileText className="h-4 w-4" /> Get Past Papers</Link>
              </Button>
            </div>

            <form action="/search" method="get" className="relative mt-6 max-w-xl">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8a6b7b]" />
              <Input
                name="q"
                type="search"
                placeholder="Search PDF tools, past papers, notes or books..."
                aria-label="Search ZevPdf"
                className="h-12 rounded-xl border-[#e6cfd9] bg-white pl-12 text-sm shadow-sm focus-visible:ring-[#c8a45c]"
              />
            </form>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#7a5a6a]">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#5c0632]" /> No sign-up</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#5c0632]" /> Secure files</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#5c0632]" /> Phone &amp; desktop</span>
            </div>
          </div>

          {/* Quick access */}
          <Card className="rounded-3xl border-[#ecd8e1] shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="font-display text-lg text-[#2a0a1a]">Start here</CardTitle>
              <Badge className="rounded-full bg-[#fbf2f5] text-[#a0134b] hover:bg-[#fbf2f5]">Free</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {quickAccess.map((q) => (
                  <Link key={q.href} href={q.href} className="group rounded-2xl border border-[#ecd8e1] bg-[#fdf9fb] p-4 transition-all hover:-translate-y-0.5 hover:border-[#c8a45c] hover:bg-white hover:shadow-md">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[#5c0632] to-[#a0134b] text-white">
                      <q.icon className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-sm font-bold text-[#2a0a1a] group-hover:text-[#5c0632]">{q.title}</p>
                    <p className="text-xs text-[#8a6b7b]">{q.sub}</p>
                  </Link>
                ))}
              </div>
              <Button asChild className="w-full justify-between rounded-xl bg-[#5c0632] hover:bg-[#450425]">
                <Link href="/schools">
                  <span className="font-bold">{fmt(schoolCount)} schools in the directory</span>
                  <ArrowRight className="h-4 w-4 text-[#e7cfa8]" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* STATS */}
      <section className="border-b border-[#ecd8e1] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-6 text-center">
              <p className="font-display text-3xl font-bold text-[#5c0632]">{s.value}</p>
              <p className="text-sm text-[#7a5a6a]">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SCHOOLS CAROUSEL */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="secondary" className="mb-3 border-[#e6cfd9] bg-white uppercase tracking-[0.18em] text-[#a0134b]">Schools</Badge>
              <h2 className="font-display text-3xl font-bold text-[#2a0a1a] sm:text-4xl">Explore schools in Tanzania</h2>
              <p className="mt-2 text-sm text-[#7a5a6a]">A fresh mix of schools from the directory — new picks every time you visit.</p>
            </div>
            <Button asChild variant="outline" className="hidden rounded-xl border-[#d9beca] text-[#5c0632] hover:border-[#5c0632] hover:bg-white sm:inline-flex">
              <Link href="/schools">Browse all schools <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <SchoolsCarousel schools={schools} />
          <div className="mt-6 text-center sm:hidden">
            <Button asChild variant="outline" className="rounded-xl border-[#d9beca] text-[#5c0632] hover:border-[#5c0632] hover:bg-white">
              <Link href="/schools">Browse all schools <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Services" title="Our Services" subtitle="Everything ZevPdf offers, in one place." />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <Card key={s.name} className="group border-[#ecd8e1] transition-all hover:-translate-y-1 hover:border-[#c8a45c] hover:shadow-lg">
                <CardHeader className="pb-2">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#5c0632] to-[#a0134b] text-white shadow-sm">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <CardTitle className="mt-3 font-display text-lg text-[#2a0a1a] group-hover:text-[#5c0632]">{s.name}</CardTitle>
                  <CardDescription className="text-[#7a5a6a]">{s.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Link href={s.href} className="inline-flex items-center gap-1 text-sm font-semibold text-[#5c0632]">
                    Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PDF TOOLS */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="secondary" className="mb-3 border-[#e6cfd9] bg-white uppercase tracking-[0.18em] text-[#a0134b]">Tools</Badge>
              <h2 className="font-display text-3xl font-bold text-[#2a0a1a] sm:text-4xl">Popular PDF Tools</h2>
              <p className="mt-2 text-sm text-[#7a5a6a]">The most-used tools — free and instant.</p>
            </div>
            <Button asChild variant="outline" className="rounded-xl border-[#d9beca] text-[#5c0632] hover:border-[#5c0632] hover:bg-white">
              <Link href="/tools">View all tools <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {toolCards.map((t) => (
              <Card key={t.href} className="group border-[#ecd8e1] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#c8a45c] hover:shadow-md">
                <Link href={t.href} className="flex items-start gap-3 p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fbf2f5] text-[#a0134b] ring-1 ring-[#ecd8e1]">
                    <FileText className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-[#2a0a1a] group-hover:text-[#5c0632]">{t.name}</span>
                    <span className="block text-sm text-[#7a5a6a]">{t.desc}</span>
                  </span>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PAST PAPERS + NOTES */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Study" title="Past Papers and Notes" subtitle="Get ahead with the latest past papers and notes." />
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Past Papers" items={papers} seeAll="/past-papers" empty="No past papers available yet." />
            <ListCard heading="Notes" items={notes} seeAll="/notes" empty="No notes available yet." />
          </div>
        </div>
      </section>

      {/* BOOKS + ANALYSIS */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Books" title="Books and Analysis" subtitle="TIE books and literature analyses." />
          <div className="grid gap-6 md:grid-cols-2">
            <ListCard heading="Books (TIE Books)" items={books} seeAll="/books" empty="No books available yet." />
            <ListCard heading="Books Analysis" items={analyses} seeAll="/books-analysis" empty="No book analyses available yet." />
          </div>
        </div>
      </section>

      {/* SCHOOLS */}
      <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <Card className="overflow-hidden rounded-3xl border-0 bg-gradient-to-br from-[#5c0632] to-[#2a0a1a] text-white shadow-xl">
            <CardContent className="flex flex-col items-start gap-6 p-8 sm:p-12 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <Badge className="rounded-full border border-[#c8a45c]/40 bg-white/5 text-[#e7cfa8] hover:bg-white/5">
                  <GraduationCap className="h-3.5 w-3.5" /> Schools Directory
                </Badge>
                <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">Find schools across Tanzania</h2>
                <p className="mt-2 text-sm text-white/80">
                  {fmt(schoolCount)} primary, secondary and more — by region, district, fees and real parent ratings.
                </p>
                <ul className="mt-4 space-y-1.5 text-sm text-white/75">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e7cfa8]" /> Real parent ratings</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e7cfa8]" /> Complete school details</li>
                </ul>
              </div>
              <div className="w-full max-w-sm">
                <form action="/schools/search" method="get" className="flex gap-2" role="search">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a6b7b]" />
                    <Input name="q" type="search" placeholder="School name or region..." aria-label="Search schools"
                      className="h-11 rounded-xl border-white/20 bg-white pl-9 text-sm text-[#2a0a1a] placeholder:text-[#8a6b7b]" />
                  </div>
                  <Button type="submit" className="h-11 rounded-xl bg-[#c8a45c] px-4 font-bold text-[#2a0a1a] hover:bg-[#d8b878]">Search</Button>
                </form>
                <Button asChild variant="ghost" className="mt-3 px-0 text-[#e7cfa8] hover:bg-transparent hover:text-white">
                  <Link href="/schools">Open Schools Directory <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* WHY */}
      <section className="bg-[#fbf2f5] px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Why" title="Why ZevPdf?" subtitle="Modern, reliable services for every student and teacher." />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {benefits.map((b) => (
              <Card key={b.title} className="border-[#ecd8e1] bg-white text-center transition-shadow hover:shadow-md">
                <CardContent className="p-6">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#5c0632] to-[#a0134b] text-white">
                    <b.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 font-display text-base font-bold text-[#2a0a1a]">{b.title}</h3>
                  <p className="mt-1 text-sm text-[#7a5a6a]">{b.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
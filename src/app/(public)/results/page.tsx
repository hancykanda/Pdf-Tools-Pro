import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, faqJsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Exam Results 2025 — SFNA, FTNA, CSEE & ACSEE',
  description: 'Browse NECTA results by exam and year: Standard 4 (SFNA), Form 2 (FTNA), Form 4 (CSEE) and Form 6 (ACSEE). Mirrored official result pages and school-by-school summaries.',
  path: '/results',
  languages: { en: '/results?lang=en', sw: '/results?lang=sw', 'x-default': '/results' },
});

const EXAMS = [
  { id: 'sfna', label: 'SFNA — Standard 4 (Darasa la Nne)', mirror: '/exam-results/SFNA2025/sfna.htm', browser: '/results/standard-4', necta: 'https://onlinesys.necta.go.tz/results/2025/sfna/sfna.htm' },
  { id: 'ftna', label: 'FTNA — Form 2 (Kidato cha Pili)', mirror: '/exam-results/FTNA2025/ftna.htm', browser: '/results/form-2', necta: 'https://onlinesys.necta.go.tz/results/2025/ftna/ftna.htm' },
];

export default async function ResultsPage() {
  const [std4Regions, form2Regions] = await Promise.all([
    prisma.nectaResultStandard4.groupBy({ by: ['regionCode'], where: { examYear: EXAM_YEAR } }).catch(() => []),
    prisma.nectaResultForm2.groupBy({ by: ['regionCode'], where: { examYear: EXAM_YEAR } }).catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={[
        breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Results', path: '/results' }]),
        faqJsonLd([
          { question: 'What are NECTA SFNA and FTNA results?', answer: 'SFNA is the Standard Four National Assessment (Darasa la Nne) and FTNA is the Form Two National Assessment (Kidato cha Pili), both published by NECTA in Tanzania.' },
          { question: 'How do I find a school result?', answer: 'Open the exam year link to browse the mirrored official NECTA pages (region → district → school), or use the ZevPdf region/district/school summary browser below.' },
          { question: 'Are these official NECTA results?', answer: 'Yes. Result pages are mirrored from onlinesys.necta.go.tz without altering any grades, points or subject entries. Always verify with your school or NECTA for official certificates.' },
        ]),
      ]} />

      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-brand-dark">NECTA Exam Results</h1>
        <p className="max-w-3xl text-gray-600">
          Matokeo ya NECTA kwa mtihani na mwaka — chagua aina ya mtihani, kisha mkoa, wilaya na shule.
          Faili za matokeo zimehifadhiwa kutoka chanzo rasmi cha NECTA ili ziweze kufunguliwa haraka hata wakati portal ya NECTA ina shughuli nyingi.
        </p>
        <nav aria-label="Jump to exam" className="flex flex-wrap gap-2 pt-1 text-xs font-semibold">
          <a href="#sfna" className="rounded-full border border-[#ecd8e1] bg-white px-3 py-1.5 text-[#5c0632] hover:border-[#c8a45c]">SFNA · Standard 4</a>
          <a href="#ftna" className="rounded-full border border-[#ecd8e1] bg-white px-3 py-1.5 text-[#5c0632] hover:border-[#c8a45c]">FTNA · Form 2</a>
          <a href="/schools/results" className="rounded-full border border-[#ecd8e1] bg-white px-3 py-1.5 text-[#5c0632] hover:border-[#c8a45c]">CSEE / ACSEE (school summaries)</a>
          <a href="#heslb" className="rounded-full border border-[#ecd8e1] bg-white px-3 py-1.5 text-[#5c0632] hover:border-[#c8a45c]">HESLB Loans</a>
          <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#ecd8e1] bg-white px-3 py-1.5 text-[#5c0632] hover:border-[#c8a45c]">NECTA Portal ↗</a>
        </nav>
      </header>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-6">
        <h2 className="text-lg font-bold text-brand-dark">Jinsi ya kupata matokeo / How to find results</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-gray-700">
          <li>Chagua <strong>2025 Results</strong> kwa SFNA au FTNA hapa chini (faili za NECTA zilizohifadhiwa hapa).</li>
          <li>Katika ukurasa wa mtihani, chagua <strong>Mkoa → Wilaya/Halmashauri → Shule</strong>.</li>
          <li>Au tumia <strong>ZevPdf school browser</strong> kuona muhtasari wa shule (idadi ya wanafunzi, wastani, madaraja) kwa mkoa na wilaya.</li>
        </ol>
      </section>

      <CvAdSlot format="responsive" />

      {EXAMS.map((exam) => (
        <section key={exam.id} id={exam.id} aria-labelledby={`${exam.id}-heading`} className="scroll-mt-24 rounded-2xl border border-[#ecd8e1] bg-white p-6">
          <h2 id={`${exam.id}-heading`} className="text-2xl font-bold text-brand-dark">{exam.label} Exam Results</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href={exam.mirror} className="rounded-lg bg-[#5c0632] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#450425]">
              2025 Results →
            </Link>
            <Link href={exam.browser} className="rounded-lg border border-[#ecd8e1] px-4 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]">
              Browse by region / district / school
            </Link>
            <a href={exam.necta} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#5c0632] underline">
              Official NECTA 2025 ↗
            </a>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            {exam.id === 'sfna' ? std4Regions.length : form2Regions.length} regions indexed in the ZevPdf summary browser.
          </p>
        </section>
      ))}

      <section id="heslb" aria-labelledby="heslb-heading" className="scroll-mt-24 rounded-2xl border border-[#ecd8e1] bg-white p-6">
        <h2 id="heslb-heading" className="text-xl font-bold text-brand-dark">HESLB Loan Results &amp; Application Status</h2>
        <p className="mt-2 text-sm text-gray-600">
          HESLB (Higher Education Students’ Loans Board) huchapisha taarifa za maombi na hali ya mkopo kwenye portal yake rasmi,
          si kwenye NECTA. Kwa matokeo ya sasa na mwongozo wa maombi, tembelea{' '}
          <a href="https://www.heslb.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">HESLB Official Portal ↗</a>.
        </p>
      </section>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-6">
        <h2 className="text-xl font-bold text-brand-dark">Other NECTA examinations</h2>
        <p className="mt-2 text-sm text-gray-600">
          Form Four (CSEE) and Form Six (ACSEE) centre results are available in our{' '}
          <Link href="/schools/results" className="font-semibold text-[#5c0632] underline">schools results section</Link>,
          or directly on the <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">official NECTA portal ↗</a>.
        </p>
      </section>
    </div>
  );
}

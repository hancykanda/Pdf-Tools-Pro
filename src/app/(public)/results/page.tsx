import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, faqJsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Exam Results — SFNA, PSLE, FTNA, CSEE, ACSEE by Year',
  description: 'Browse NECTA exam results by examination and year: SFNA Standard 4, PSLE Standard 7, FTNA Form 2, QT, CSEE Form 4, ACSEE Form 6 and DSEE. Open mirrored official result pages by region, district and school.',
  path: '/results',
  languages: { en: '/results?lang=en', sw: '/results?lang=sw', 'x-default': '/results' },
});

type ResultLink = {
  year: number;
  href: string;
  label?: string;
  origin: 'NECTA 2025' | 'Maktaba archive';
};

type ExamGroup = {
  id: string;
  name: string;
  exam: string;
  results: ResultLink[];
  browser?: { href: string; label: string };
};

const EXAMS: ExamGroup[] = [
  {
    id: 'SFNA', exam: 'SFNA', name: 'Standard 4 Exam Results',
    results: [
      { year: 2025, href: '/exam-results/SFNA2025/sfna.htm', origin: 'NECTA 2025' },
      { year: 2023, href: '/exam-results/SFNA2023/sfna.htm', origin: 'Maktaba archive' },
    ],
    browser: { href: '/results/standard-4', label: 'Browse 2025 by region / district / school' },
  },
  {
    id: 'PSLE', exam: 'PSLE', name: 'Standard 7 Exam Results',
    results: [{ year: 2023, href: '/exam-results/PSLE2023/index.htm', origin: 'Maktaba archive' }],
  },
  {
    id: 'FTNA', exam: 'FTNA', name: 'Form 2 Exam Results',
    results: [
      { year: 2025, href: '/exam-results/FTNA2025/ftna.htm', origin: 'NECTA 2025' },
      { year: 2023, href: '/exam-results/FTNA2023/ftna.htm', origin: 'Maktaba archive' },
    ],
    browser: { href: '/results/form-2', label: 'Browse 2025 by region / district / school' },
  },
  {
    id: 'QT', exam: 'QT', name: 'Qualifying Test Results',
    results: [{ year: 2023, href: '/exam-results/QT2023/qt2023.htm', origin: 'Maktaba archive' }],
  },
  {
    id: 'CSEE', exam: 'CSEE', name: 'Form 4 Exam Results',
    results: [{ year: 2023, href: '/exam-results/CSEE2023/index.htm', origin: 'Maktaba archive' }],
  },
  {
    id: 'ACSEE', exam: 'ACSEE', name: 'Form 6 Exam Results',
    results: [
      { year: 2024, href: '/exam-results/ACSEE2024/index.htm', origin: 'Maktaba archive' },
      { year: 2023, href: '/exam-results/ACSEE2023/index.htm', origin: 'Maktaba archive' },
    ],
  },
  {
    id: 'DSEE', exam: 'DSEE', name: 'Diploma in Secondary Education Results',
    results: [
      { year: 2024, href: '/exam-results/DSEE2024/index.htm', origin: 'Maktaba archive' },
      { year: 2023, href: '/exam-results/DSEE2023/index.htm', origin: 'Maktaba archive' },
    ],
  },
];

const backToTop = <a href="#top" className="ml-2 text-[11px] font-normal italic text-[#8a6b7b] hover:underline">(back to top)</a>;

export default async function ResultsPage() {
  const [std4Regions, form2Regions] = await Promise.all([
    prisma.nectaResultStandard4.groupBy({ by: ['regionCode'], where: { examYear: EXAM_YEAR } }).catch(() => []),
    prisma.nectaResultForm2.groupBy({ by: ['regionCode'], where: { examYear: EXAM_YEAR } }).catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <a id="top" />
      <JsonLd data={[
        breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Results', path: '/results' }]),
        faqJsonLd([
          { question: 'What are NECTA SFNA, PSLE, FTNA, CSEE and ACSEE results?', answer: 'SFNA is Standard Four National Assessment (Darasa la Nne), PSLE is Primary School Leaving Examination (Darasa la Saba), FTNA is Form Two National Assessment (Kidato cha Pili), CSEE is Certificate of Secondary Education (Kidato cha Nne) and ACSEE is Advanced Certificate of Secondary Education (Kidato cha Sita), all published by NECTA in Tanzania.' },
          { question: 'How do I find a school result?', answer: 'Choose an examination and year below, then follow the links through region, district and school exactly as published by NECTA. For 2025 SFNA and FTNA you can also use the ZevPdf region/district/school browser.' },
          { question: 'Are these official NECTA results?', answer: 'Result pages are mirrored from official NECTA HTML (2025) and the Maktaba by TETEA archive (2023/2024) without altering grades, points, subject entries or candidate rows. Always verify with your school or NECTA for official certificates.' },
        ]),
      ]} />

      <header className="space-y-3 border-b-2 border-[#c8a45c] pb-5">
        <h1 className="font-display text-3xl font-extrabold text-[#450425]">Exam Results</h1>
        <p className="max-w-3xl text-sm text-gray-600">
          Matokeo ya NECTA kwa mtihani na mwaka — chagua mtihani na mwaka, kisha fuata mkoa → wilaya → shule kama yalivyochapishwa rasmi.
          Kurasa za matokeo zimehifadhiwa hapa zikiwa kama zilivyo kwenye chanzo ili ziweze kufunguliwa haraka.
        </p>
        <nav aria-label="Jump to exam" className="text-sm">
          <span className="font-bold text-[#450425]">Jump to:</span>{' '}
          {EXAMS.map((e, i) => (
            <span key={e.id}>
              {i > 0 ? ', ' : ''}
              <a href={`#${e.id}`} className="font-medium text-[#5c0632] underline decoration-[#c8a45c] underline-offset-2 hover:text-[#450425]">
                {e.exam} {e.name.replace(' Exam Results', '').replace(' Results', '')}
              </a>
            </span>
          ))}
          {', '}
          <a href="#HESLB" className="font-medium text-[#5c0632] underline decoration-[#c8a45c] underline-offset-2">HESLB Loan Results</a>
        </nav>
      </header>

      <section className="rounded-xl border border-[#ecd8e1] bg-white p-5">
        <h2 className="text-base font-bold text-[#450425]">Jinsi ya kupata matokeo / How to find results</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-700">
          <li>Chagua <strong>mtihani na mwaka</strong> kwenye jedwali hapa chini.</li>
          <li>Katika ukurasa wa mwaka, chagua <strong>Mkoa → Wilaya/Halmashauri → Shule</strong> (au kituo kwa FTNA/CSEE/ACSEE).</li>
          <li>Kwa SFNA na FTNA 2025, unaweza pia kutumia <strong>ZevPdf school browser</strong> kuona muhtasari wa shule kwa mkoa na wilaya.</li>
        </ol>
      </section>

      <CvAdSlot format="responsive" />

      {EXAMS.map((exam) => (
        <section key={exam.id} id={exam.id} className="scroll-mt-24">
          <h3 className="mb-2 text-xl font-bold text-[#450425]">
            {exam.exam} {exam.name}{backToTop}
          </h3>
          <div className="overflow-hidden rounded-xl border-2 border-[#c8a45c]/60 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#fbf2f5] text-left text-xs font-bold uppercase tracking-wide text-[#5c0632]">
                  <th className="w-28 border-b border-[#ecd8e1] px-4 py-2.5">Year</th>
                  <th className="border-b border-[#ecd8e1] px-4 py-2.5">Results</th>
                </tr>
              </thead>
              <tbody>
                {exam.results.map((r) => (
                  <tr key={r.year} className="odd:bg-white even:bg-[#fdfafb]">
                    <td className="border-b border-[#f3e7ec] px-4 py-3 font-semibold text-[#450425]">{r.year}</td>
                    <td className="border-b border-[#f3e7ec] px-4 py-3">
                      <Link href={r.href} className="font-semibold text-[#5c0632] underline decoration-[#c8a45c] underline-offset-2 hover:text-[#450425]">
                        {r.label || 'Exam Results'}
                      </Link>
                      <span className="ml-2 text-xs text-gray-500">({r.origin})</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {exam.browser && (
            <p className="mt-2 text-xs text-gray-600">
              <Link href={exam.browser.href} className="font-semibold text-[#5c0632] underline">
                {exam.browser.label}
              </Link>
              {' · '}
              {exam.id === 'SFNA' ? std4Regions.length : form2Regions.length} regions indexed in the summary browser.
            </p>
          )}
        </section>
      ))}

      <section id="HESLB" className="scroll-mt-24 rounded-xl border-2 border-[#c8a45c]/60 bg-white p-5">
        <h3 className="text-xl font-bold text-[#450425]">HESLB Loan Results{backToTop}</h3>
        <p className="mt-2 text-sm text-gray-700">
          HESLB (Higher Education Students’ Loans Board) huchapisha hali ya maombi na matokeo ya mkopo kwenye mfumo wake rasmi wa OLAMS,
          si kwenye NECTA. Kwa hatua za kukagua hali yako, soma{' '}
          <Link href="/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams" className="font-semibold text-[#5c0632] underline">
            mwongozo wa HESLB
          </Link>
          , au tembelea{' '}
          <a href="https://www.heslb.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">
            HESLB Official Portal ↗
          </a>
          .
        </p>
      </section>

      <section className="rounded-xl border border-[#ecd8e1] bg-white p-5 text-sm text-gray-600">
        <h2 className="mb-2 text-base font-bold text-[#450425]">Sources &amp; attribution</h2>
        <p>
          2025 result files are mirrored directly from the official NECTA portal (
          <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="text-[#5c0632] underline">onlinesys.necta.go.tz ↗</a>
          ). 2023/2024 result files are mirrored from the{' '}
          <a href="https://maktaba.tetea.org/results" target="_blank" rel="noopener noreferrer" className="text-[#5c0632] underline">Maktaba by TETEA archive ↗</a>
          ; page content is shown as published, with only the Maktaba logo image removed. For CSEE/ACSEE and older years, also see the{' '}
          <Link href="/schools/results" className="text-[#5c0632] underline">school results section</Link>.
        </p>
      </section>
    </div>
  );
}

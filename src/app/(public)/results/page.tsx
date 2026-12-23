import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, faqJsonLd } from '@/components/seo/JsonLd';

export const revalidate = 1;

export const metadata: Metadata = pageMetadata({
  title: 'Exam Results 2020–2026 — NECTA SFNA, PSLE, FTNA, QT, CSEE, ACSEE & DSEE',
  description: 'NECTA examination results by exam and year (2020–2026): SFNA Standard 4, PSLE Standard 7, FTNA Form 2, QT, CSEE Form 4, ACSEE Form 6, DSEE and DTE. Mirrored verbatim from official NECTA and Maktaba sources.',
  path: '/results',
  languages: { en: '/results?lang=en', sw: '/results?lang=sw', 'x-default': '/results' },
});

const EXAM_ORDER = ['SFNA', 'PSLE', 'FTNA', 'QT', 'CSEE', 'ACSEE', 'DSEE', 'DTE'];
const EXAM_NAMES: Record<string, string> = {
  SFNA: 'SFNA Standard 4 Exam Results',
  PSLE: 'PSLE Standard 7 Exam Results',
  FTNA: 'FTNA Form 2 Exam Results',
  QT: 'QT Qualifying Test Results',
  CSEE: 'CSEE Form 4 Exam Results',
  ACSEE: 'ACSEE Form 6 Exam Results',
  DSEE: 'DSEE Diploma in Secondary Education Exam Results',
  DTE: 'DTE Diploma in Technical Education Results',
};
const JUMP_LABELS: Record<string, string> = {
  SFNA: 'SFNA Standard 4', PSLE: 'PSLE Standard 7', FTNA: 'FTNA Form 2',
  QT: 'QT', CSEE: 'CSEE Form 4', ACSEE: 'ACSEE Form 6',
  DSEE: 'DSEE', DTE: 'DTE',
};

export default async function ResultsPage() {
  const rows = await prisma.examResultArchive.findMany({
    where: { year: { gte: 2020, lte: 2026 } },
    orderBy: [{ exam: 'asc' }, { year: 'desc' }],
  }).catch(() => []);

  const sections = EXAM_ORDER
    .map((exam) => ({ exam, heading: EXAM_NAMES[exam], rows: rows.filter((r) => r.exam === exam) }))
    .filter((s) => s.rows.length > 0);

  return (
    <>
      <div className="mk-header">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h1>Exam Results</h1>
        </div>
      </div>

      <div className="mk-box" id="top">
        <JsonLd data={faqJsonLd([
          { question: 'Which NECTA exam results are available here?', answer: 'Mirrored NECTA results for 2020 through 2026 across SFNA (Standard 4), PSLE (Standard 7), FTNA (Form 2), QT, CSEE (Form 4), ACSEE (Form 6), DSEE and DTE, depending on the year.' },
          { question: 'How do I find a school result?', answer: 'Choose an examination and year below, then follow the links through region, district and school (or centre for FTNA, CSEE and ACSEE).' },
          { question: 'Are these official NECTA results?', answer: 'Result pages are mirrored verbatim from NECTA (2025/2026) and the Maktaba by TETEA archive (2020–2024) without altering grades, points or subject entries. Always verify with your school or NECTA for official certificates.' },
        ])} />

        <h4>Jump to:</h4>
        <p>
          {sections.map((s, i) => (
            <span key={s.exam}>
              {i > 0 ? ', ' : ''}
              <a href={`#${s.exam}`}>{JUMP_LABELS[s.exam]}</a>
            </span>
          ))}
          {', '}
          <a href="#HESLB">HESLB Loan Results</a>
        </p>
        <hr />

        {sections.map((section) => (
          <section key={section.exam}>
            <span id={section.exam} className="block scroll-mt-24" />
            <h3>
              {section.heading}{' '}
              <a style={{ fontSize: 10, fontStyle: 'italic' }} href="#top">(back to top)</a>
            </h3>
            <table style={{ width: '100%' }} border={2}>
              <tbody>
                {section.rows.map((r) => (
                  <tr key={r.dir}>
                    <td>
                      <a href={`${r.r2BaseUrl}${r.entry}`} target="_blank" rel="noopener noreferrer">
                        {r.year} Results
                      </a>
                      <span className="mk-local">{r.origin}</span>
                    </td>
                  </tr>
                ))}
                {(section.exam === 'SFNA' || section.exam === 'FTNA') && !section.rows.some((r) => r.year === 2026) && (
                  <tr>
                    <td>
                      2026 Results <span className="mk-soon">Coming Soon</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        ))}

        <section>
          <span id="HESLB" className="block scroll-mt-24" />
          <h3>
            HESLB Loan Results{' '}
            <a style={{ fontSize: 10, fontStyle: 'italic' }} href="#top">(back to top)</a>
          </h3>
          <table style={{ width: '100%' }} border={2}>
            <tbody>
              <tr>
                <td>
                  <Link href="/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams">
                    Jinsi ya Kuangalia Hali ya Mkopo wa HESLB (OLAMS)
                  </Link>
                  <span className="mk-local">Guide</span>
                </td>
              </tr>
              <tr>
                <td>
                  <a href="https://www.heslb.go.tz/" target="_blank" rel="noopener noreferrer">HESLB Official Portal ↗</a>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <p className="mk-note">
          Result files are mirrored verbatim (no edits or filters) from{' '}
          <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer">NECTA ↗</a>,{' '}
          <a href="https://matokeo.necta.go.tz/" target="_blank" rel="noopener noreferrer">NECTA Results Portal ↗</a> and the{' '}
          <a href="https://maktaba.tetea.org/results" target="_blank" rel="noopener noreferrer">Maktaba by TETEA archive ↗</a>.
          Also see the <Link href="/results/standard-4">Standard 4</Link> and{' '}
          <Link href="/results/form-2">Form 2</Link> school browsers and{' '}
          <Link href="/schools/results">school CSEE/ACSEE results</Link>.
        </p>
      </div>
    </>
  );
}

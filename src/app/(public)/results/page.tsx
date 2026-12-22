import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, faqJsonLd } from '@/components/seo/JsonLd';
import { RESULT_SECTIONS } from '@/lib/results-archive';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'Exam Results — NECTA SFNA, PSLE, FTNA, QT, CSEE, ACSEE & HESLB',
  description: 'NECTA examination results by year: SFNA Standard 4, PSLE Standard 7, FTNA Form 2, QT, CSEE Form 4, ACSEE Form 6, DSEE, DTE and HESLB loan results.',
  path: '/results',
  languages: { en: '/results?lang=en', sw: '/results?lang=sw', 'x-default': '/results' },
});

const jumpLabels: Record<string, string> = {
  SFNA: 'SFNA Standard 4',
  PSLE: 'PSLE Standard 7',
  FTNA: 'FTNA Form 2',
  QT: 'QT',
  CSEE: 'CSEE Form 4',
  ACSEE: 'ACSEE Form 6',
  DSEE: 'DSEE Diploma in Secondary Education',
  DTE: 'DTE Diploma in Technical Education',
  HESLB: 'HESLB Loan Results',
};

export default function ResultsPage() {
  return (
    <>
      <div className="mk-header">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h1>Exam Results</h1>
        </div>
      </div>

      <div className="mk-box" id="top">
        <JsonLd data={faqJsonLd([
          { question: 'What are NECTA SFNA, PSLE, FTNA, CSEE and ACSEE results?', answer: 'SFNA is Standard Four National Assessment (Darasa la Nne), PSLE is Primary School Leaving Examination (Darasa la Saba), FTNA is Form Two National Assessment (Kidato cha Pili), CSEE is Certificate of Secondary Education (Kidato cha Nne) and ACSEE is Advanced Certificate of Secondary Education (Kidato cha Sita), all published by NECTA in Tanzania.' },
          { question: 'How do I find a school result?', answer: 'Choose an examination and year below, then follow the links through region, district and school (or centre for FTNA, CSEE and ACSEE).' },
          { question: 'Are these official NECTA results?', answer: 'Result pages are mirrored from official NECTA HTML (2025) and the Maktaba by TETEA archive (2023/2024) without altering grades, points or subject entries. Always verify with your school or NECTA for official certificates.' },
        ])} />

        <h4>Jump to:</h4>
        <p>
          {RESULT_SECTIONS.map((s, i) => (
            <span key={s.anchor}>
              {i > 0 ? ', ' : ''}
              <a href={`#${s.anchor}`}>{jumpLabels[s.anchor] || s.heading}</a>
            </span>
          ))}
        </p>
        <hr />

        {RESULT_SECTIONS.map((section) => (
          <section key={section.anchor}>
            <span id={section.anchor} className="block scroll-mt-24" />
            <h3>
              {section.heading}{' '}
              <a style={{ fontSize: 10, fontStyle: 'italic' }} href="#top">(back to top)</a>
            </h3>
            <table style={{ width: '100%' }} border={2}>
              <tbody>
                {section.rows.map((row, i) => (
                  <tr key={`${row.year}-${row.label}-${i}`}>
                    <td>
                      {row.external ? (
                        <a href={row.href} target="_blank" rel="noopener noreferrer">
                          {row.label}
                        </a>
                      ) : (
                        <Link href={row.href}>{row.label}</Link>
                      )}
                      {row.local && <span className="mk-local">Mirrored here</span>}
                    </td>
                  </tr>
                ))}
                {section.anchor === 'HESLB' && (
                  <>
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
                        <a href="https://www.heslb.go.tz/" target="_blank" rel="noopener noreferrer">
                          HESLB Official Portal ↗
                        </a>
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </section>
        ))}

        <p className="mk-note">
          Source: 2025 files mirrored from{' '}
          <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer">NECTA ↗</a>;
          2023/2024 files mirrored from{' '}
          <a href="https://maktaba.tetea.org/results" target="_blank" rel="noopener noreferrer">Maktaba by TETEA ↗</a>.
          Mirrored pages are shown as published. For older years not hosted here, the source archive is linked directly.
          Also see the <Link href="/results/standard-4">Standard 4</Link> and{' '}
          <Link href="/results/form-2">Form 2</Link> school browsers and{' '}
          <Link href="/schools/results">school CSEE/ACSEE results</Link>.
        </p>
      </div>
    </>
  );
}

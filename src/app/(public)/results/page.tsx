import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { cvUi } from '@/lib/cv/locales';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { CvToolNav } from '@/components/cv/CvToolNav';
import { CvAdSlot } from '@/components/cv/CvAdSlot';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, Users } from 'lucide-react';
import { JsonLd, faqJsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Standard 4 & Form 2 Results 2025',
  description: 'Check NECTA Standard 4 and Form 2 results for 2025. Search by region, district, and school.',
  path: '/results',
  languages: { en: '/results?lang=en', sw: '/results?lang=sw', 'x-default': '/results' },
});

const EXAM_YEAR = 2025;

export default async function ResultsPage() {
  const ui = await cvUi('en');

  const [std4Regions, form2Regions] = await Promise.all([
    prisma.nectaResultStandard4.groupBy({
      by: ['regionCode', 'regionName'],
      where: { examYear: EXAM_YEAR },
      _count: { regionCode: true },
      orderBy: { regionName: 'asc' },
    }),
    prisma.nectaResultForm2.groupBy({
      by: ['regionCode', 'regionName'],
      where: { examYear: EXAM_YEAR },
      _count: { regionCode: true },
      orderBy: { regionName: 'asc' },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={faqJsonLd([
        { question: 'What are NECTA Standard 4 and Form 2 results?', answer: 'Standard 4 (Darasa la Nne / SFNA) and Form 2 (Kidato cha Pili / FTNA) are national assessments published by NECTA in Tanzania. This section organises published centre results by region, district and school.' },
        { question: 'How do I find my school results on ZevPdf?', answer: 'Choose either Standard 4 or Form 2, then select your region, district and school. Results are shown only when the published NECTA data has been ingested.' },
        { question: 'Does ZevPdf publish individual student scores?', answer: 'Results shown here come from published NECTA centre results. Always verify official documents with your school or NECTA.' },
      ])} />
      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-brand-dark">NECTA Results 2025</h1>
        <p className="text-gray-600 max-w-2xl">
          Check Standard 4 (Darasa la Nne) and Form 2 (Kidato cha Pili) results for 2025.
          Search by region, district, and school. Free, fast, and official data from NECTA.
        </p>
      </header>

      <section className="rounded-2xl border border-[#ecd8e1] bg-white p-6">
        <h2 className="text-lg font-bold text-brand-dark">Jinsi ya kupata matokeo / How to find results</h2>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-gray-700">
          <li>Chagua aina ya mtihani: <strong>Standard 4 (Darasa la Nne)</strong> au <strong>Form 2 (Kidato cha Pili)</strong>.</li>
          <li>Chagua <strong>Mkoa → Wilaya → Shule</strong> kutoka kwenye orodha iliyo hapa chini.</li>
          <li>Ukikosekana, angalia matokeo rasmi kwenye <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">NECTA Results Portal ↗</a> au soma <a href="/learn" className="font-semibold text-[#5c0632] underline">miongozo yetu ↗</a>.</li>
        </ol>
        <p className="mt-3 text-xs text-gray-500">
          Data inaonyeshwa tu baada ya kuingizwa kutoka chanzo kilichochapishwa na NECTA. Hatuchapishi matokeo ya kukisia.
        </p>
      </section>

      <CvAdSlot format="responsive" />

      <section aria-labelledby="std4-heading">
        <h2 id="std4-heading" className="text-2xl font-bold text-brand-dark mb-4 flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> Standard 4 (Darasa la Nne) Results
        </h2>
        {std4Regions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#dcc3cf] bg-white p-8 text-center text-sm text-gray-500">
            Matokeo ya Standard 4 (SFNA) 2025 bado hayajaingizwa. Tazama <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">NECTA Portal ↗</a> hadi yatakapochapishwa.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {std4Regions.map((r) => (
              <Link
                key={r.regionCode}
                href={`/results/standard-4/${r.regionCode.toLowerCase()}`}
                className="Card group hover:shadow-lg transition-shadow"
              >
                <div className="p-5">
                  <h3 className="font-semibold text-lg">{r.regionName}</h3>
                  <p className="mt-1 text-sm text-gray-500">{r._count.regionCode} schools</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="form2-heading" className="mt-10">
        <h2 id="form2-heading" className="text-2xl font-bold text-brand-dark mb-4 flex items-center gap-2">
          <Users className="h-6 w-6" /> Form 2 (Kidato cha Pili) Results
        </h2>
        {form2Regions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#dcc3cf] bg-white p-8 text-center text-sm text-gray-500">
            Matokeo ya Form 2 (FTNA) 2025 bado hayajaingizwa. Tazama <a href="https://onlinesys.necta.go.tz/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#5c0632] underline">NECTA Portal ↗</a> hadi yatakapochapishwa.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {form2Regions.map((r) => (
              <Link
                key={r.regionCode}
                href={`/results/form-2/${r.regionCode.toLowerCase()}`}
                className="Card group hover:shadow-lg transition-shadow"
              >
                <div className="p-5">
                  <h3 className="font-semibold text-lg">{r.regionName}</h3>
                  <p className="mt-1 text-sm text-gray-500">{r._count.regionCode} schools</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

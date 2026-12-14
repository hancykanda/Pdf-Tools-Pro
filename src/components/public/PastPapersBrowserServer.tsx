import { BookOpen, ChevronLeft, ChevronRight, Download, FileText } from 'lucide-react';
import { PageContainer, PageHeader, Section, Card, Alert } from '@/components/layout/PageShell';

type Paper = {
  id: string;
  level: string;
  subject: string;
  year: number;
  title: string;
  paperFileName: string;
  paperSize: number;
  markingSchemeFileName: string | null;
  markingSchemeSize: number | null;
  downloadCount: number;
};

type Options = { levels: string[]; subjects: string[]; years: number[] };
type Quota = { limit: number; used: number; remaining: number; isGuest: boolean; allowed: boolean };

type PastPapersBrowserServerProps = {
  initialData: {
    options: Options;
    items: Paper[];
    quota: Quota;
    ready: boolean;
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PastPapersBrowserServer({ initialData }: PastPapersBrowserServerProps) {
  const { options, items, quota, ready, page, pageSize, total, totalPages } = initialData;

  const grouped = items.reduce((map, paper) => {
    const bucket = map.get(paper.year) ?? [];
    bucket.push(paper);
    map.set(paper.year, bucket);
    return map;
  }, new Map<number, Paper[]>());

  const groupedSorted = Array.from(grouped.entries()).sort((a, b) => b[0] - a[0]);

  return (
    <PageContainer>
      <Section>
        <PageHeader
          title="Past Papers"
          description="Choose your class and subject below to browse NECTA past papers and marking schemes. 15 papers per page."
          icon={BookOpen}
        />

        {quota && (
          <Card className="p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-gray-600">
              <strong className="text-brand-dark">{quota.remaining} of {quota.limit}</strong> downloads remaining today
              {quota.isGuest && (
                <>
                  {' · '}
                  <a href="/sign-in" className="text-brand-red hover:underline font-medium">Sign in for 10/day</a>
                </>
              )}
            </div>
            {quota.isGuest && (
              <a href="/upgrade" className="text-sm text-brand-red hover:underline font-medium">See plans for more downloads →</a>
            )}
          </Card>
        )}

        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pp-level" className="block text-xs font-semibold text-gray-600 mb-1.5">
                Class <span className="text-brand-red">*</span>
              </label>
              <select id="pp-level" defaultValue="" className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
                <option value="">Select class</option>
                {options.levels.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pp-subject" className="block text-xs font-semibold text-gray-600 mb-1.5">
                Subject <span className="text-brand-red">*</span>
              </label>
              <select id="pp-subject" defaultValue="" className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
                <option value="">Select subject</option>
                {options.subjects.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pp-year" className="block text-xs font-semibold text-gray-600 mb-1.5">Exam year (optional)</label>
              <select id="pp-year" defaultValue="" className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
                <option value="">All years</option>
                {options.years.map((value) => <option key={value} value={String(value)}>{value}</option>)}
              </select>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-3">Choose at least a class and a subject to load papers.</p>
        </Card>

        {!ready ? (
          <Card className="p-10 text-center">
            <Search className="w-8 h-8 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600 font-medium">Select a class and subject to see past papers</p>
            <p className="text-sm text-gray-500 mt-1">Papers are only shown after you choose both filters above.</p>
          </Card>
        ) : groupedSorted.length === 0 ? (
          <Card className="p-10 text-center">
            <Search className="w-8 h-8 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600 font-medium">No past papers found</p>
            <p className="text-sm text-gray-500 mt-1">Try a different class, subject or year.</p>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-500">
                {total} paper{total === 1 ? '' : 's'} found · Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-1">
                <button type="button" data-action="prev-page" disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                <button type="button" data-action="next-page" disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            {groupedSorted.map(([yearValue, papers]) => (
              <div key={yearValue}>
                <h2 className="text-lg font-bold text-brand-dark mb-3">{yearValue} Exams</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {papers.map((paper) => (
                    <Card key={paper.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-brand-red/10 text-brand-red shrink-0"><FileText className="w-5 h-5" /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-gray-900 leading-snug">{paper.title}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">{paper.level} · {paper.subject} · {paper.year} · {formatSize(paper.paperSize)}</p>
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button type="button" data-action="download" data-paper-id={paper.id} data-file="paper"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90 transition-colors">
                              <Download className="w-3.5 h-3.5" />
                              Download paper
                            </button>
                            {paper.markingSchemeFileName && (
                              <button type="button" data-action="download" data-paper-id={paper.id} data-file="scheme"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-brand-red text-brand-red text-xs font-semibold rounded-lg hover:bg-brand-red/5 transition-colors">
                                <Download className="w-3.5 h-3.5" />
                                Marking scheme
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex justify-center pt-2">
              <button type="button" data-action="next-page" disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-4 py-2 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 disabled:opacity-40 disabled:cursor-not-allowed">
                Next page <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Section>
    </PageContainer>
  );
}

// Need to import Search icon
import { Search } from 'lucide-react';
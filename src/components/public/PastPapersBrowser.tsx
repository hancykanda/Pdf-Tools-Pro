'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronLeft, ChevronRight, Download, FileText, Loader2, Search } from 'lucide-react';
import { PageContainer, PageHeader, Section, Card, Alert } from '@/components/layout/PageShell';
import type { PastPapersInitial } from '@/lib/publicInitialData';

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
type ResponseData = {
  options: Options;
  items: Paper[];
  quota: Quota;
  ready: boolean;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PastPapersBrowser({ initialData }: { initialData?: PastPapersInitial }) {
  const [options, setOptions] = useState<Options>(initialData?.options ?? { levels: [], subjects: [], years: [] });
  const [items, setItems] = useState<Paper[]>(initialData?.items ?? []);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [level, setLevel] = useState<string>(initialData?.level ?? '');
  const [subject, setSubject] = useState<string>(initialData?.subject ?? '');
  const [year, setYear] = useState('');
  const [page, setPage] = useState<number>(initialData?.page ?? 1);
  const [totalPages, setTotalPages] = useState<number>(initialData?.totalPages ?? 1);
  const [total, setTotal] = useState<number>(initialData?.total ?? 0);
  const [ready, setReady] = useState<boolean>(initialData?.ready ?? false);
  // Server-provided items are already ready — don't start in a loading state.
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  const load = useCallback(async (next: { level: string; subject: string; year: string; page: number }) => {
    const params = new URLSearchParams();
    if (next.level) params.set('level', next.level);
    if (next.subject) params.set('subject', next.subject);
    if (next.year) params.set('year', next.year);
    params.set('page', String(next.page));
    setLoading(true);
    try {
      const res = await fetch(`/api/public/past-papers?${params.toString()}`);
      const data = (await res.json()) as ResponseData & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to load past papers');
      setOptions(data.options ?? { levels: [], subjects: [], years: [] });
      setItems(data.items ?? []);
      setQuota(data.quota ?? null);
      setReady(data.ready ?? false);
      setPage(data.page ?? 1);
      setTotalPages(data.totalPages ?? 1);
      setTotal(data.total ?? 0);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load past papers');
    } finally {
      setLoading(false);
    }
  }, []);



  function change(next: Partial<{ level: string; subject: string; year: string }>) {
    const merged = { level, subject, year, ...next };
    if (next.level !== undefined) {
      merged.subject = '';
      merged.year = '';
    }
    if (next.subject !== undefined) merged.year = '';
    setLevel(merged.level);
    setSubject(merged.subject);
    setYear(merged.year);
    void load({ ...merged, page: 1 });
  }

  function gotoPage(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages) return;
    void load({ level, subject, year, page: nextPage });
    // Scroll results into view.
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const grouped = useMemo(() => {
    const map = new Map<number, Paper[]>();
    for (const paper of items) {
      const bucket = map.get(paper.year) ?? [];
      bucket.push(paper);
      map.set(paper.year, bucket);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [items]);

  async function download(paper: Paper, file: 'paper' | 'scheme') {
    setDownloading(`${paper.id}-${file}`);
    setError('');
    try {
      const params = new URLSearchParams({ id: paper.id, file });
      const check = await fetch(`/api/public/past-papers/download?${params.toString()}`, { method: 'HEAD' });
      if (!check.ok) {
        const data = (await check.json().catch(() => ({}))) as { error?: string; quota?: Quota };
        if (data.quota) setQuota(data.quota);
        throw new Error(data.error || 'Download failed');
      }
      const anchor = document.createElement('a');
      anchor.href = `/api/public/past-papers/download?${params.toString()}`;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(null);
    }
  }

  return (
    <PageContainer>
      <Section>
        <PageHeader
          title="Past Papers"
          description="Choose your class and subject below to browse NECT A past papers and marking schemes. 15 papers per page."
          icon={BookOpen}
        />

        {error && (
          <div className="mb-4">
            <Alert type="error">{error}</Alert>
          </div>
        )}

        {quota && (
          <Card className="p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-gray-600">
              <strong className="text-brand-dark">{quota.remaining} of {quota.limit}</strong> downloads remaining today
              {quota.isGuest && (
                <>
                  {' · '}
                  <Link href="/sign-in" className="text-brand-red hover:underline font-medium">Sign in for 10/day</Link>
                </>
              )}
            </div>
            {quota.isGuest && (
              <Link href="/upgrade" className="inline-flex min-h-[44px] items-center text-sm text-brand-red hover:underline font-medium">See plans for more downloads →</Link>
            )}
          </Card>
        )}

        <Card className="p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pp-level" className="block text-xs font-semibold text-gray-600 mb-1.5">
                Class <span className="text-brand-red">*</span>
              </label>
              <select id="pp-level" value={level} onChange={(e) => change({ level: e.target.value })}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
                <option value="">Select class</option>
                {options.levels.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pp-subject" className="block text-xs font-semibold text-gray-600 mb-1.5">
                Subject <span className="text-brand-red">*</span>
              </label>
              <select id="pp-subject" value={subject} onChange={(e) => change({ subject: e.target.value })}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
                <option value="">Select subject</option>
                {options.subjects.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pp-year" className="block text-xs font-semibold text-gray-600 mb-1.5">Exam year (optional)</label>
              <select id="pp-year" value={year} onChange={(e) => change({ year: e.target.value })}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 focus:border-brand-red focus:outline-none focus:ring-1 focus:ring-brand-red">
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
        ) : loading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading past papers…
          </div>
        ) : grouped.length === 0 ? (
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
                <button type="button" onClick={() => gotoPage(page - 1)} disabled={page <= 1}
                  className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                <button type="button" onClick={() => gotoPage(page + 1)} disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            {grouped.map(([yearValue, papers]) => (
              <div key={yearValue}>
                <h2 className="text-lg font-bold text-brand-dark mb-3">{yearValue} Exams</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {papers.map((paper) => (
                    <Card key={paper.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-brand-red/10 text-brand-red shrink-0"><FileText className="w-5 h-5" /></div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-gray-900 leading-snug break-words">{paper.title}</h3>
                          <p className="text-xs text-gray-500 mt-0.5 break-words">{paper.level} · {paper.subject} · {paper.year} · {formatSize(paper.paperSize)}</p>
                          <div className="flex flex-wrap gap-2 mt-3">
                            <button type="button" onClick={() => download(paper, 'paper')} disabled={downloading !== null}
                              className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2.5 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90 disabled:opacity-50 transition-colors">
                              {downloading === `${paper.id}-paper` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                              Download paper
                            </button>
                            {paper.markingSchemeFileName && (
                              <button type="button" onClick={() => download(paper, 'scheme')} disabled={downloading !== null}
                                className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2.5 border border-brand-red text-brand-red text-xs font-semibold rounded-lg hover:bg-brand-red/5 disabled:opacity-50 transition-colors">
                                {downloading === `${paper.id}-scheme` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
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
              <button type="button" onClick={() => gotoPage(page + 1)} disabled={page >= totalPages}
                className="inline-flex min-h-[44px] items-center gap-1 px-4 py-2.5 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 disabled:opacity-40 disabled:cursor-not-allowed">
                Next page <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </Section>
    </PageContainer>
  );
}

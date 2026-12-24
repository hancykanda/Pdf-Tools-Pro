'use client';

import { useCallback, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Download, FileText, Loader2, Search } from 'lucide-react';
import { PageContainer, PageHeader, Section, Card, Alert } from '@/components/layout/PageShell';
import type { ResourcesInitial } from '@/lib/publicInitialData';

type Resource = {
  id: string;
  title: string;
  category: string;
  level: string;
  subject: string;
  medium: string;
  fileName: string;
  fileSize: number;
  downloadCount: number;
  createdAt: string;
  hasText: boolean;
  isExternal: boolean;
};

type Options = { categories: string[]; levels: string[]; subjects: string[]; mediums: string[] };
type ResponseData = { options: Options; items: Resource[]; total: number; page: number; totalPages: number; pageSize: number };

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function label(text: string): string {
  const map: Record<string, string> = {
    book: 'TIE Book', note: 'Study Notes', reading: 'Literature Reading',
    primary: 'Primary', 'form1-4': 'Form 1-4', 'form5-6': 'Form 5-6',
    english: 'English medium', swahili: 'Swahili medium', unknown: 'Unspecified',
  };
  return map[text] ?? text.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ResourcesBrowser({ defaultCategory = '', title = 'Resources', analysisMode = false, hideTypeFilter = false, initialData }: { defaultCategory?: string; title?: string; analysisMode?: boolean; hideTypeFilter?: boolean; initialData?: ResourcesInitial }) {
  const [options, setOptions] = useState<Options>(initialData?.options ?? { categories: [], levels: [], subjects: [], mediums: [] });
  const [items, setItems] = useState<Resource[]>(initialData?.items ?? []);
  const [category, setCategory] = useState(defaultCategory);
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const [medium, setMedium] = useState('');
  const [page, setPage] = useState<number>(initialData?.page ?? 1);
  const [totalPages, setTotalPages] = useState<number>(initialData?.totalPages ?? 1);
  const [total, setTotal] = useState<number>(initialData?.total ?? 0);
  // initialData is already resolved on the server — show it immediately.
  // Starting in a loading state here used to leave "Loading resources…"
  // forever until the visitor changed a filter.
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState('');

  const load = useCallback(async (next: { category: string; level: string; subject: string; medium: string; page: number }) => {
    const params = new URLSearchParams();
    if (next.category) params.set('category', next.category);
    if (next.level) params.set('level', next.level);
    if (next.subject) params.set('subject', next.subject);
    if (next.medium) params.set('medium', next.medium);
    params.set('page', String(next.page));
    setLoading(true);
    try {
      const res = await fetch(`/api/public/resources?${params.toString()}`);
      const data = (await res.json()) as ResponseData & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to load resources');
      setOptions(data.options ?? { categories: [], levels: [], subjects: [], mediums: [] });
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
      setPage(data.page ?? 1);
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load resources');
    } finally {
      setLoading(false);
    }
  }, []);



  function change(next: Partial<{ category: string; level: string; subject: string; medium: string }>) {
    const merged = { category, level, subject, medium, ...next };
    setCategory(merged.category); setLevel(merged.level); setSubject(merged.subject); setMedium(merged.medium);
    void load({ ...merged, page: 1 });
  }

  function goto(next: number) {
    if (next < 1 || next > totalPages) return;
    void load({ category, level, subject, medium, page: next });
  }

  return (
    <PageContainer>
      <Section>
        <PageHeader title={title} description={analysisMode ? 'Books Analysis — detailed analyses of plays, novels and poetry. Filter by type, class and subject, and read online.' : 'Free study materials: TIE books, notes and literature readings. Filter by level, subject and medium.'} icon={BookOpen} />
        {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}

        <Card className="p-4 mb-6">
          <div className={`grid grid-cols-1 ${hideTypeFilter ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3`}>
            {!hideTypeFilter && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Type</label>
              <select value={category} onChange={(e) => change({ category: e.target.value })} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm">
                <option value="">All types</option>
                {options.categories.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Level</label>
              <select value={level} onChange={(e) => change({ level: e.target.value })} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm">
                <option value="">All levels</option>
                {options.levels.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">{analysisMode ? 'Type (Play / Novel / Poetry)' : 'Subject'}</label>
              <select value={subject} onChange={(e) => change({ subject: e.target.value })} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm">
                <option value="">All subjects</option>
                {options.subjects.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Medium</label>
              <select value={medium} onChange={(e) => change({ medium: e.target.value })} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm">
                <option value="">All media</option>
                {options.mediums.map((v) => <option key={v} value={v}>{label(v)}</option>)}
              </select>
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-500"><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Loading resources…</div>
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <Search className="w-8 h-8 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600 font-medium">No resources found</p>
            <p className="text-sm text-gray-500 mt-1">Resources will appear here once imported. Try a different filter.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-500">{total} resource{total === 1 ? '' : 's'} · Page {page} of {totalPages}</p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => goto(page - 1)} disabled={page <= 1} className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"><ChevronLeft className="w-4 h-4" /> Previous</button>
                <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                <button type="button" onClick={() => goto(page + 1)} disabled={page >= totalPages} className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40">Next <ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {items.map((r) => (
                <Card key={r.id} className="p-4 flex flex-col">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="p-2 rounded-lg bg-brand-red/10 text-brand-red shrink-0"><FileText className="w-5 h-5" /></div>
                    <div className="min-w-0">
                      <h3 className="font-semibold leading-snug text-sm break-words">
                        <a href={`/notes/${r.id}`} className="inline-block py-3 break-words hover:text-brand-red hover:underline">{r.title}</a>
                      </h3>
                      <p className="text-xs text-gray-500 mt-1 break-words">{label(r.category)} · {label(r.level)} · {r.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5 break-words">{label(r.medium)} · {formatSize(r.fileSize)} · {r.downloadCount} downloads</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {r.hasText ? (
                      <a href={`/notes/${r.id}`} className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2.5 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90">
                        <BookOpen className="w-3.5 h-3.5" /> Read on ZevPdf
                      </a>
                    ) : (
                      <a href={`/api/public/resources/download?id=${r.id}`} target="_blank" rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2.5 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90">
                        <Download className="w-3.5 h-3.5" /> Download PDF
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Section>
    </PageContainer>
  );
}

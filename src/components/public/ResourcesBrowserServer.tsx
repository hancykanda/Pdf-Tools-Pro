import { BookOpen, ChevronLeft, ChevronRight, Download, FileText, Search } from 'lucide-react';
import { PageContainer, PageHeader, Section, Card, Alert } from '@/components/layout/PageShell';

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

interface ResourcesBrowserServerProps {
  initialData: ResponseData;
  defaultCategory?: string;
  title?: string;
  analysisMode?: boolean;
  hideTypeFilter?: boolean;
}

export function ResourcesBrowserServer({
  initialData,
  defaultCategory = '',
  title = 'Resources',
  analysisMode = false,
  hideTypeFilter = false,
}: ResourcesBrowserServerProps) {
  const { options, items, total, page, totalPages, pageSize } = initialData;

  return (
    <PageContainer>
      <Section>
        <PageHeader
          title={title}
          description={
            analysisMode
              ? 'Uchambuzi wa Vitabu — detailed analyses of plays, novels and poetry. Filter by type, class and subject, and read online.'
              : 'Free study materials: TIE books, notes and literature readings. Filter by level, subject and medium.'
          }
          icon={BookOpen}
        />

        <Card className="p-4 mb-6">
          <div className={`grid grid-cols-1 ${hideTypeFilter ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3`}>
            {!hideTypeFilter && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Type</label>
                <select
                  defaultValue={defaultCategory}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                  data-filter="category"
                >
                  <option value="">All types</option>
                  {options.categories.map((v) => (
                    <option key={v} value={v}>{label(v)}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Level</label>
              <select
                defaultValue=""
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                data-filter="level"
              >
                <option value="">All levels</option>
                {options.levels.map((v) => (
                  <option key={v} value={v}>{label(v)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                {analysisMode ? 'Type (Play / Novel / Poetry)' : 'Subject'}
              </label>
              <select
                defaultValue=""
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                data-filter="subject"
              >
                <option value="">All subjects</option>
                {options.subjects.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Medium</label>
              <select
                defaultValue=""
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                data-filter="medium"
              >
                <option value="">All media</option>
                {options.mediums.map((v) => (
                  <option key={v} value={v}>{label(v)}</option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {items.length === 0 ? (
          <Card className="p-10 text-center">
            <Search className="w-8 h-8 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-600 font-medium">No resources found</p>
            <p className="text-sm text-gray-500 mt-1">Resources will appear here once imported. Try a different filter.</p>
          </Card>
        ) : (
          <div className="space-y-4" data-resources-browser data-page-size={pageSize}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-500">{total} resource{total === 1 ? '' : 's'} · Page {page} of {totalPages}</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-page={page - 1}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="px-3 text-sm text-gray-600">{page} / {totalPages}</span>
                <button
                  type="button"
                  data-page={page + 1}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3" data-resources-list>
              {items.map((r) => (
                <Card key={r.id} className="p-4 flex flex-col">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="p-2 rounded-lg bg-brand-red/10 text-brand-red shrink-0"><FileText className="w-5 h-5" /></div>
                    <div className="min-w-0">
                      <h3 className="font-semibold leading-snug text-sm">
                        <a href={`/notes/${r.id}`} className="hover:text-brand-red hover:underline">{r.title}</a>
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">{label(r.category)} · {label(r.level)} · {r.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{label(r.medium)} · {formatSize(r.fileSize)} · {r.downloadCount} downloads</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {r.hasText ? (
                      <a
                        href={`/notes/${r.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Read on ZevPdf
                      </a>
                    ) : (
                      <a
                        href={`/api/public/resources/download?id=${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-brand-red text-white text-xs font-semibold rounded-lg hover:bg-brand-red/90"
                      >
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
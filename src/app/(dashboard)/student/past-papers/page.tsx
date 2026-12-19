'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileCheck2,
  Loader2,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PageContainer, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';

type PastPaper = {
  id: string;
  level: string;
  subject: string;
  year: number;
  title: string;
  paperFileName: string;
  paperSize: number;
  markingSchemeFileName: string | null;
  paperDownloadUrl: string;
  markingSchemeDownloadUrl: string | null;
  downloadCount: number;
  canManage?: boolean;
};

const LEVELS = ['Std 7', 'Form 2', 'Form 4', 'Form 6'];

function formatSize(bytes: number) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PastPapersPage() {
  const [items, setItems] = useState<PastPaper[]>([]);
  const [canUpload, setCanUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');

  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [meta, setMeta] = useState({ level: '', subject: '', year: '', title: '' });
  const [paperFile, setPaperFile] = useState<File | null>(null);
  const [schemeFile, setSchemeFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (level) qs.set('level', level);
      if (subject) qs.set('subject', subject);
      if (year) qs.set('year', year);
      const res = await fetch(`/api/student/past-papers?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load past papers');
      setItems(Array.isArray(data.items) ? data.items : []);
      setCanUpload(Boolean(data.canUpload));
      setError('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load past papers');
    } finally {
      setLoading(false);
    }
  }, [level, subject, year]);

  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  const subjects = useMemo(
    () => Array.from(new Set(items.map((i) => i.subject).filter(Boolean))).sort(),
    [items],
  );
  const years = useMemo(
    () => Array.from(new Set(items.map((i) => i.year).filter(Boolean))).sort((a, b) => b - a),
    [items],
  );

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      `${item.title} ${item.subject} ${item.level} ${item.year}`.toLowerCase().includes(needle),
    );
  }, [items, search]);

  const submitUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!paperFile || !meta.level || !meta.subject || !/^\d{4}$/.test(meta.year)) {
      setError('Paper file, level, subject and a 4-digit year are required.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('paper', paperFile);
      if (schemeFile) form.append('markingScheme', schemeFile);
      form.append('level', meta.level);
      form.append('subject', meta.subject);
      form.append('year', meta.year);
      form.append('title', meta.title);

      const res = await fetch('/api/student/past-papers', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setMeta({ level: '', subject: '', year: '', title: '' });
      setPaperFile(null);
      setSchemeFile(null);
      setShowUpload(false);
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this past paper and its marking scheme?')) return;
    try {
      const res = await fetch(`/api/student/past-papers?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="NECTA Past Papers"
        description="Browse past papers by level, subject and year, with marking schemes."
        icon={BookOpen}
      />

      {error && (
        <div className="mb-4">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      <Card className="p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search papers…"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-red"
            />
          </div>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
          >
            <option value="">All levels</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
          >
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        {canUpload && (
          <div className="mt-3 flex justify-end">
            <ActionButton onClick={() => setShowUpload((v) => !v)}>
              {showUpload ? <X className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              {showUpload ? 'Cancel' : 'Upload paper'}
            </ActionButton>
          </div>
        )}
      </Card>

      {showUpload && canUpload && (
        <Card className="p-5 mb-5">
          <form onSubmit={submitUpload} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={meta.title}
              onChange={(e) => setMeta({ ...meta, title: e.target.value })}
              placeholder="Title (optional)"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <input
              value={meta.subject}
              onChange={(e) => setMeta({ ...meta, subject: e.target.value })}
              placeholder="Subject (e.g. Geography)"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <select
              value={meta.level}
              onChange={(e) => setMeta({ ...meta, level: e.target.value })}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white"
            >
              <option value="">Select level</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <input
              value={meta.year}
              onChange={(e) => setMeta({ ...meta, year: e.target.value })}
              placeholder="Year (e.g. 2024)"
              inputMode="numeric"
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm"
            />
            <label className="text-sm text-gray-600">
              Paper (PDF)
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPaperFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm"
              />
            </label>
            <label className="text-sm text-gray-600">
              Marking scheme (PDF, optional)
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setSchemeFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm"
              />
            </label>
            <div className="sm:col-span-2">
              <ActionButton type="submit" disabled={uploading}>
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {uploading ? 'Uploading…' : 'Publish paper'}
              </ActionButton>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500 p-4">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading past papers…
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-8 text-center">
          <BookOpen className="w-8 h-8 mx-auto text-gray-300" />
          <p className="mt-2 text-sm text-gray-600">No past papers match your filters yet.</p>
          {canUpload && <p className="text-xs text-gray-500 mt-1">Upload the first one above.</p>}
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((paper) => (
            <Card key={paper.id} className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-brand-dark truncate">{paper.title}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {paper.level}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                      {paper.subject}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                      {paper.year}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {paper.paperFileName}
                    {paper.paperSize ? ` · ${formatSize(paper.paperSize)}` : ''}
                    {paper.markingSchemeDownloadUrl ? ' · marking scheme included' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={paper.paperDownloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-brand-red text-white hover:bg-red-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Paper
                  </a>
                  {paper.markingSchemeDownloadUrl && (
                    <a
                      href={paper.markingSchemeDownloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" /> Marking scheme
                    </a>
                  )}
                  {paper.canManage && (
                    <button
                      onClick={() => remove(paper.id)}
                      title="Delete"
                      className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-gray-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Merge,
  Upload,
  X,
} from 'lucide-react';
import { ToolAlert, ToolPrimaryButton, ToolSecondaryButton, ToolUploadZone } from '@/components/layout';
import type { PortalInfo } from './types';

const MAX_FILES = 15;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const ACCEPT_ATTR = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

const EN: Record<string, string> = {
  addTitle: 'Drop your documents here',
  addHint: 'or click to choose PDF, JPG or PNG files (up to 15 files, 50 MB total)',
  orderHeading: 'Order in the merged PDF',
  moveUp: 'Move up',
  moveDown: 'Move down',
  remove: 'Remove',
  clearAll: 'Clear all',
  compressLabel: 'Compress to fit the portal limit',
  compressHint: 'Downscales scanned pages to about 1400 px wide and trims PDF overhead.',
  mergeBtn: 'Merge into one PDF',
  merging: 'Merging…',
  filesLabel: '{count} file(s)',
  totalLabel: 'Total size',
  resultTitle: 'Application PDF ready',
  fitsNote: '{size} — within the {portal} guideline of {limit} MB.',
  overNote: '{size} is over the {portal} guideline of {limit} MB. Turn on compression and retry.',
  retryCompress: 'Retry with compression',
  startOver: 'Start over',
  docxError: '{name} is a Word document. Convert it to PDF with our free Word to PDF tool first, then add it back.',
  unsupported: 'Only PDF, JPG and PNG files can be merged. Word (DOCX) files must be converted to PDF first.',
  tooMany: 'A maximum of {max} files can be merged at once.',
  tooLarge: 'The combined files exceed the {max} MB limit.',
  errorGeneric: 'The merge failed — please check the files and try again.',
  privacy: 'Files are processed in memory and are not stored after you download the result.',
  portalHeading: 'Portal',
};

function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

interface DocItem {
  id: string;
  file: File;
}

let idCounter = 0;
const nextId = () => `doc-${Date.now()}-${idCounter++}`;

function classify(file: File): 'pdf' | 'image' | 'docx' | 'other' {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return 'pdf';
  if (/\.(docx?|odt)$/.test(name) || file.type.includes('wordprocessing') || file.type.includes('msword')) return 'docx';
  if (/^image\//.test(file.type) || /\.(jpe?g|png)$/.test(name)) return 'image';
  return 'other';
}

export default function DocumentOrganizer({
  country,
  portal,
  ui = {},
}: {
  country: string;
  portal: PortalInfo;
  ui?: Record<string, string>;
}) {
  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      const template = ui[key] ?? EN[key] ?? key;
      return vars ? fmt(template, vars) : template;
    },
    [ui],
  );

  const [items, setItems] = useState<DocItem[]>([]);
  const [compress, setCompress] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docxError, setDocxError] = useState<string | null>(null);
  const [result, setResult] = useState<{ size: number; over: boolean } | null>(null);
  const resultUrlRef = useRef<string | null>(null);

  const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0);

  const clearAll = () => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = null;
    setItems([]);
    setResult(null);
    setError(null);
    setDocxError(null);
  };

  const handleFiles = useCallback(
    (selected: FileList | null) => {
      if (!selected || selected.length === 0) return;
      const picked = Array.from(selected);
      const docx = picked.find((f) => classify(f) === 'docx');
      if (docx) {
        setDocxError(fmt(t('docxError'), { name: docx.name }));
      }
      const accepted = picked.filter((f) => {
        const kind = classify(f);
        return kind === 'pdf' || kind === 'image';
      });
      if (accepted.length > 0) {
        setError(null);
        setResult(null);
        setItems((prev) => [...prev, ...accepted.map((file) => ({ id: nextId(), file }))]);
      }
      const rejected = picked.filter((f) => classify(f) === 'other').length;
      if (rejected > 0 && accepted.length === 0 && !docx) {
        setError(t('unsupported'));
      }
    },
    [t],
  );

  const removeItem = (id: string) => setItems((prev) => prev.filter((item) => item.id !== id));

  const moveItem = (index: number, delta: number) => {
    setItems((prev) => {
      const to = index + delta;
      if (to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const validate = (): string | null => {
    if (items.length === 0) return t('unsupported');
    if (items.length > MAX_FILES) return fmt(t('tooMany'), { max: MAX_FILES });
    if (totalBytes > MAX_TOTAL_BYTES) return fmt(t('tooLarge'), { max: 50 });
    return null;
  };

  const runMerge = async (compressOverride?: boolean) => {
    const useCompress = compressOverride ?? compress;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const formData = new FormData();
      // Appended in list order; the API keeps that page order.
      items.forEach((item) => formData.append('files', item.file));
      formData.append('compress', String(useCompress));
      formData.append('country', country);

      const res = await fetch('/api/cv/organizer', { method: 'POST', body: formData });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.docx) setDocxError(data.error || t('unsupported'));
        throw new Error(data.error || t('errorGeneric'));
      }

      const size = Number(res.headers.get('X-Pdf-Size') ?? 0) || undefined;
      const over = res.headers.get('X-Over-Limit') === 'true';
      const blob = await res.blob();
      const bytes = size ?? blob.size;

      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;

      // Auto-download the merged application PDF.
      const link = document.createElement('a');
      link.href = url;
      link.download = `application-package-${country}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setResult({ size: bytes, over });
    } catch (err: unknown) {
      if (!(err instanceof Error) || err.message) {
        setError(err instanceof Error ? err.message : t('errorGeneric'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-[#ecd8e1] bg-white p-5 sm:p-7">
      <h2 className="font-display text-lg font-bold text-[#2a0a1a]">{t('orderHeading')}</h2>

      <div className="mt-4 space-y-3">
        {items.map((item, index) => {
          const Icon = classify(item.file) === 'pdf' ? FileText : ImageIcon;
          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-2xl border border-[#ecd8e1] bg-[#fdfafb] px-4 py-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fbf2f5] text-xs font-bold text-[#5c0632] tabular-nums">
                {index + 1}
              </span>
              <Icon className="h-4 w-4 shrink-0 text-[#5c0632]" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#2a0a1a]" title={item.file.name}>
                {item.file.name}
              </span>
              <span className="hidden shrink-0 text-xs text-[#6d4b5c] tabular-nums sm:block">
                {formatBytes(item.file.size)}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(index, -1)}
                  disabled={index === 0 || busy}
                  aria-label={t('moveUp')}
                  title={t('moveUp')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-[#fbf2f5] hover:text-[#5c0632] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 1)}
                  disabled={index === items.length - 1 || busy}
                  aria-label={t('moveDown')}
                  title={t('moveDown')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-[#fbf2f5] hover:text-[#5c0632] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  disabled={busy}
                  aria-label={t('remove')}
                  title={t('remove')}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4">
        {items.length > 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 text-sm text-[#6d4b5c]">
              <span>{fmt(t('filesLabel'), { count: items.length })}</span>
              <span>
                {t('totalLabel')}: <strong className="text-[#2a0a1a] tabular-nums">{formatBytes(totalBytes)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={clearAll}
              disabled={busy}
              className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-red-500 hover:text-red-700 cursor-pointer disabled:opacity-40"
            >
              {t('clearAll')}
            </button>
          </div>
        ) : null}
        <div className="mt-4">
          <ToolUploadZone
            icon={Upload}
            title={t('addTitle')}
            subtitle={t('addHint')}
            accept={ACCEPT_ATTR}
            multiple
            onFiles={handleFiles}
          />
        </div>
      </div>

      <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#fbf2f5] px-4 py-3">
        <input
          id="cv-org-compress"
          type="checkbox"
          checked={compress}
          onChange={(e) => setCompress(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[#5c0632]"
        />
        <label htmlFor="cv-org-compress" className="cursor-pointer">
          <span className="block text-sm font-semibold text-[#2a0a1a]">{t('compressLabel')}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-[#6d4b5c]">{t('compressHint')}</span>
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <ToolPrimaryButton onClick={() => runMerge()} disabled={items.length === 0} loading={busy}>
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              <span>{t('merging')}</span>
            </>
          ) : (
            <>
              <Merge className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('mergeBtn')}</span>
            </>
          )}
        </ToolPrimaryButton>
        <span className="text-xs text-[#6d4b5c]">
          {t('portalHeading')}: {portal.name} ≈ {portal.maxUploadMb} MB
        </span>
      </div>

      {result && (
        <div className="mt-4">
          <ToolAlert type={result.over ? 'error' : 'success'}>
            {result.over ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="flex-1">
              <strong className="font-semibold">{t('resultTitle')}:</strong>{' '}
              {fmt(result.over ? t('overNote') : t('fitsNote'), {
                size: formatBytes(result.size),
                limit: portal.maxUploadMb,
                portal: portal.name,
              })}
            </span>
            {result.over && !compress && (
              <button
                type="button"
                onClick={() => runMerge(true)}
                className="inline-flex min-h-11 shrink-0 items-center px-1 text-xs font-bold underline cursor-pointer"
              >
                {t('retryCompress')}
              </button>
            )}
          </ToolAlert>
        </div>
      )}

      {docxError && (
        <div className="mt-4">
          <ToolAlert type="error">
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {docxError}{' '}
              <Link href="/tools/word-to-pdf" className="font-bold underline">
                Word to PDF →
              </Link>
            </span>
          </ToolAlert>
        </div>
      )}
      {error && (
        <div className="mt-4">
          <ToolAlert type="error">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </ToolAlert>
        </div>
      )}

      {items.length > 0 && result && (
        <div className="mt-3">
          <ToolSecondaryButton onClick={clearAll}>
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('startOver')}</span>
          </ToolSecondaryButton>
        </div>
      )}

      <p className="mt-5 text-xs leading-relaxed text-[#6d4b5c]">{t('privacy')}</p>
      <p className="mt-2 text-[11px] leading-relaxed text-[#6d4b5c]/80">{portal.note}</p>
    </div>
  );
}

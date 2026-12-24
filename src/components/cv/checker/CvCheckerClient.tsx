'use client';

import { useCallback, useId, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  FileUp,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import type { CvCheckItem, CvChecklist, CvCheckResult, CvCheckStatus } from '@/lib/cv-checker/engine';

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const ACCEPTED_EXT = /\.(pdf|docx|txt)$/i;

type InputMode = 'upload' | 'paste';

interface PickedFile {
  name: string;
  size: number;
  base64: string;
}

interface CvCheckerClientProps {
  country: CvCountry;
  locale: CvLocale;
  checklist: CvChecklist;
  builderUrl: string;
  letterUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function scoreTone(score: number): {
  stroke: string;
  text: string;
  bg: string;
  ring: string;
} {
  if (score >= 80) {
    return { stroke: '#059669', text: 'text-emerald-700', bg: 'bg-emerald-50', ring: 'ring-emerald-200' };
  }
  if (score >= 60) {
    return { stroke: '#d97706', text: 'text-amber-700', bg: 'bg-amber-50', ring: 'ring-amber-200' };
  }
  return { stroke: '#e11d48', text: 'text-rose-700', bg: 'bg-rose-50', ring: 'ring-rose-200' };
}

const STATUS_META: Record<
  CvCheckStatus,
  { icon: typeof CheckCircle2; badge: string; card: string; iconColor: string }
> = {
  pass: {
    icon: CheckCircle2,
    badge: 'bg-emerald-100 text-emerald-800',
    card: 'border-emerald-100 bg-emerald-50/40',
    iconColor: 'text-emerald-600',
  },
  warn: {
    icon: AlertTriangle,
    badge: 'bg-amber-100 text-amber-900',
    card: 'border-amber-100 bg-amber-50/40',
    iconColor: 'text-amber-600',
  },
  fail: {
    icon: XCircle,
    badge: 'bg-rose-100 text-rose-800',
    card: 'border-rose-100 bg-rose-50/40',
    iconColor: 'text-rose-600',
  },
};

export default function CvCheckerClient({
  country,
  locale,
  checklist,
  builderUrl,
  letterUrl,
}: CvCheckerClientProps) {
  const t = useCallback((key: string) => checklist.ui?.[key] ?? key, [checklist.ui]);

  const [mode, setMode] = useState<InputMode>('upload');
  const [file, setFile] = useState<PickedFile | null>(null);
  const [text, setText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CvCheckResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const textareaId = useId();

  const resetAll = useCallback(() => {
    setResult(null);
    setError(null);
    setFile(null);
    setText('');
    setMode('upload');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const pickFile = useCallback(
    (candidate: File | null | undefined) => {
      if (!candidate) return;
      setError(null);
      setResult(null);
      if (!ACCEPTED_EXT.test(candidate.name)) {
        setError(t('unsupportedFile'));
        setFile(null);
        return;
      }
      if (candidate.size > MAX_FILE_BYTES) {
        setError(t('fileTooLarge'));
        setFile(null);
        return;
      }
      if (candidate.size === 0) {
        setError(t('emptyFileError'));
        setFile(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const raw = typeof reader.result === 'string' ? reader.result : '';
        const comma = raw.indexOf(',');
        const base64 = comma >= 0 ? raw.slice(comma + 1) : raw;
        if (!base64) {
          setError(t('emptyFileError'));
          return;
        }
        setFile({ name: candidate.name, size: candidate.size, base64 });
      };
      reader.onerror = () => {
        setError(t('errorGeneric'));
        setFile(null);
      };
      reader.readAsDataURL(candidate);
    },
    [t],
  );

  const removeFile = useCallback(() => {
    setFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleSubmit = useCallback(async () => {
    setError(null);
    const trimmed = text.trim();
    if (mode === 'upload' && !file) {
      setError(t('emptyInput'));
      return;
    }
    if (mode === 'paste' && trimmed.length === 0) {
      setError(t('emptyInput'));
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const payload =
        mode === 'upload' && file
          ? { fileBase64: file.base64, filename: file.name, country, locale }
          : { text: trimmed, country, locale };
      const res = await fetch('/api/cv/checker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      interface CheckerApiResponse {
        ok?: boolean;
        data?: CvCheckResult;
        code?: string;
        error?: string;
      }
      let json: CheckerApiResponse | null = null;
      try {
        json = (await res.json()) as CheckerApiResponse;
      } catch {
        json = null;
      }

      if (!res.ok || !json?.ok || !json.data) {
        const code = json?.code;
        if (code === 'FILE_TOO_LARGE') setError(t('fileTooLarge'));
        else if (code === 'UNSUPPORTED_FILE') setError(t('unsupportedFile'));
        else if (code === 'EMPTY_TEXT' || code === 'EXTRACTION_FAILED' || code === 'EMPTY_FILE') {
          setError(t('emptyFileError'));
        } else if (code === 'EMPTY_INPUT') setError(t('emptyInput'));
        else setError(t('errorGeneric'));
        return;
      }

      setResult(json.data);
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch {
      setError(t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [country, file, locale, mode, t, text]);

  const grouped = {
    fail: result?.checks.filter((c) => c.status === 'fail') ?? [],
    warn: result?.checks.filter((c) => c.status === 'warn') ?? [],
    pass: result?.checks.filter((c) => c.status === 'pass') ?? [],
  };

  const tone = result ? scoreTone(result.score) : null;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#ecd8e1] bg-white p-4 shadow-sm sm:p-6">
        <p className="mb-4 text-sm leading-relaxed text-[#6d4b5c]">{checklist.instructions}</p>

        <div
          role="tablist"
          aria-label={t('uploadTitle')}
          className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#fbf2f5] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'upload'}
            onClick={() => {
              setMode('upload');
              setError(null);
            }}
            className={`inline-flex min-h-11 min-w-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-center text-sm font-semibold leading-tight transition ${
              mode === 'upload'
                ? 'bg-white text-[#5c0632] shadow-sm'
                : 'text-[#6d4b5c] hover:text-[#5c0632]'
            }`}
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            {t('uploadTitle')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'paste'}
            onClick={() => {
              setMode('paste');
              setError(null);
            }}
            className={`inline-flex min-h-11 min-w-0 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-center text-sm font-semibold leading-tight transition ${
              mode === 'paste'
                ? 'bg-white text-[#5c0632] shadow-sm'
                : 'text-[#6d4b5c] hover:text-[#5c0632]'
            }`}
          >
            <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
            {t('pasteLabel')}
          </button>
        </div>

        {mode === 'upload' ? (
          <div>
            {!file ? (
              <div
                role="button"
                tabIndex={0}
                aria-label={t('chooseFile')}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5c0632] ${
                  dragOver
                    ? 'border-[#5c0632] bg-[#fbf2f5]'
                    : 'border-[#ecd8e1] bg-[#fdf9fb] hover:border-[#5c0632]/50'
                }`}
              >
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#5c0632]/10 text-[#5c0632]">
                  <Upload className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-[#2a0a1a] sm:text-base">
                  {t('uploadHint')}
                </span>
                <span className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#ecd8e1] bg-white px-4 py-2 text-sm font-semibold text-[#5c0632]">
                  <FileUp className="h-4 w-4" aria-hidden="true" />
                  {t('chooseFile')}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-[#ecd8e1] bg-[#fdf9fb] p-3 sm:p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#5c0632]/10 text-[#5c0632]">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#2a0a1a]">{file.name}</p>
                  <p className="text-xs text-[#6d4b5c]">{formatBytes(file.size)}</p>
                </div>
                <button
                  type="button"
                  onClick={removeFile}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#6d4b5c] hover:bg-white hover:text-[#5c0632]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  {t('removeFile')}
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              id={inputId}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </div>
        ) : (
          <div>
            <label htmlFor={textareaId} className="mb-2 block text-sm font-semibold text-[#2a0a1a]">
              {t('pasteLabel')}
            </label>
            <textarea
              id={textareaId}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (result) setResult(null);
              }}
              placeholder={t('pastePlaceholder')}
              rows={10}
              className="w-full resize-y rounded-xl border border-[#ecd8e1] bg-[#fdf9fb] px-3 py-3 text-sm leading-relaxed text-[#2a0a1a] outline-none placeholder:text-[#9b7c8b] focus:border-[#5c0632] focus:ring-2 focus:ring-[#5c0632]/15"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c0632] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#450425] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {loading ? t('checkingButton') : t('checkButton')}
          </button>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-[#6d4b5c] sm:max-w-sm">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5c0632]" aria-hidden="true" />
            <span>{t('privacyNote')}</span>
          </p>
        </div>
      </div>

      {result && tone && (
        <div ref={resultRef} aria-live="polite" className="scroll-mt-24 space-y-5">
          <div className="rounded-2xl border border-[#ecd8e1] bg-white p-4 shadow-sm sm:p-6">
            <div className="grid gap-6 md:grid-cols-[220px_1fr] md:items-start">
              <div className="flex flex-col items-center text-center">
                <div className="relative h-40 w-40">
                  <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke="#f3e6ec"
                      strokeWidth="11"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r={radius}
                      fill="none"
                      stroke={tone.stroke}
                      strokeWidth="11"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference - (circumference * result.score) / 100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-4xl font-extrabold ${tone.text}`}>{result.score}</span>
                    <span className="text-xs font-semibold text-[#6d4b5c]">/ 100</span>
                  </div>
                </div>
                <p className="mt-2 text-sm font-bold text-[#2a0a1a]">{t('scoreLabel')}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-emerald-800">
                    {result.summary.pass} {t('passBadge')}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-900">
                    {result.summary.warn} {t('warnBadge')}
                  </span>
                  <span className="rounded-full bg-rose-100 px-2.5 py-1 text-rose-800">
                    {result.summary.fail} {t('failBadge')}
                  </span>
                </div>
                <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center">
                  <div className={`rounded-xl ${tone.bg} px-2 py-2 ring-1 ${tone.ring}`}>
                    <div className="text-lg font-bold text-[#2a0a1a]">{result.wordCount}</div>
                    <div className="text-[11px] text-[#6d4b5c]">{t('wordsLabel')}</div>
                  </div>
                  <div className={`rounded-xl ${tone.bg} px-2 py-2 ring-1 ${tone.ring}`}>
                    <div className="text-lg font-bold text-[#2a0a1a]">{result.estimatedPages}</div>
                    <div className="text-[11px] text-[#6d4b5c]">{t('pagesLabel')}</div>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <CheckGroup
                  title={t('failedTitle')}
                  status="fail"
                  badgeLabel={t('failBadge')}
                  items={grouped.fail}
                />
                <CheckGroup
                  title={t('warningTitle')}
                  status="warn"
                  badgeLabel={t('warnBadge')}
                  items={grouped.warn}
                />
                <CheckGroup
                  title={t('passedTitle')}
                  status="pass"
                  badgeLabel={t('passBadge')}
                  items={grouped.pass}
                />
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-[#f3e6ec] pt-5 sm:flex-row sm:flex-wrap">
              <Link
                href={builderUrl}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c0632] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]"
              >
                {t('fixBuilder')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href={letterUrl}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c0632] hover:bg-[#fbf2f5]"
              >
                {t('addLetter')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#6d4b5c] hover:bg-[#fbf2f5]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t('resetButton')}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

function CheckGroup({
  title,
  status,
  badgeLabel,
  items,
}: {
  title: string;
  status: CvCheckStatus;
  badgeLabel: string;
  items: CvCheckItem[];
}) {
  if (items.length === 0) return null;
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <section>
      <div className="mb-2 flex items-center gap-2">
        <h3 className="text-sm font-bold text-[#2a0a1a]">{title}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
          {items.length} {badgeLabel}
        </span>
      </div>
      <ul className="space-y-2">
        {items.map((check) => (
          <li
            key={check.id}
            className={`rounded-xl border px-3 py-2.5 ${meta.card}`}
          >
            <div className="flex items-start gap-2.5">
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#2a0a1a]">{check.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#6d4b5c]">{check.tip}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

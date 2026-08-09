'use client';

import { useState, useRef, useEffect, type PointerEvent } from 'react';
import {
  FileEdit,
  Upload,
  Loader2,
  Download,
  Sparkles,
  Star,
  Image as ImageIcon,
  RefreshCw,
  AlertTriangle,
  MoveVertical,
  RotateCcw,
  X,
  ExternalLink,
} from 'lucide-react';
import { PageContainer, Section, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';
import { type HeaderFieldValues, defaultHeaderStyles, type HeaderStyles, type StyleTarget, type FieldStyle } from '@/lib/examLayouts.shared';

interface ExtractResult {
  hash: string;
  previewImage: string;
  imageWidth: number;
  imageHeight: number;
  headerBox: { x: number; y: number; width: number; height: number };
  safeZoneFraction: number;
  autoSafeZoneFraction: number;
  detectMethod: string;
  headerHeightPoints: number;
  pageWidthPoints: number;
  pageHeightPoints: number;
  fields: HeaderFieldValues;
  rawText: string;
  provider: string | null;
  model: string | null;
  cached: boolean;
}

const EMPTY_FIELDS: HeaderFieldValues = {
  school_name: '',
  exam_title: '',
  subject: '',
  class_or_form: '',
  date: '',
  time_duration: '',
};

const FIELD_DEFS: { key: keyof HeaderFieldValues; label: string; textarea?: boolean }[] = [
  { key: 'school_name', label: 'School Name' },
  { key: 'exam_title', label: 'Exam Title' },
  { key: 'subject', label: 'Subject' },
  { key: 'class_or_form', label: 'Class / Form' },
  { key: 'date', label: 'Date' },
  { key: 'time_duration', label: 'Time Duration' },
];

const STYLE_LABELS: Record<StyleTarget, string> = {
  school_name: 'School name',
  class_or_form: 'Class / Form',
  subject: 'Subject',
  time_date: 'Time & Date line',
};

function StyleToggle({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'w-8 h-8 rounded-lg border text-sm font-semibold transition-all',
        active
          ? 'border-brand-red bg-brand-red/10 text-brand-red'
          : 'border-gray-200 text-gray-500 hover:border-brand-red/50',
      ].join(' ')}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}

export default function ExamEditorClient() {
  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extract, setExtract] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fields, setFields] = useState<HeaderFieldValues>(EMPTY_FIELDS);
  const [styles, setStyles] = useState<HeaderStyles>(defaultHeaderStyles());
  const [selectedLayout, setSelectedLayout] = useState<string>('standard-centered');
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [regenerating, setRegenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultPreview, setResultPreview] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [resultName, setResultName] = useState<string>('exam-edited.pdf');

  // Manual header-boundary override (drag-to-adjust). null = use auto-detected.
  const [manualBoundaryPx, setManualBoundaryPx] = useState<number | null>(null);
  const [detectMethod, setDetectMethod] = useState<string>('unknown');
  const [dragging, setDragging] = useState(false);
  const [reExtracting, setReExtracting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [resultUrl, logoPreview]);

  // Current header boundary (auto-detected, or the teacher's manual override).
  const autoPx = extract ? Math.round(extract.autoSafeZoneFraction * extract.imageHeight) : 0;
  const currentPx = manualBoundaryPx ?? autoPx;
  const currentFraction = extract ? currentPx / extract.imageHeight : 0;
  const currentHeaderHeightPoints = extract ? currentFraction * extract.pageHeightPoints : 0;
  const isManual = manualBoundaryPx !== null;

  function methodLabel(method: string): string {
    switch (method) {
      case 'rule-line':
        return 'via rule-line';
      case 'whitespace-gap':
        return 'via whitespace-gap';
      case 'fallback-30%':
        return 'via fallback';
      case 'cached':
        return 'from cache';
      case 'manual':
        return 'manually adjusted';
      default:
        return method || 'unknown';
    }
  }

  function pointerToImageY(clientY: number): number {
    const wrap = previewWrapRef.current;
    if (!wrap) return currentPx;
    const rect = wrap.getBoundingClientRect();
    const ratio = (clientY - rect.top) / rect.height;
    const clamped = Math.min(0.95, Math.max(0.05, ratio));
    return Math.round(clamped * extract!.imageHeight);
  }

  function onBoundaryPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    setManualBoundaryPx(pointerToImageY(e.clientY));
  }

  function onBoundaryPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setManualBoundaryPx(pointerToImageY(e.clientY));
  }

  async function onBoundaryPointerUp(e: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    setDragging(false);
    if (!extract) return;
    // If the teacher released back near the auto value, treat as "not adjusted".
    if (manualBoundaryPx !== null && Math.abs(manualBoundaryPx - autoPx) <= 2) {
      setManualBoundaryPx(null);
      return;
    }
    if (manualBoundaryPx === null) return;
    // Re-run OCR + field extraction on the new region before showing the form.
    setReExtracting(true);
    try {
      const res = await fetch('/api/premium/exam-editor/re-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: extract.previewImage,
          boundaryPx: manualBoundaryPx,
          imageWidth: extract.imageWidth,
          imageHeight: extract.imageHeight,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setFields({ ...EMPTY_FIELDS, ...data.fields });
        setExtract((prev) =>
          prev ? { ...prev, provider: data.provider, model: data.model, rawText: data.rawText } : prev,
        );
        setDetectMethod('manual');
      }
    } catch {
      // Keep the manual boundary; the teacher can still proceed or reset.
    } finally {
      setReExtracting(false);
    }
  }

  function resetBoundary() {
    setManualBoundaryPx(null);
    setDetectMethod(extract?.detectMethod || 'unknown');
  }

  async function handleFile(selected: FileList | null) {
    if (!selected?.[0]) return;
    const f = selected[0];
    if (f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF exam paper.');
      return;
    }
    setFile(f);
    setError(null);
    setExtract(null);
    setResultUrl(null);
    setRegenerating(false);
    await runExtract(f);
  }

  async function runExtract(f: File) {
    setExtracting(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      const res = await fetch('/api/premium/exam-editor/extract', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Extraction failed');
      setExtract(data as ExtractResult);
      setFields({ ...EMPTY_FIELDS, ...data.fields });
      setStyles(defaultHeaderStyles());
      setSelectedLayout('standard-centered');
      setResultUrl(null);
      setResultPreview(null);
      setShowPreview(false);
      // Reset any prior manual boundary to the (new) auto-detected value.
      setManualBoundaryPx(null);
      setDetectMethod(data.detectMethod || 'unknown');
      setDragging(false);
      setReExtracting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed');
    } finally {
      setExtracting(false);
    }
  }

  function updateField(key: keyof HeaderFieldValues, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  function onLogoSelected(selected: FileList | null) {
    const f = selected?.[0];
    if (!f) return;
    setLogo(f);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(URL.createObjectURL(f));
    // If a logo-requiring layout was disabled and now becomes available, keep current.
  }

  async function handleRegenerate() {
    if (!file || !extract) return;
    setRegenerating(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (logo) fd.append('logo', logo);
      fd.append('layout', selectedLayout);
      fd.append('fields', JSON.stringify(fields));
      fd.append('headerHeightPoints', String(currentHeaderHeightPoints));
      fd.append('examFileName', file.name);
      fd.append('providerUsed', extract.provider || 'unknown');
      fd.append('modelUsed', extract.model || 'unknown');
      fd.append('manualOverride', isManual ? 'true' : 'false');
      fd.append('autoDetectedFraction', String(extract.autoSafeZoneFraction));
      fd.append('finalFraction', String(currentFraction));
      fd.append('detectMethod', isManual ? 'manual' : extract.detectMethod);
      fd.append('styles', JSON.stringify(styles));

      const res = await fetch('/api/premium/exam-editor/regenerate', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error || 'Regeneration failed');
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const pdfBytes = Uint8Array.from(atob((data as { pdf: string }).pdf), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
      setResultUrl(url);
      setResultName((data as { fileName?: string }).fileName || file.name.replace(/\.pdf$/i, '') + '-edited.pdf');
      setResultPreview((data as { preview?: string }).preview ? `data:image/png;base64,${(data as { preview: string }).preview}` : null);
      setShowPreview(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setRegenerating(false);
    }
  }

  return (
    <PageContainer>
      <Section>
        <PageHeader
          title="Exam Editor"
          description="Extract the exam header with AI, edit it, pick a layout, and regenerate a clean paper."
          icon={FileEdit}
        />

        {/* Step 1: Upload */}
        <Card className="mb-6">
          <div
            className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:border-brand-red transition-colors cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="absolute w-px h-px overflow-hidden opacity-0"
              onChange={(e) => handleFile(e.target.files)}
            />
            <Upload className="w-10 h-10 text-brand-red mx-auto mb-3" />
            <p className="text-gray-700 font-semibold mb-1">
              {file ? file.name : 'Click to upload an exam PDF'}
            </p>
            <p className="text-gray-400 text-sm">We only read the first page header.</p>
          </div>

          {extracting && (
            <p className="text-sm text-gray-500 mt-4 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Rasterizing, running OCR &amp; extracting header…
            </p>
          )}
        </Card>

        {error && (
          <div className="mb-6">
            <Alert type="error">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </Alert>
          </div>
        )}

        {extract && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Preview + extracted provenance */}
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="font-display font-semibold text-brand-dark">Detected header</h3>
              </div>
              <div
                ref={previewWrapRef}
                className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 select-none touch-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={extract.previewImage} alt="Exam page 1" className="w-full block" draggable={false} />
                {/* Highlighted safe-zone (header) band — updates live while dragging. */}
                <div
                  className="absolute left-0 top-0 border-2 border-amber-400 bg-amber-300/20 pointer-events-none"
                  style={{
                    width: `${(extract.headerBox.width / extract.imageWidth) * 100}%`,
                    height: `${currentFraction * 100}%`,
                  }}
                />
                {/* Draggable boundary line + handle. */}
                <div
                  className="absolute left-0 right-0 z-10 cursor-ns-resize"
                  style={{ top: `${currentFraction * 100}%`, transform: 'translateY(-50%)' }}
                  onPointerDown={onBoundaryPointerDown}
                  onPointerMove={onBoundaryPointerMove}
                  onPointerUp={onBoundaryPointerUp}
                >
                  <div className="h-0.5 bg-amber-500 shadow-[0_0_0_1px_rgba(0,0,0,0.15)]" />
                  <div className="absolute left-1/2 -translate-x-1/2 -top-3 flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    <MoveVertical className="w-3 h-3" />
                    {isManual ? 'manually adjusted' : methodLabel(detectMethod)}
                    <span className="opacity-80">· {(currentFraction * 100).toFixed(0)}%</span>
                  </div>
                </div>
                {reExtracting && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60">
                    <p className="text-xs text-gray-600 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Re-reading header…
                    </p>
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Drag the line to adjust the header boundary. Everything above it is treated as the
                header; below it stays as the exam body.
                {isManual && (
                  <button
                    type="button"
                    onClick={resetBoundary}
                    className="ml-2 inline-flex items-center gap-1 text-brand-red hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset to detected
                  </button>
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                  {isManual ? 'manually adjusted' : methodLabel(detectMethod)}
                  {!isManual && extract.cached ? ' (from cache)' : ''}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                  header height ≈ {(currentFraction * 100).toFixed(0)}% of the page
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                  {extract.cached ? 'From cache' : `via ${extract.provider || 'n/a'}`}
                  {extract.model ? ` · ${extract.model}` : ''}
                </span>
                {extract.cached && (
                  <span className="text-gray-400">Same exam detected — skipped the API call.</span>
                )}
              </div>
            </Card>

            {/* Edit form */}
            <Card>
              <h3 className="font-display font-semibold text-brand-dark mb-4">Edit extracted fields</h3>
              <div className="space-y-3">
                {FIELD_DEFS.map((f) => (
                  <div key={f.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{f.label}</label>
                    {f.textarea ? (
                      <textarea
                        value={fields[f.key]}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
                      />
                    ) : (
                      <input
                        value={fields[f.key]}
                        onChange={(e) => updateField(f.key, e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-red focus:border-transparent text-sm"
                      />
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Header styling */}
            <Card>
              <h3 className="font-display font-semibold text-brand-dark mb-4">Header styling (Inter)</h3>
              <p className="text-xs text-gray-500 mb-4">
                Set the font size and style for each header block. All headers use the Inter typeface.
              </p>
              <div className="space-y-4">
                {(Object.keys(STYLE_LABELS) as StyleTarget[]).map((key) => {
                  const st = styles[key] || defaultHeaderStyles()[key];
                  const set = (patch: Partial<FieldStyle>) =>
                    setStyles((prev) => ({
                      ...prev,
                      [key]: { ...(prev[key] || defaultHeaderStyles()[key]), ...patch },
                    }));
                  return (
                    <div key={key} className="flex flex-wrap items-center gap-3">
                      <span className="w-32 text-sm font-medium text-gray-700">{STYLE_LABELS[key]}</span>
                      <label className="flex items-center gap-1 text-xs text-gray-500">
                        Size
                        <input
                          type="number"
                          min={6}
                          max={40}
                          value={st.size}
                          onChange={(e) => set({ size: Math.max(6, Math.min(40, Number(e.target.value) || 6)) })}
                          className="w-16 px-2 py-1 border border-gray-200 rounded-lg text-sm"
                        />
                      </label>
                      <StyleToggle active={st.bold} label="B" onClick={() => set({ bold: !st.bold })} />
                      <StyleToggle active={st.italic} label="I" onClick={() => set({ italic: !st.italic })} />
                      <StyleToggle active={st.underline} label="U" onClick={() => set({ underline: !st.underline })} />
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {extract && (
          <>
            {/* Step 4: Applied layout (single, non-interactive) */}
            <Card className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <Star className="w-4 h-4 text-amber-500" />
                <h3 className="font-display font-semibold text-brand-dark">Header layout</h3>
              </div>
              <p className="text-sm text-gray-600">
                <span className="font-medium text-brand-dark">Standard Centered</span> is applied
                automatically — logo (centered), school name, class/form and subject centered, with
                Time (left) and Date (right) on one line and a bold rule beneath.
              </p>
            </Card>

            {/* Step 5: Logo */}
            <Card className="mb-6">
              <h3 className="font-display font-semibold text-brand-dark mb-3">School logo (optional)</h3>
              <div className="flex items-center gap-4">
                <div
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 cursor-pointer overflow-hidden"
                  onClick={() => logoInputRef.current?.click()}
                >
                  {logoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoPreview} alt="logo" className="w-full h-full object-contain" />
                  ) : (
                    <ImageIcon className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => onLogoSelected(e.target.files)}
                  />
                  <p className="text-sm text-gray-600">
                    PNG or JPG. Position is set by the chosen layout.
                  </p>
                  {logo && (
                    <button
                      type="button"
                      className="text-xs text-red-600 hover:underline mt-1"
                      onClick={() => {
                        setLogo(null);
                        if (logoPreview) URL.revokeObjectURL(logoPreview);
                        setLogoPreview(null);
                      }}
                    >
                      Remove logo
                    </button>
                  )}
                </div>
              </div>
            </Card>

            {/* Step 6: Regenerate */}
            <Card className="mb-6">
              <ActionButton onClick={handleRegenerate} disabled={regenerating} loading={regenerating}>
                <RefreshCw className="w-5 h-5" />
                {regenerating ? 'Regenerating PDF…' : 'Regenerate exam PDF'}
              </ActionButton>

              {resultUrl && (
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="mt-4 flex items-center justify-center gap-2 text-brand-red hover:text-red-700 font-medium w-full"
                >
                  <Download className="w-4 h-4" />
                  View preview / download
                </button>
              )}
            </Card>
          </>
        )}

        {/* Preview popup: generated PDF + download */}
        {showPreview && resultUrl && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowPreview(false)}
          >
            <div
              className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                <h3 className="font-display font-semibold text-brand-dark">Preview — {resultName}</h3>
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="text-gray-400 hover:text-gray-700"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 min-h-0 bg-gray-100 flex items-center justify-center overflow-auto p-4">
                {resultPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resultPreview} alt="Generated PDF preview" className="max-w-full max-h-full shadow" />
                ) : (
                  <p className="text-sm text-gray-500">Preview unavailable — use download.</p>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => window.open(resultUrl, '_blank')}
                  className="text-sm text-gray-600 hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="w-4 h-4" /> Open in new tab
                </button>
                <a
                  href={resultUrl}
                  download={resultName}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </a>
              </div>
            </div>
          </div>
        )}
      </Section>
    </PageContainer>
  );
}



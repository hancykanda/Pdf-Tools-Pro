'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import { PageContainer, Section, PageHeader, Card, ActionButton, Alert } from '@/components/layout/PageShell';
import {
  LAYOUTS,
  recommendLayouts,
  getLayout,
  type HeaderFieldValues,
  type LayoutRecommendation,
} from '@/lib/examLayouts.shared';

interface ExtractResult {
  hash: string;
  previewImage: string;
  imageWidth: number;
  imageHeight: number;
  headerBox: { x: number; y: number; width: number; height: number };
  safeZoneFraction: number;
  headerHeightPoints: number;
  pageWidthPoints: number;
  pageHeightPoints: number;
  fields: HeaderFieldValues;
  rawText: string;
  provider: string | null;
  model: string | null;
  layouts: LayoutRecommendation[];
  recommendedLayoutId: string;
  cached: boolean;
}

const EMPTY_FIELDS: HeaderFieldValues = {
  school_name: '',
  exam_title: '',
  subject: '',
  class_or_form: '',
  date: '',
  time_duration: '',
  instructions: '',
};

const FIELD_DEFS: { key: keyof HeaderFieldValues; label: string; textarea?: boolean }[] = [
  { key: 'school_name', label: 'School Name' },
  { key: 'exam_title', label: 'Exam Title' },
  { key: 'subject', label: 'Subject' },
  { key: 'class_or_form', label: 'Class / Form' },
  { key: 'date', label: 'Date' },
  { key: 'time_duration', label: 'Time Duration' },
  { key: 'instructions', label: 'Instructions', textarea: true },
];

export default function ExamEditorClient() {
  const [file, setFile] = useState<File | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [extract, setExtract] = useState<ExtractResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fields, setFields] = useState<HeaderFieldValues>(EMPTY_FIELDS);
  const [selectedLayout, setSelectedLayout] = useState<string>('no-logo');
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [regenerating, setRegenerating] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultName, setResultName] = useState<string>('exam-edited.pdf');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [resultUrl, logoPreview]);

  // Live layout recommendation as the teacher edits fields / uploads a logo.
  const liveLayouts = useMemo<LayoutRecommendation[]>(() => {
    if (!extract) return [];
    return recommendLayouts({
      hasLogo: Boolean(logo),
      headerHeightPoints: extract.headerHeightPoints,
      pageWidthPoints: extract.pageWidthPoints,
      fields,
    });
  }, [extract, fields, logo]);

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
      setSelectedLayout(data.recommendedLayoutId || 'no-logo');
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

  function pickLayout(id: string) {
    const preset = getLayout(id);
    if (!preset) return;
    if (preset.requiresLogo && !logo) return; // disabled
    setSelectedLayout(id);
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
      fd.append('headerHeightPoints', String(extract.headerHeightPoints));
      fd.append('examFileName', file.name);
      fd.append('providerUsed', extract.provider || 'unknown');
      fd.append('modelUsed', extract.model || 'unknown');

      const res = await fetch('/api/premium/exam-editor/regenerate', { method: 'POST', body: fd });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Regeneration failed');
      }
      const blob = await res.blob();
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setResultName(file.name.replace(/\.pdf$/i, '') + '-edited.pdf');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setRegenerating(false);
    }
  }

  const selectedPreset = getLayout(selectedLayout);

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
              <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={extract.previewImage} alt="Exam page 1" className="w-full block" />
                <div
                  className="absolute left-0 top-0 border-2 border-amber-400 bg-amber-300/20"
                  style={{
                    width: `${(extract.headerBox.width / extract.imageWidth) * 100}%`,
                    height: `${(extract.headerBox.height / extract.imageHeight) * 100}%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Highlighted zone is the detected safe zone (header height ≈{' '}
                {(extract.safeZoneFraction * 100).toFixed(0)}% of the page).
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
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
          </div>
        )}

        {extract && (
          <>
            {/* Step 4: Layout presets */}
            <Card className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-brand-dark">Choose a header layout</h3>
                <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500" /> Recommended fits your content
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {LAYOUTS.map((preset) => {
                  const rec = liveLayouts.find((l) => l.id === preset.id);
                  const disabled = rec?.disabled ?? false;
                  const isRecommended = rec?.recommended ?? false;
                  const isSelected = selectedLayout === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => pickLayout(preset.id)}
                      className={[
                        'relative rounded-xl border p-2 text-left transition-all',
                        disabled
                          ? 'border-gray-200 opacity-50 cursor-not-allowed'
                          : isSelected
                            ? 'border-brand-red ring-2 ring-brand-red/30 shadow-md'
                            : 'border-gray-200 hover:border-brand-red/50 cursor-pointer',
                      ].join(' ')}
                      title={preset.description}
                    >
                      {isRecommended && (
                        <span className="absolute -top-2 -right-2 bg-amber-400 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          ★
                        </span>
                      )}
                      <LayoutThumb thumbnail={preset.thumbnail} />
                      <p className="text-[11px] font-medium text-gray-700 mt-1.5 leading-tight">
                        {preset.name}
                      </p>
                      {disabled && (
                        <p className="text-[10px] text-amber-600 mt-0.5">Needs logo</p>
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedPreset?.requiresLogo && !logo && (
                <p className="text-xs text-amber-600 mt-3 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  This layout needs a logo. Upload one below or pick a text-only layout.
                </p>
              )}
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
                        if (selectedPreset?.requiresLogo) setSelectedLayout('no-logo');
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
                <a
                  href={resultUrl}
                  download={resultName}
                  className="mt-4 flex items-center justify-center gap-2 text-brand-red hover:text-red-700 font-medium"
                >
                  <Download className="w-4 h-4" />
                  Download edited PDF
                </a>
              )}
            </Card>
          </>
        )}
      </Section>
    </PageContainer>
  );
}

/** Tiny visual preview of each layout preset. */
const ThumbLine = ({ w, className = '' }: { w: string; className?: string }) => (
  <div className={`h-1 rounded-full bg-gray-300 ${className}`} style={{ width: w }} />
);
const ThumbLogo = ({ className = '' }: { className?: string }) => (
  <div className={`bg-brand-red/70 rounded ${className}`} />
);

function LayoutThumb({ thumbnail }: { thumbnail: string }) {
  return (
    <div className="h-16 rounded-lg bg-gray-50 p-2 flex flex-col justify-center gap-1">
      {thumbnail === 'left-right' && (
        <div className="flex items-center gap-2">
          <ThumbLogo className="w-6 h-6 flex-shrink-0" />
          <div className="flex flex-col gap-1 items-end flex-1">
            <ThumbLine w="80%" />
            <ThumbLine w="60%" />
          </div>
        </div>
      )}
      {thumbnail === 'top-center' && (
        <div className="flex flex-col items-center gap-1">
          <ThumbLogo className="w-6 h-6" />
          <ThumbLine w="70%" />
          <ThumbLine w="50%" />
        </div>
      )}
      {thumbnail === 'two-col' && (
        <div className="flex items-start gap-2">
          <ThumbLogo className="w-5 h-5 flex-shrink-0" />
          <div className="flex flex-col gap-1 items-end flex-1">
            <ThumbLine w="90%" />
            <ThumbLine w="70%" />
            <ThumbLine w="50%" />
          </div>
        </div>
      )}
      {thumbnail === 'center' && (
        <div className="flex flex-col items-center gap-1">
          <ThumbLogo className="w-5 h-5" />
          <ThumbLine w="85%" />
          <ThumbLine w="65%" />
          <ThumbLine w="45%" />
        </div>
      )}
      {thumbnail === 'text' && (
        <div className="flex flex-col items-center gap-1">
          <ThumbLine w="80%" />
          <ThumbLine w="60%" />
          <ThumbLine w="40%" />
        </div>
      )}
    </div>
  );
}

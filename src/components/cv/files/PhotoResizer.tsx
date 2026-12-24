'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Camera,
  Download,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { ToolAlert, ToolPrimaryButton, ToolSecondaryButton, ToolUploadZone } from '@/components/layout';
import type { PhotoPreset, PortalInfo } from './types';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ACCEPT_ATTR = '.jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp';

/** English defaults; the page passes localized `ui` overrides from JSON. */
const EN: Record<string, string> = {
  presetHeading: 'Photo size',
  uploadTitle: 'Drop your photo here',
  uploadHint: 'or click to choose a file (JPG, PNG or WEBP, up to 10 MB)',
  replace: 'Choose another photo',
  remove: 'Remove',
  download: 'Download photo',
  processing: 'Resizing…',
  doneTitle: 'Photo ready',
  doneText: 'Saved as a 300 DPI JPEG — print-ready and light enough for portals.',
  downloadAgain: 'Download again',
  specHeading: 'Requirements — {country}',
  widthLabel: 'Width',
  heightLabel: 'Height',
  printLabel: 'Print size',
  formatLabel: 'Format',
  backgroundLabel: 'Background',
  portalLabel: 'Portal upload limit',
  errorFetch: 'Something went wrong while resizing. Please try another image.',
  privacy: 'Your photo is processed in memory and never stored on our servers.',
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

export default function PhotoResizer({
  presets,
  defaultPreset,
  countryName,
  portal,
  photoNote,
  ui = {},
}: {
  presets: PhotoPreset[];
  defaultPreset: string;
  countryName: string;
  portal: PortalInfo;
  /** Country convention note (photo expected / optional / discouraged). */
  photoNote: string;
  ui?: Record<string, string>;
}) {
  const t = useCallback((key: string, vars?: Record<string, string | number>) => {
    const template = ui[key] ?? EN[key] ?? key;
    return vars ? fmt(template, vars) : template;
  }, [ui]);

  const [presetCode, setPresetCode] = useState(defaultPreset);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultSize, setResultSize] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preset = presets.find((p) => p.code === presetCode) ?? presets[0];

  // Revoke blob URLs on replacement so previews never leak.
  const previewRef = useRef<string | null>(null);
  const resultRef = useRef<string | null>(null);
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    if (resultRef.current) URL.revokeObjectURL(resultRef.current);
  }, []);
  const setPreview = (url: string | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url;
    setPreviewUrl(url);
  };
  const setResult = (url: string | null) => {
    if (resultRef.current) URL.revokeObjectURL(resultRef.current);
    resultRef.current = url;
    setResultUrl(url);
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setResultSize(null);
    setError(null);
  };

  const handleFiles = useCallback((selected: FileList | null) => {
    if (!selected || selected.length === 0) return;
    const picked = selected[0];
    const looksImage = /^image\//.test(picked.type) || /\.(jpe?g|png|webp|heic|heif|tiff?)$/i.test(picked.name);
    if (!looksImage) {
      setError(
        ui.fileTypeError ??
          'That file is not an image. Upload a JPG, PNG or WEBP photo.',
      );
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setError(ui.tooLarge ?? 'The image is larger than 10 MB — pick a smaller photo.');
      return;
    }
    setError(null);
    setResult(null);
    setResultSize(null);
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }, [ui]);

  const triggerDownload = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `passport-photo-${preset.code}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleProcess = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('country', preset.code);
      const res = await fetch('/api/cv/photo', { method: 'POST', body: formData });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t('errorFetch'));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setResult(url);
      setResultSize(blob.size);
      triggerDownload(url);
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : t('errorFetch'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="rounded-3xl border border-[#ecd8e1] bg-white p-5 sm:p-7">
        <label
          htmlFor="cv-photo-preset"
          className="block text-sm font-semibold text-[#2a0a1a]"
        >
          {t('presetHeading')}
        </label>
        <select
          id="cv-photo-preset"
          value={presetCode}
          onChange={(e) => setPresetCode(e.target.value)}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
        >
          {presets.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name} — {p.label}
            </option>
          ))}
        </select>

        <div className="mt-5">
          {file ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl ?? undefined}
                  alt=""
                  className="h-28 w-28 rounded-2xl border border-[#ecd8e1] object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#2a0a1a]">{file.name}</p>
                  <p className="mt-1 text-xs text-[#6d4b5c]">{formatBytes(file.size)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => document.getElementById('cv-photo-input')?.click()}
                      className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-[#5c0632] hover:text-[#2a0a1a] cursor-pointer"
                    >
                      {t('replace')}
                    </button>
                    <button
                      type="button"
                      onClick={clearFile}
                      className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t('remove')}
                    </button>
                  </div>
                </div>
              </div>
              {/* Reused hidden input for the "choose another" flow. */}
              <input
                id="cv-photo-input"
                type="file"
                accept={ACCEPT_ATTR}
                className="absolute h-px w-px overflow-hidden opacity-0"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          ) : (
            <ToolUploadZone
              icon={Upload}
              title={t('uploadTitle')}
              subtitle={t('uploadHint')}
              accept={ACCEPT_ATTR}
              onFiles={handleFiles}
            />
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <ToolPrimaryButton onClick={handleProcess} disabled={!file} loading={busy}>
            {busy ? (
              <span>{t('processing')}</span>
            ) : (
              <>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t('download')}</span>
              </>
            )}
          </ToolPrimaryButton>
          {resultUrl && (
            <ToolSecondaryButton onClick={() => triggerDownload(resultUrl)}>
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('downloadAgain')}</span>
            </ToolSecondaryButton>
          )}
        </div>

        {resultUrl && (
          <div className="mt-4">
            <ToolAlert type="success">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t('doneTitle')} — {resultSize !== null ? formatBytes(resultSize) : ''}. {t('doneText')}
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

        <p className="mt-4 text-xs leading-relaxed text-[#6d4b5c]">{t('privacy')}</p>
      </div>

      <aside className="h-fit rounded-3xl border border-[#ecd8e1] bg-[#fbf2f5] p-5 sm:p-7">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#2a0a1a]">
          <Camera className="h-4 w-4 text-[#5c0632]" aria-hidden="true" />
          {t('specHeading', { country: countryName })}
        </h2>
        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('widthLabel')}</dt>
            <dd className="font-semibold text-[#2a0a1a] tabular-nums">{preset.widthPx} px</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('heightLabel')}</dt>
            <dd className="font-semibold text-[#2a0a1a] tabular-nums">{preset.heightPx} px</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('printLabel')}</dt>
            <dd className="font-semibold text-[#2a0a1a] tabular-nums">
              {preset.widthMm} × {preset.heightMm} mm @ 300 DPI
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('formatLabel')}</dt>
            <dd className="font-semibold text-[#2a0a1a]">JPEG (quality 90)</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('backgroundLabel')}</dt>
            <dd className="text-right font-semibold text-[#2a0a1a]">{preset.background}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[#6d4b5c]">{t('portalLabel')}</dt>
            <dd className="text-right font-semibold text-[#2a0a1a]">
              {portal.name} ≈ {portal.maxUploadMb} MB
            </dd>
          </div>
        </dl>
        <p className="mt-4 border-t border-[#ecd8e1] pt-4 text-xs leading-relaxed text-[#6d4b5c]">
          {photoNote}
        </p>
      </aside>
    </div>
  );
}

'use client';

/**
 * Paste-or-upload CV text → real PDF download.
 *
 * The cv-to-pdf page was previously a link hub with no converter of its own.
 * This tool turns user-supplied text (pasted, or read from a TXT/MD/DOCX file
 * in the browser) into a printable HTML document and POSTs it to the existing
 * /api/cv/render-pdf endpoint, which returns a genuine PDF blob to download.
 * Nothing is hard-coded: the preview and the PDF always reflect the textarea.
 *
 * Visible strings are reused verbatim from existing localized copy
 * (builder strings + checker/organizer tool strings) so no locale file is
 * changed; page-level `ui` overrides still win when present.
 */
import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Download, FileUp } from 'lucide-react';
import { ToolAlert, ToolPrimaryButton } from '@/components/layout';
import { builderStrings } from '@/lib/cv-templates/builder-strings';
import type { CvLocale } from '@/lib/cv-templates/types';
import { TemplatePreviewFrame } from '@/components/cv/templates/TemplatePreviewFrame';

const MAX_BYTES = 3 * 1024 * 1024;
const ACCEPT_ATTR = '.txt,.md,.docx,text/plain';

interface ToolCopy {
  pasteLabel: string;
  pastePlaceholder: string;
  uploadTitle: string;
  chooseFile: string;
  emptyInput: string;
  fileTooLarge: string;
  privacy: string;
}

/** Verbatim strings from content/cv/checklist/tz/{sw,en}.json + tools organizer privacy. */
const COPY: Record<string, ToolCopy> = {
  sw: {
    pasteLabel: 'Au bandika maandishi ya CV yako',
    pastePlaceholder: 'Bandika maandishi yote ya CV yako hapa...',
    uploadTitle: 'Pakia faili la CV yako',
    chooseFile: 'Chagua faili',
    emptyInput: 'Pakia faili au bandika maandishi ya CV yako kwanza.',
    fileTooLarge: 'Faili ni kubwa zaidi ya MB 3. Pakia faili ndogo au bandika maandishi.',
    privacy: 'Faili husindikwa kwenye kumbukumbu na hauhifadhiwi baada ya kupakua.',
  },
  en: {
    pasteLabel: 'Or paste your CV text',
    pastePlaceholder: 'Paste the full text of your CV here...',
    uploadTitle: 'Upload your CV file',
    chooseFile: 'Choose file',
    emptyInput: 'Upload a file or paste your CV text first.',
    fileTooLarge: 'The file is larger than 3 MB. Upload a smaller file or paste the text.',
    privacy: 'Files are processed in memory and are not stored after you download the result.',
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Plain text → printable document. Blank lines become paragraph breaks; line breaks are kept. */
function textToHtml(text: string): string {
  const paragraphs = text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${block.split('\n').map(escapeHtml).join('<br>')}</p>`)
    .join('\n');
  return `<!doctype html>
<html><head><meta charset="utf-8"><style>
@page { size: A4; margin: 18mm; }
* { box-sizing: border-box; }
body { margin: 0; padding: 18mm; font-family: Georgia, 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #111; }
p { margin: 0 0 10pt; }
</style></head><body>
${paragraphs}
</body></html>`;
}

function slugFromText(text: string): string {
  const first = text.split('\n').map((l) => l.trim()).find(Boolean) ?? 'cv';
  const slug = first.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return slug || 'cv';
}

async function extractDocxText(file: File): Promise<string> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const doc = zip.file('word/document.xml');
  if (!doc) throw new Error('Not a valid DOCX document');
  const xml = await doc.async('string');
  return xml
    .replace(/<w:tab\b[^>]*\/>/gi, '\t')
    .replace(/<w:br\b[^>]*\/>/gi, '\n')
    .replace(/<\/w:p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function CvToPdfTool({
  country,
  locale,
  ui = {},
}: {
  country: string;
  locale: string;
  ui?: Record<string, string>;
}) {
  const b = builderStrings(locale as CvLocale);
  const base = COPY[locale] ?? COPY.en;
  const t = (key: keyof ToolCopy) => ui[key] ?? base[key];

  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const html = useMemo(() => (text.trim() ? textToHtml(text) : ''), [text]);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) {
      setError(t('fileTooLarge'));
      return;
    }
    try {
      const lower = file.name.toLowerCase();
      let extracted = '';
      if (lower.endsWith('.docx') || file.type.includes('wordprocessingml')) {
        extracted = await extractDocxText(file);
      } else if (lower.endsWith('.txt') || lower.endsWith('.md') || file.type.startsWith('text/')) {
        extracted = await file.text();
      } else {
        setError(b.errorGeneric);
        return;
      }
      if (!extracted.trim()) {
        setError(t('emptyInput'));
        return;
      }
      setText(extracted);
      setFileName(file.name);
    } catch {
      setError(b.errorGeneric);
    }
  };

  const downloadPdf = async () => {
    if (!text.trim()) {
      setError(t('emptyInput'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/cv/render-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, filename: slugFromText(text), country }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || b.errorGeneric);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${slugFromText(text)}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : b.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-[#ecd8e1] bg-white p-5 sm:p-7">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="cv-to-pdf-text" className="mb-2 block text-sm font-semibold text-[#2a0a1a]">
              {t('pasteLabel')}
            </label>
            <textarea
              id="cv-to-pdf-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('pastePlaceholder')}
              rows={14}
              className="w-full resize-y rounded-xl border border-[#ecd8e1] bg-[#fdf9fb] px-3 py-3 text-sm leading-relaxed text-[#2a0a1a] outline-none placeholder:text-[#9b7c8b] focus:border-[#5c0632] focus:ring-2 focus:ring-[#5c0632]/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTR}
              className="sr-only"
              aria-label={t('chooseFile')}
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#ecd8e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#5c0632]/50"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              {t('uploadTitle')}
            </button>
            {fileName ? <span className="min-w-0 max-w-full break-all text-sm text-[#6d4b5c]">{fileName}</span> : null}
          </div>

          <ToolPrimaryButton onClick={downloadPdf} disabled={!text.trim()} loading={busy}>
            {busy ? (
              <span>{b.working}</span>
            ) : (
              <>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{b.downloadPdf}</span>
              </>
            )}
          </ToolPrimaryButton>

          {error ? (
            <ToolAlert type="error">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </ToolAlert>
          ) : null}
          <p className="text-xs leading-relaxed text-[#6d4b5c]">{t('privacy')}</p>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-[#6d4b5c]">{b.preview}</h3>
          {html ? (
            <TemplatePreviewFrame html={html} title={b.preview} height={640} />
          ) : (
            <div className="flex h-[640px] items-center justify-center rounded-lg border border-dashed border-[#ecd8e1] bg-[#fdf9fb] px-6 text-center text-sm text-[#6d4b5c]">
              {t('pastePlaceholder')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

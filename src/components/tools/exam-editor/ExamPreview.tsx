'use client';

import { useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { ZoomIn, ZoomOut, RotateCcw, FileText } from 'lucide-react';

// pdf.js worker. Served from unpkg at the exact pdfjs-dist version we ship so
// the worker always matches the library. The teacher's browser fetches it once.
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const MIN_SCALE = 0.4;
const MAX_SCALE = 3;

export default function ExamPreview({ url }: { url: string }) {
  const [scale, setScale] = useState(1);
  const [numPages, setNumPages] = useState<number | null>(null);

  const zoom = (delta: number) =>
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((s + delta).toFixed(2)))));

  return (
    <div>
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-brand-red" />
          <h3 className="font-display font-semibold text-brand-dark">Preview — page 1</h3>
        </div>
        <div className="inline-flex items-center rounded-xl border border-gray-200 overflow-hidden">
          <button
            type="button"
            onClick={() => zoom(-0.1)}
            disabled={scale <= MIN_SCALE}
            className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs text-gray-500 px-1 min-w-[3.25rem] text-center">{Math.round(scale * 100)}%</span>
          <button
            type="button"
            onClick={() => zoom(0.1)}
            disabled={scale >= MAX_SCALE}
            className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 border-l border-gray-200"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1)}
            className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 border-l border-gray-200"
            aria-label="Reset zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        className="rounded-xl border border-gray-200 bg-gray-100 overflow-auto flex justify-center p-4"
        style={{ maxHeight: '70vh' }}
      >
        <Document
          file={url}
          onLoadSuccess={({ numPages: n }) => setNumPages(n)}
          loading={<p className="text-sm text-gray-500 p-8">Loading preview…</p>}
          error={<p className="text-sm text-red-600 p-8">Could not render preview.</p>}
        >
          <Page pageNumber={1} scale={scale} renderTextLayer={false} renderAnnotationLayer={false} />
        </Document>
      </div>

      <p className="text-xs text-gray-500 mt-2">
        Showing page 1 of {numPages ?? 1}. The downloaded PDF is identical to this preview — confirm the
        header, font, logo, and time/date placement look right before downloading.
      </p>
    </div>
  );
}

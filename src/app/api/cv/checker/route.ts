import { NextRequest } from 'next/server';
import JSZip from 'jszip';
import { isCvCountry, isCvLocale } from '@/lib/cv/countries';
import { loadCvJson } from '@/lib/cv/content';
import { localeFile } from '@/lib/cv/locales';
import { clientIp, rateLimitN } from '@/lib/ratelimit';
import { analyzeCv, type CvChecklist } from '@/lib/cv-checker/engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

/** Decoded upload limit (the JSON base64 body is roughly 33% larger). */
const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_BODY_BYTES = 4_500_000;
const MAX_TEXT_CHARS = 120_000;
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function errorResponse(code: string, message: string, status: number): Response {
  return Response.json(
    { ok: false, code, error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

async function extractPdfDocumentText(buffer: Buffer): Promise<string> {
  // pdf.js extraction with line breaks preserved (the rule checker relies on
  // them for headings and bullet detection). Dynamic import keeps it out of
  // non-PDF requests.
  //
  // NOTE: `@/lib/pdfText` sets `workerSrc` via `new URL(..., import.meta.url)`
  // relative to `src/lib/`, which resolves to a non-existent
  // `src/lib/pdfjs-dist/...` path both under tsx and in the Next server
  // bundle — every PDF upload failed with "Setting up fake worker failed".
  // Resolve the worker from node_modules explicitly instead (same pattern as
  // src/lib/pdfRedact.test.ts), with a cwd-relative fallback for the
  // bundled-server case.
  const { createRequire } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const { existsSync } = await import('node:fs');
  const { join } = await import('node:path');
  try {
    const canvas = await import('@napi-rs/canvas');
    const gg = globalThis as unknown as Record<string, unknown>;
    if (typeof gg.DOMMatrix === 'undefined') gg.DOMMatrix = canvas.DOMMatrix;
    if (typeof gg.Path2D === 'undefined') gg.Path2D = canvas.Path2D;
    if (typeof gg.ImageData === 'undefined') gg.ImageData = canvas.ImageData;
  } catch { /* worker/text extraction may still work without canvas */ }
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const candidates: string[] = [];
  try {
    candidates.push(
      createRequire(import.meta.url).resolve('pdfjs-dist/legacy/build/pdf.worker.mjs'),
    );
  } catch {
    // Fall through to the cwd candidate below.
  }
  candidates.push(join(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'));
  const workerSrc = candidates.find((candidate) => existsSync(candidate));
  if (workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerSrc).href;

  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const textContent = await page.getTextContent();
    const text = (textContent.items as Array<{ str?: string; hasEOL?: boolean }>)
      .map((item) => (item.str || '') + (item.hasEOL ? '\n' : ''))
      .join(' ')
      .replace(/[ \t]*\n[ \t]*/g, '\n');
    pages.push(text);
    await page.cleanup();
  }
  return pages.join('\n').trim();
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) throw new Error('Not a valid DOCX document');
  const xml = await documentFile.async('string');
  const body = decodeXmlEntities(
    xml
      .replace(/<w:tab\b[^>]*\/>/gi, '\t')
      .replace(/<w:br\b[^>]*\/>/gi, '\n')
      .replace(/<\/w:p>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  );
  return body
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeBase64File(fileBase64: string): Buffer {
  const cleaned = fileBase64.includes(',')
    ? fileBase64.slice(fileBase64.indexOf(',') + 1)
    : fileBase64;
  // Reject obviously oversized payloads before allocating the decoded buffer.
  if (cleaned.length > Math.ceil((MAX_FILE_BYTES * 4) / 3) + 128) {
    throw Object.assign(new Error('FILE_TOO_LARGE'), { code: 'FILE_TOO_LARGE' });
  }
  return Buffer.from(cleaned, 'base64');
}

function detectKind(filename: string, bytes: Buffer): 'pdf' | 'docx' | 'txt' | 'unknown' {
  const lower = (filename || '').toLowerCase();
  if (bytes.length >= 4 && bytes.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    return 'docx';
  }
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.docx')) return 'docx';
  if (lower.endsWith('.txt') || lower.endsWith('.md')) return 'txt';
  return 'unknown';
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return errorResponse('FILE_TOO_LARGE', 'Payload too large', 413);
  }

  const ip = clientIp(request);
  if (!(await rateLimitN(`cv-checker:${ip}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))) {
    return errorResponse('RATE_LIMITED', 'Too many requests', 429);
  }

  let body: {
    text?: unknown;
    fileBase64?: unknown;
    filename?: unknown;
    country?: unknown;
    locale?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return errorResponse('BAD_JSON', 'Invalid JSON body', 400);
  }
  if (!body || typeof body !== 'object') {
    return errorResponse('BAD_REQUEST', 'Invalid request body', 400);
  }

  if (!isCvCountry(body.country)) {
    return errorResponse('INVALID_COUNTRY', 'Unsupported country', 400);
  }
  if (!isCvLocale(body.locale)) {
    return errorResponse('INVALID_LOCALE', 'Unsupported language', 400);
  }
  const country = body.country;
  const locale = body.locale;

  const checklist = await loadCvJson<CvChecklist>(`checklist/${country}/${locale}.json`);
  if (!checklist) {
    return errorResponse('NO_CHECKLIST', 'Checker is not available for this country and language yet', 404);
  }

  let text = '';
  const hasFile = typeof body.fileBase64 === 'string' && body.fileBase64.trim().length > 0;
  if (hasFile) {
    const filename = typeof body.filename === 'string' ? body.filename : '';
    let buffer: Buffer;
    try {
      buffer = decodeBase64File(body.fileBase64 as string);
    } catch {
      return errorResponse('FILE_TOO_LARGE', 'File is larger than 3 MB', 413);
    }
    if (buffer.length === 0) {
      return errorResponse('EMPTY_FILE', 'The uploaded file is empty', 400);
    }
    if (buffer.length > MAX_FILE_BYTES) {
      return errorResponse('FILE_TOO_LARGE', 'File is larger than 3 MB', 413);
    }

    const kind = detectKind(filename, buffer);
    try {
      if (kind === 'pdf') {
        text = await extractPdfDocumentText(buffer);
      } else if (kind === 'docx') {
        text = await extractDocxText(buffer);
      } else if (kind === 'txt') {
        text = buffer.toString('utf8');
      } else {
        return errorResponse('UNSUPPORTED_FILE', 'Upload a PDF, DOCX or TXT file', 400);
      }
    } catch (err) {
      console.error('[cv-checker] extraction failed:', err instanceof Error ? err.message : err);
      return errorResponse('EXTRACTION_FAILED', 'Could not read text from this file', 422);
    }
  } else if (typeof body.text === 'string') {
    text = body.text;
  } else {
    return errorResponse('EMPTY_INPUT', 'Provide CV text or a file', 400);
  }

  text = text.replace(/\u0000/g, '').replace(/\r\n?/g, '\n').trim();
  if (text.length > MAX_TEXT_CHARS) text = text.slice(0, MAX_TEXT_CHARS);
  if (text.replace(/\s+/g, ' ').length < 20) {
    return errorResponse(
      'EMPTY_TEXT',
      'No readable text was found. For scanned PDFs, paste the text instead.',
      422,
    );
  }

  const wordlist = localeFile(locale);
  const result = analyzeCv({ text, country, locale, checklist, wordlist });

  return Response.json(
    { ok: true, data: result },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

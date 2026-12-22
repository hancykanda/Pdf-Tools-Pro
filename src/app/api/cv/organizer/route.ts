import { NextRequest } from 'next/server';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';
import { COUNTRY_CONFIG, isCvCountry, type CvCountry } from '@/lib/cv/countries';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimitN } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_FILES = 15;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024; // 50 MB per run
const COMPRESS_MAX_WIDTH = 1400; // px
const COMPRESS_JPEG_QUALITY = 70;
const NORMAL_JPEG_QUALITY = 85;
const PAGE_MARGIN_PT = 36; // 0.5 inch

/** Portrait page sizes in PDF points (1pt = 1/72in). */
const PAPER_SIZES: Record<string, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
};

type EmbeddedImage = Awaited<ReturnType<PDFDocument['embedJpg']>>;

function isPdf(bytes: Uint8Array): boolean {
  return (
    bytes.length > 4 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 // F
  );
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function isPng(bytes: Uint8Array): boolean {
  return (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  );
}

/** ZIP container — catches DOCX/XLSX/PPTX that pdf-lib cannot embed. */
function isZip(bytes: Uint8Array): boolean {
  return (
    bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04
  );
}

function looksLikeWord(file: File, bytes: Uint8Array): boolean {
  return (
    /\.docx?$/i.test(file.name) ||
    file.type.includes('wordprocessing') ||
    file.type.includes('msword') ||
    isZip(bytes)
  );
}

/** Parse "0,2,1" into a validated permutation of the upload order. */
function parseOrder(raw: FormDataEntryValue | null, count: number): number[] | null {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return null;
  const indices = raw.split(',').map((part) => Number.parseInt(part.trim(), 10));
  if (indices.some((n) => !Number.isInteger(n) || n < 0 || n >= count)) return null;
  if (new Set(indices).size !== indices.length || indices.length !== count) return null;
  return indices;
}

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  if (!(await rateLimitN(`cvorg:${ip}`, 8, 60_000))) {
    return Response.json({ error: 'Too many requests — please wait a minute.' }, { status: 429 });
  }

  // Every document is assembled from in-memory buffers; no temp files are
  // written to disk, so there is nothing to clean up afterwards.
  try {
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return Response.json({ error: 'Send the documents as multipart/form-data' }, { status: 400 });
    }

    const files = formData
      .getAll('files')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (files.length === 0) {
      return Response.json({ error: 'Add at least one document (PDF, JPG or PNG)' }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      return Response.json({ error: `A maximum of ${MAX_FILES} files can be merged at once` }, { status: 400 });
    }
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      return Response.json({ error: 'The combined files exceed the 50 MB limit' }, { status: 400 });
    }

    const order = parseOrder(formData.get('order'), files.length);
    if (order === null && formData.get('order')) {
      return Response.json({ error: 'The requested document order is invalid' }, { status: 400 });
    }
    const sequence = order ?? files.map((_, index) => index);

    const compress = String(formData.get('compress') ?? '').toLowerCase() === 'true';
    const rawCountry = String(formData.get('country') ?? '').toLowerCase();
    const country: CvCountry = isCvCountry(rawCountry) ? rawCountry : 'intl';
    const config = COUNTRY_CONFIG[country];
    const [pageWidth, pageHeight] = PAPER_SIZES[config.paper] ?? PAPER_SIZES.A4;

    const merged = await PDFDocument.create();

    /** One embedded image per page, centred on the country's paper size. */
    const addImagePage = (image: EmbeddedImage) => {
      const page = merged.addPage([pageWidth, pageHeight]);
      const areaWidth = pageWidth - PAGE_MARGIN_PT * 2;
      const areaHeight = pageHeight - PAGE_MARGIN_PT * 2;
      const dims = image.scaleToFit(areaWidth, areaHeight);
      page.drawImage(image, {
        x: PAGE_MARGIN_PT + (areaWidth - dims.width) / 2,
        y: PAGE_MARGIN_PT + (areaHeight - dims.height) / 2,
        width: dims.width,
        height: dims.height,
      });
    };

    for (const index of sequence) {
      const file = files[index];
      const bytes = new Uint8Array(await file.arrayBuffer());

      if (isPdf(bytes)) {
        try {
          const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const copied = await merged.copyPages(source, source.getPageIndices());
          copied.forEach((page) => merged.addPage(page));
        } catch {
          return Response.json(
            { error: `Could not read ${file.name || 'a PDF'} — it may be corrupt or password-protected.` },
            { status: 400 },
          );
        }
        continue;
      }

      if (looksLikeWord(file, bytes)) {
        return Response.json(
          {
            error: `${file.name || 'A Word document'} is a DOCX file, which cannot be merged here. Convert it to PDF first with our free Word to PDF tool, then upload it again.`,
            docx: true,
            convertUrl: '/tools/word-to-pdf',
          },
          { status: 400 },
        );
      }

      let image: EmbeddedImage;
      try {
        if (compress) {
          const jpeg = await sharp(bytes)
            .rotate()
            .resize({ width: COMPRESS_MAX_WIDTH, withoutEnlargement: true })
            .jpeg({ quality: COMPRESS_JPEG_QUALITY })
            .toBuffer();
          image = await merged.embedJpg(jpeg);
        } else if (isJpeg(bytes)) {
          image = await merged.embedJpg(bytes);
        } else if (isPng(bytes)) {
          image = await merged.embedPng(bytes);
        } else {
          // Any other format sharp can decode (WEBP, TIFF, HEIF…) → JPEG.
          const jpeg = await sharp(bytes).rotate().jpeg({ quality: NORMAL_JPEG_QUALITY }).toBuffer();
          image = await merged.embedJpg(jpeg);
        }
      } catch {
        return Response.json(
          {
            error: `Unsupported file: ${file.name || 'upload'}. Merge PDF, JPG or PNG files — convert Word documents to PDF first.`,
          },
          { status: 400 },
        );
      }
      addImagePage(image);
    }

    if (merged.getPageCount() === 0) {
      return Response.json({ error: 'None of the uploaded files contained pages' }, { status: 400 });
    }

    const out = await merged.save({ useObjectStreams: compress });
    const limitMb = config.portal.maxUploadMb;
    const overLimit = out.length > limitMb * 1024 * 1024;

    return new Response(new Uint8Array(out), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="application-package-${country}.pdf"`,
        'Content-Length': String(out.length),
        'X-Pdf-Size': String(out.length),
        'X-Portal-Limit-Mb': String(limitMb),
        'X-Over-Limit': overLimit ? 'true' : 'false',
        'X-Page-Count': String(merged.getPageCount()),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('CV organizer merge error:', error);
    return Response.json({ error: 'Failed to merge the documents — please try again.' }, { status: 500 });
  }
}

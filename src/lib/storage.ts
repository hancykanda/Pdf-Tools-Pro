/**
 * Local filesystem storage — drop-in replacement for the unused MinIO layer.
 *
 * Files are written under `UPLOAD_DIR` (default `public/uploads`) and served
 * statically by Next.js at `UPLOAD_BASE_URL` (default `/uploads`). Because the
 * directory lives under `public/`, no API route is needed to read files — they
 * are reachable at e.g. `/uploads/<key>`.
 *
 * The exported surface intentionally mirrors the old `minio.ts` API so future
 * call sites can adopt it without learning a new shape.
 */
import { promises as fs, createReadStream, type ReadStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "public/uploads";
const UPLOAD_BASE_URL = process.env.UPLOAD_BASE_URL || "/uploads";

/** Absolute, normalized root of the uploads directory. */
const ROOT = path.resolve(process.cwd(), UPLOAD_DIR);

/** Hard cap on a single upload (default 50 MB), mirrored from the sidecar. */
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 50 * 1024 * 1024);

/** Resolve `objectName` to an absolute path inside `ROOT`, rejecting escapes. */
function safeResolve(objectName: string): string {
  const target = path.resolve(ROOT, objectName);
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) {
    throw new Error(`Invalid object name (path traversal): ${objectName}`);
  }
  return target;
}

/** Build a collision-free, traversal-safe key from an original filename. */
export function generateUploadKey(filename?: string): string {
  const ext = filename ? path.extname(filename).toLowerCase().slice(0, 12) : "";
  return `${randomUUID()}${ext}`;
}

export async function ensureDir(): Promise<void> {
  await fs.mkdir(ROOT, { recursive: true });
}

export async function uploadFile(
  objectName: string,
  buffer: Buffer,
  size: number,
  mimeType?: string,
  metadata?: Record<string, string>,
) {
  if (size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `File too large (max ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB)`,
    );
  }
  const target = safeResolve(objectName);
  // Keys may contain subdirectories (e.g. `userId/tool/name`); create parents.
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);

  // Persist optional metadata as a sidecar (mirrors MinIO's object metadata).
  if (mimeType || metadata) {
    const sidecar = `${target}.meta.json`;
    await fs.writeFile(
      sidecar,
      JSON.stringify({ contentType: mimeType ?? null, ...(metadata ?? {}) }, null, 2),
    );
  }
  return objectName;
}

/** Public URL for a stored object (served statically by Next.js). */
export function getFileUrl(objectName: string): string {
  const clean = objectName.replace(/^\/+/, "");
  return `${UPLOAD_BASE_URL.replace(/\/+$/, "")}/${clean}`;
}

export function getFileStream(objectName: string): ReadStream {
  return createReadStream(safeResolve(objectName));
}

export async function getFileStat(objectName: string) {
  return fs.stat(safeResolve(objectName));
}

export async function deleteFile(objectName: string): Promise<void> {
  const target = safeResolve(objectName);
  await fs.unlink(target).catch((err) => {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  });
  // Best-effort removal of the metadata sidecar.
  await fs.unlink(`${target}.meta.json`).catch(() => {});
}

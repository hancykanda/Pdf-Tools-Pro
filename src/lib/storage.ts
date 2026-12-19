/**
 * Pluggable object storage with two interchangeable backends:
 *
 *   - `local` (default): files under `UPLOAD_DIR`, served at `UPLOAD_BASE_URL`.
 *   - `s3`: any S3-compatible service — AWS S3, Cloudflare R2, Backblaze B2,
 *     MinIO, etc. — via the AWS SDK v3 `S3Client`.
 *
 * The exported surface is identical for both backends so call sites do not
 * need to know which one is active. Select the backend with STORAGE_DRIVER.
 *
 * ---------------------------------------------------------------------------
 * S3 / R2 / B2 environment variables
 * ---------------------------------------------------------------------------
 *   STORAGE_DRIVER=s3
 *   S3_ENDPOINT            e.g. https://<account>.r2.cloudflarestorage.com
 *                          or https://s3.us-west-002.backblazeb2.com
 *                          (omit for AWS S3)
 *   S3_REGION              e.g. auto (R2), us-west-002 (B2), us-east-1 (AWS)
 *   S3_BUCKET              bucket name
 *   S3_ACCESS_KEY_ID       access key / application key id
 *   S3_SECRET_ACCESS_KEY   secret key / application key
 *   S3_FORCE_PATH_STYLE    "true" for B2 (and most non-AWS endpoints)
 *   S3_PUBLIC_BASE_URL     public URL prefix for objects, e.g.
 *                          https://cdn.example.com  or
 *                          https://<bucket>.s3.us-west-002.backblazeb2.com
 *   S3_KEY_PREFIX          optional key prefix, e.g. "uploads/"
 */
import { promises as fs, createReadStream, type ReadStream } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DRIVER = (process.env.STORAGE_DRIVER || "local").toLowerCase();

/* ----------------------------- shared helpers ---------------------------- */

/** Hard cap on a single upload (default 50 MB), mirrored from the sidecar. */
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 50 * 1024 * 1024);

/** Build a collision-free, traversal-safe key from an original filename. */
export function generateUploadKey(filename?: string): string {
  const ext = filename ? path.extname(filename).toLowerCase().slice(0, 12) : "";
  return `${randomUUID()}${ext}`;
}

function assertSize(size: number): void {
  if (size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `File too large (max ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))} MB)`,
    );
  }
}

function isS3(): boolean {
  return DRIVER === "s3";
}

/* ------------------------------- local backend --------------------------- */

const UPLOAD_DIR = process.env.UPLOAD_DIR || "public/uploads";
const UPLOAD_BASE_URL = process.env.UPLOAD_BASE_URL || "/uploads";

/** Absolute, normalized root of the uploads directory. */
const ROOT = path.resolve(process.cwd(), UPLOAD_DIR);

/** Resolve `objectName` to an absolute path inside `ROOT`, rejecting escapes. */
function safeResolve(objectName: string): string {
  const target = path.resolve(ROOT, objectName);
  if (target !== ROOT && !target.startsWith(ROOT + path.sep)) {
    throw new Error(`Invalid object name (path traversal): ${objectName}`);
  }
  return target;
}

async function localEnsureDir(): Promise<void> {
  await fs.mkdir(ROOT, { recursive: true });
}

async function localUpload(
  objectName: string,
  buffer: Buffer,
  mimeType?: string,
  metadata?: Record<string, string>,
): Promise<string> {
  const target = safeResolve(objectName);
  // Keys may contain subdirectories (e.g. `userId/tool/name`); create parents.
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);

  // Persist optional metadata as a sidecar (mirrors S3 object metadata).
  if (mimeType || metadata) {
    const sidecar = `${target}.meta.json`;
    await fs.writeFile(
      sidecar,
      JSON.stringify({ contentType: mimeType ?? null, ...(metadata ?? {}) }, null, 2),
    );
  }
  return objectName;
}

function localGetUrl(objectName: string): string {
  const clean = objectName.replace(/^\/+/, "");
  return `${UPLOAD_BASE_URL.replace(/\/+$/, "")}/${clean}`;
}

function localGetStream(objectName: string): ReadStream {
  return createReadStream(safeResolve(objectName));
}

async function localGetStat(objectName: string) {
  return fs.stat(safeResolve(objectName));
}

async function localDelete(objectName: string): Promise<void> {
  const target = safeResolve(objectName);
  await fs.unlink(target).catch((err) => {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  });
  // Best-effort removal of the metadata sidecar.
  await fs.unlink(`${target}.meta.json`).catch(() => {});
}

/* --------------------------------- S3 backend --------------------------- */

type S3Module = typeof import("@aws-sdk/client-s3");

let s3ModulePromise: Promise<S3Module> | null = null;
/** Lazily load the SDK so the local-only deployment never pays for it. */
function s3sdk(): Promise<S3Module> {
  if (!s3ModulePromise) {
    s3ModulePromise = import("@aws-sdk/client-s3");
  }
  return s3ModulePromise;
}

let s3ClientPromise: Promise<import("@aws-sdk/client-s3").S3Client> | null = null;

function s3Config() {
  const bucket = process.env.S3_BUCKET;
  if (!bucket) {
    throw new Error(
      "S3_BUCKET is required when STORAGE_DRIVER=s3 (Cloudflare R2 / Backblaze B2 / AWS S3)",
    );
  }
  return {
    bucket,
    endpoint: process.env.S3_ENDPOINT || undefined,
    region: process.env.S3_REGION || "auto",
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    keyPrefix: (process.env.S3_KEY_PREFIX || "").replace(/^\/+|\/+$/g, ""),
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL?.replace(/\/+$/, "") || "",
  };
}

async function getS3Client() {
  if (!s3ClientPromise) {
    const cfg = s3Config();
    const { S3Client } = await s3sdk();
    s3ClientPromise = Promise.resolve(
      new S3Client({
        region: cfg.region,
        ...(cfg.endpoint ? { endpoint: cfg.endpoint } : {}),
        forcePathStyle: cfg.forcePathStyle,
        credentials: {
          accessKeyId: cfg.accessKeyId,
          secretAccessKey: cfg.secretAccessKey,
        },
      }),
    );
  }
  return s3ClientPromise;
}

function s3Key(objectName: string): string {
  const cfg = s3Config();
  const clean = objectName.replace(/^\/+/, "");
  if (!clean) throw new Error("Invalid object name");
  return cfg.keyPrefix ? `${cfg.keyPrefix}/${clean}` : clean;
}

async function s3EnsureDir(): Promise<void> {
  // S3 has no directories; nothing to create. Touch the client so a bad
  // configuration fails early with a clear error rather than on first upload.
  await getS3Client();
}

async function s3Upload(
  objectName: string,
  buffer: Buffer,
  mimeType?: string,
  metadata?: Record<string, string>,
): Promise<string> {
  const cfg = s3Config();
  const { PutObjectCommand } = await s3sdk();
  const client = await getS3Client();
  const sanitizedMetadata: Record<string, string> = {};
  for (const [key, value] of Object.entries(metadata ?? {})) {
    // S3 metadata keys must be US-ASCII header-safe tokens.
    sanitizedMetadata[key.replace(/[^a-zA-Z0-9_-]/g, "_")] = String(value);
  }
  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: s3Key(objectName),
      Body: buffer,
      ContentType: mimeType || "application/octet-stream",
      ...(Object.keys(sanitizedMetadata).length
        ? { Metadata: sanitizedMetadata }
        : {}),
    }),
  );
  return objectName;
}

function s3GetUrl(objectName: string): string {
  const cfg = s3Config();
  const key = s3Key(objectName);
  if (cfg.publicBaseUrl) {
    return `${cfg.publicBaseUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }
  // Standard virtual-hosted S3 URL (works for AWS and public B2/R2 buckets
  // when no custom public domain has been configured).
  const base = cfg.endpoint
    ? `${cfg.endpoint.replace(/\/+$/, "")}${cfg.forcePathStyle ? `/${cfg.bucket}` : ""}`
    : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com`;
  return `${base}${cfg.forcePathStyle ? "" : `/${cfg.bucket}`}/${key
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

async function s3GetStream(objectName: string): Promise<ReadStream | AsyncIterable<Buffer>> {
  const cfg = s3Config();
  const { GetObjectCommand } = await s3sdk();
  const client = await getS3Client();
  const result = await client.send(
    new GetObjectCommand({ Bucket: cfg.bucket, Key: s3Key(objectName) }),
  );
  if (!result.Body) throw new Error(`Object not found: ${objectName}`);
  // The SDK body is a Node readable stream in the runtime used here.
  return result.Body as unknown as AsyncIterable<Buffer>;
}

async function s3GetStat(objectName: string) {
  const cfg = s3Config();
  const { HeadObjectCommand } = await s3sdk();
  const client = await getS3Client();
  const result = await client.send(
    new HeadObjectCommand({ Bucket: cfg.bucket, Key: s3Key(objectName) }),
  );
  return {
    size: result.ContentLength ?? 0,
    mtime: result.LastModified ?? new Date(0),
    contentType: result.ContentType,
  };
}

async function s3Delete(objectName: string): Promise<void> {
  const cfg = s3Config();
  const { DeleteObjectCommand } = await s3sdk();
  const client = await getS3Client();
  await client.send(
    new DeleteObjectCommand({ Bucket: cfg.bucket, Key: s3Key(objectName) }),
  );
}

/* --------------------------- public API (backend-agnostic) --------------- */

export async function ensureDir(): Promise<void> {
  return isS3() ? s3EnsureDir() : localEnsureDir();
}

export async function uploadFile(
  objectName: string,
  buffer: Buffer,
  size: number,
  mimeType?: string,
  metadata?: Record<string, string>,
): Promise<string> {
  assertSize(size);
  return isS3()
    ? s3Upload(objectName, buffer, mimeType, metadata)
    : localUpload(objectName, buffer, mimeType, metadata);
}

/** Public URL for a stored object. */
export function getFileUrl(objectName: string): string {
  return isS3() ? s3GetUrl(objectName) : localGetUrl(objectName);
}

export async function getFileStream(
  objectName: string,
): Promise<ReadStream | AsyncIterable<Buffer>> {
  return isS3() ? s3GetStream(objectName) : localGetStream(objectName);
}

export async function getFileStat(objectName: string) {
  return isS3() ? s3GetStat(objectName) : localGetStat(objectName);
}

export async function deleteFile(objectName: string): Promise<void> {
  return isS3() ? s3Delete(objectName) : localDelete(objectName);
}

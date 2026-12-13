/**
 * One-time migration: copy existing local uploads to the configured
 * S3-compatible bucket (Cloudflare R2 / Backblaze B2 / AWS S3).
 *
 * Run with the S3_* variables exported and STORAGE_DRIVER=s3:
 *   set -a; source .env; set +a
 *   STORAGE_DRIVER=s3 npx tsx scripts/migrate-storage-to-s3.ts
 *
 * Object keys are preserved exactly (so DB records containing keys continue
 * to work). `.meta.json` sidecars are uploaded as S3 object metadata instead
 * of as standalone objects. Existing remote objects are overwritten by design
 * so the script is safe to re-run.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';

const bucket = process.env.S3_BUCKET;
const endpoint = process.env.S3_ENDPOINT || undefined;
const region = process.env.S3_REGION || 'auto';
const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === 'true';
const keyPrefix = (process.env.S3_KEY_PREFIX || '').replace(/^\/+|\/+$/g, '');
const uploadDir = process.env.UPLOAD_DIR || 'public/uploads';
const root = path.resolve(process.cwd(), uploadDir);

if (!bucket) throw new Error('S3_BUCKET is required');
if (!process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
  throw new Error('S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required');
}

const client = new S3Client({
  region,
  ...(endpoint ? { endpoint } : {}),
  forcePathStyle,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
});

async function walk(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files;
}

async function main() {
  let files = await walk(root);
  // Skip metadata sidecars; they are folded into object metadata below.
  files = files.filter((f) => !f.endsWith('.meta.json'));
  console.log(`Found ${files.length} objects to migrate from ${root}`);

  let uploaded = 0;
  for (const file of files) {
    const key = path.relative(root, file).split(path.sep).join('/');
    const remoteKey = keyPrefix ? `${keyPrefix}/${key}` : key;
    const body = await fs.readFile(file);

    let contentType = 'application/octet-stream';
    const sidecarPath = `${file}.meta.json`;
    let metadata: Record<string, string> = {};
    try {
      const sidecar = JSON.parse(await fs.readFile(sidecarPath, 'utf8'));
      if (typeof sidecar.contentType === 'string') contentType = sidecar.contentType;
      const rest = { ...sidecar };
      delete rest.contentType;
      metadata = Object.fromEntries(
        Object.entries(rest).map(([k, v]) => [k.replace(/[^a-zA-Z0-9_-]/g, '_'), String(v)]),
      );
    } catch {
      // No sidecar — detect a few common types from the extension.
      const ext = path.extname(file).toLowerCase();
      if (ext === '.png') contentType = 'image/png';
      else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
      else if (ext === '.pdf') contentType = 'application/pdf';
      else if (ext === '.mp4') contentType = 'video/mp4';
    }

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: remoteKey,
        Body: body,
        ContentType: contentType,
        ...(Object.keys(metadata).length ? { Metadata: metadata } : {}),
      }),
    );
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key: remoteKey }));
    uploaded++;
    console.log(`  [ok] ${key} -> ${remoteKey} (${body.length} bytes, ${contentType})`);
  }
  console.log(`Migrated ${uploaded}/${files.length} objects to s3://${bucket}/${keyPrefix}`);
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

/**
 * After renaming resources in the DB, ensure the object exists in storage
 * under the NEW fileUrl key. For resources whose old R2 key is missing,
 * re-download the file straight from Google Drive.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/sync-renamed-to-r2.ts          # dry run
 *   npx tsx scripts/sync-renamed-to-r2.ts --apply  # do it
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { getFileStream, uploadFile, getFileStat } from '../src/lib/storage';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const BASE = 'https://drive.usercontent.google.com/download';

function driveId(f: string): string | null {
  if (f.startsWith('gdrive:')) return f.slice(7).trim() || null;
  const m = f.match(/([A-Za-z0-9_-]{25,44})(?:\.pdf)?$/);
  return m ? m[1] : null;
}

async function fromDrive(id: string): Promise<Buffer | null> {
  try {
    const { stdout } = await exec('curl', [
      '-sL', '--max-time', '120', '-o', '/tmp/opencode/dl.bin',
      `${BASE}?id=${id}&export=download&confirm=t`,
    ], { maxBuffer: 1024 * 1024 });
    void stdout;
    return await fs.readFile('/tmp/opencode/dl.bin');
  } catch {
    return null;
  }
}

async function main() {
  const all = await prisma.resource.findMany({
    where: { published: true },
    select: { id: true, fileName: true, fileUrl: true, sourceUrl: true },
  });
  let ok = 0, downloaded = 0, failed = 0, skipped = 0;

  for (const r of all) {
    const key = r.fileUrl;
    if (!key?.startsWith('resources/')) { skipped++; continue; }

    // Does the new key already contain the object?
    let exists = false;
    try { await getFileStat(key); exists = true; } catch { /* missing */ }
    if (exists) { skipped++; continue; }

    console.log(`  ${r.id} -> ${key}`);
    if (!APPLY) { ok++; continue; }

    // Try the old Drive ID as a source first (DB sourceUrl), else any ID in old fileUrl.
    const id = driveId(r.sourceUrl ?? '') || driveId(r.fileUrl) || driveId(r.fileName);
    let buf: Buffer | null = null;
    if (id) {
      console.log(`    downloading from Drive id ${id}`);
      buf = await fromDrive(id);
      if (buf) downloaded++;
    }
    if (!buf || buf.length < 1024) {
      console.log('    [failed] no source file available');
      failed++;
      continue;
    }
    try {
      await uploadFile(key, buf, buf.length, 'application/pdf');
      ok++;
    } catch (e) {
      console.log(`    [upload failed] ${e instanceof Error ? e.message : e}`);
      failed++;
    }
  }

  console.log(APPLY
    ? `Uploaded/verified ${ok}, downloaded from Drive ${downloaded}, failed ${failed}, skipped ${skipped}`
    : `Dry run — ${ok} objects missing from new keys. Use --apply.`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });

/**
 * Final pass: rename resources whose fileUrl is still a Google Drive ID.
 * Uses the ID embedded in fileUrl itself to fetch the original filename from
 * Drive's Content-Disposition header, then re-downloads and re-uploads the PDF
 * under a readable key, and updates the DB.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/fix-remaining-drive-names.ts          # dry run
 *   npx tsx scripts/fix-remaining-drive-names.ts --apply  # do it
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { uploadFile, getFileStat } from '../src/lib/storage';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const BASE = 'https://drive.usercontent.google.com/download';
const TMP = '/tmp/opencode/final-names';

function isDriveId(base: string): boolean {
  return /^[A-Za-z0-9_-]{25,44}$/.test(base) && !base.includes('_') && !/[aeiou]{3}/i.test(base);
}

function driveIdFromUrl(fileUrl: string): string | null {
  const base = (fileUrl.split('/').pop() || '').replace(/\.pdf$/i, '');
  return isDriveId(base) ? base : null;
}

async function originalName(id: string): Promise<string | null> {
  try {
    const { stdout } = await exec('curl', ['-sIL', '--max-time', '25', `${BASE}?id=${id}&export=download&confirm=t`], { maxBuffer: 1024 * 1024 });
    const star = stdout.match(/filename\*=UTF-8''([^\r\n;]+)/i);
    if (star) {
      try { return decodeURIComponent(star[1]).replace(/[\\/]/g, '_').slice(0, 180); } catch { /* fall through */ }
    }
    const m = stdout.match(/content-disposition:\s*attachment;\s*filename="?([^"\r\n]+)"?/i);
    if (!m) return null;
    let n = decodeURIComponent(m[1].trim()).replace(/^"|"$/g, '').replace(/[\\/]/g, '_');
    if (!/\.pdf$/i.test(n)) n += '.pdf';
    n = n.replace(/wazaelimu\.com/gi, '').replace(/\s+/g, ' ').replace(/\s*-\s*\.pdf$/i, '.pdf').trim();
    return n.slice(0, 180);
  } catch {
    return null;
  }
}

function slug(n: string): string {
  return n.replace(/\.pdf$/i, '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_') + '.pdf';
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  const all = await prisma.resource.findMany({
    where: { published: true },
    select: { id: true, title: true, fileName: true, fileUrl: true, sourceUrl: true },
  });
  const targets = all.filter((r) => driveIdFromUrl(r.fileUrl));
  console.log(`Found ${targets.length} resources still using Drive IDs`);

  let ok = 0, failed = 0;
  const seen = new Map<string, string>();

  for (const r of targets) {
    const id = driveIdFromUrl(r.fileUrl)!;
    const name = await originalName(id);
    if (!name) { console.log(`  [no name] ${r.id} (${id})`); failed++; continue; }

    let keyName = slug(name);
    let key = `resources/${keyName}`;
    if (seen.has(key) && seen.get(key) !== r.id) {
      keyName = `${keyName.replace(/\.pdf$/, '')}_${r.id.slice(-6)}.pdf`;
      key = `resources/${keyName}`;
    }
    seen.set(key, r.id);

    console.log(`  ${r.id}: ${r.fileUrl}`);
    console.log(`    -> ${name} | ${key}`);
    if (!APPLY) { ok++; continue; }

    try {
      const dest = `${TMP}/${id}.pdf`;
      await exec('curl', ['-sL', '--max-time', '180', '-o', dest, `${BASE}?id=${id}&export=download&confirm=t`], { maxBuffer: 1024 * 1024 });
      const buf = await fs.readFile(dest);
      if (buf.length < 1024) throw new Error('downloaded file too small');
      await uploadFile(key, buf, buf.length, 'application/pdf');
      await prisma.resource.update({
        where: { id: r.id },
        data: { fileName: name, fileUrl: key, fileSize: buf.length },
      });
      await fs.unlink(dest).catch(() => {});
      ok++;
    } catch (e) {
      console.log(`    [failed] ${e instanceof Error ? e.message : e}`);
      failed++;
    }
  }

  console.log(APPLY ? `Renamed ${ok}, failed ${failed}` : `Dry run — ${ok} would be renamed`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });

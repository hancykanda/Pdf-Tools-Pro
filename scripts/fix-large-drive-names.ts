/**
 * Last resort for the 8 oversized resources still named by Drive ID:
 * download from Drive, compress with Ghostscript (/ebook), upload under the
 * readable original name, update DB.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/fix-large-drive-names.ts
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { uploadFile } from '../src/lib/storage';

const exec = promisify(execFile);
const BASE = 'https://drive.usercontent.google.com/download';
const TMP = '/tmp/opencode/large-fix';

function isDriveId(base: string): boolean {
  return /^[A-Za-z0-9_-]{28,44}$/.test(base) && !base.includes('_') && !/[aeiou]{3}/i.test(base);
}

async function originalName(id: string): Promise<string | null> {
  const { stdout } = await exec('curl', ['-sIL', '--max-time', '25', `${BASE}?id=${id}&export=download&confirm=t`], { maxBuffer: 1024 * 1024 });
  const m = stdout.match(/content-disposition:\s*attachment;\s*filename="?([^"\r\n]+)"?/i);
  if (!m) return null;
  let n = decodeURIComponent(m[1].trim()).replace(/^"|"$/g, '')
    .replace(/wazaelimu\.com/gi, '').replace(/\s+/g, ' ').replace(/\s*-\s*\.pdf$/i, '.pdf').trim();
  if (!/\.pdf$/i.test(n)) n += '.pdf';
  return n.slice(0, 180);
}
function slug(n: string): string {
  return n.replace(/\.pdf$/i, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_') + '.pdf';
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  const all = await prisma.resource.findMany({ where: { published: true }, select: { id: true, fileUrl: true } });
  const targets = all.filter((r) => isDriveId((r.fileUrl.split('/').pop() || '').replace(/\.pdf$/i, '')));
  console.log(`Found ${targets.length} oversized Drive-named resources`);

  const seen = new Map<string, string>();
  let ok = 0, failed = 0;
  for (const r of targets) {
    const id = (r.fileUrl.split('/').pop() || '').replace(/\.pdf$/i, '');
    const name = await originalName(id);
    if (!name) { console.log(`  [no name] ${r.id}`); failed++; continue; }
    let keyName = slug(name);
    let key = `resources/${keyName}`;
    if (seen.has(key)) { keyName = `${keyName.replace(/\.pdf$/, '')}_${r.id.slice(-6)}.pdf`; key = `resources/${keyName}`; }
    seen.set(key, r.id);

    console.log(`  ${r.id}: ${id} -> ${name} | ${key}`);
    try {
      const raw = `${TMP}/${id}.pdf`;
      const small = `${TMP}/${id}-small.pdf`;
      await exec('curl', ['-sL', '--max-time', '240', '-o', raw, `${BASE}?id=${id}&export=download&confirm=t`], { maxBuffer: 1024 * 1024 });
      let buf: Buffer = Buffer.alloc(0);
      for (const preset of ['/ebook', '/screen']) {
        await exec('gs', ['-sDEVICE=pdfwrite', '-dCompatibilityLevel=1.4', `-dPDFSETTINGS=${preset}`, '-dNOPAUSE', '-dQUIET', '-dBATCH', `-sOutputFile=${small}`, raw], { maxBuffer: 4 * 1024 * 1024, timeout: 300_000 });
        buf = await fs.readFile(small);
        if (buf.length <= 50 * 1024 * 1024) break;
        console.log(`    ${preset} still ${buf.length} bytes, trying stronger...`);
      }
      if (buf!.length > Number(process.env.MAX_UPLOAD_BYTES || 50 * 1024 * 1024)) {
        // Final fallback: upload the original file (limit may have been raised).
        console.log('    using original uncompressed file');
        buf = await fs.readFile(raw);
      }
      if (buf!.length > Number(process.env.MAX_UPLOAD_BYTES || 50 * 1024 * 1024)) throw new Error(`still too large: ${buf!.length}`);
      await uploadFile(key, buf, buf.length, 'application/pdf');
      await prisma.resource.update({ where: { id: r.id }, data: { fileName: name, fileUrl: key, fileSize: buf.length } });
      await fs.unlink(raw).catch(() => {});
      await fs.unlink(small).catch(() => {});
      ok++;
    } catch (e) {
      console.log(`    [failed] ${e instanceof Error ? e.message : e}`);
      failed++;
    }
  }
  console.log(`Renamed ${ok}, failed ${failed}`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });

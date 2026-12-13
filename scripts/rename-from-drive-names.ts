/**
 * Rename stored resources using the ORIGINAL file names from Google Drive.
 *
 * Google Drive's download endpoint returns a Content-Disposition header with
 * the real uploaded filename, e.g.
 *   "Afya na Mazingira Kitabu cha Mwanafunzi Darasa la Kwanza.pdf"
 * We use that name for both `fileName` (display/download) and `fileUrl`
 * (R2 object key, URL-friendly slug), replacing opaque Drive IDs like
 * `resources/1zORr6xCEij5cnZkO9wvaWvJpJ-XmI6Lp.pdf`.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/rename-from-drive-names.ts            # dry run
 *   npx tsx scripts/rename-from-drive-names.ts --apply    # copy + update + cleanup
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { getFileStream, uploadFile, deleteFile } from '../src/lib/storage';

const execFileAsync = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const TMP = '/tmp/opencode/drive-rename';

function driveId(fileUrl: string, sourceUrl: string | null): string | null {
  let m = fileUrl.match(/([a-zA-Z0-9_-]{25,})\.pdf$/);
  if (m) return m[1];
  m = sourceUrl?.match(/gdrive:([a-zA-Z0-9_-]+)/) ?? null;
  return m ? m[1] : null;
}

async function originalName(id: string): Promise<string | null> {
  try {
    const { stdout } = await execFileAsync('curl', [
      '-sIL', '--max-time', '20',
      `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`,
    ], { maxBuffer: 1024 * 1024 });
    const m = stdout.match(/content-disposition:\s*attachment;\s*filename="?([^"\r\n]+)"?/i);
    if (!m) return null;
    let name = decodeURIComponent(m[1].trim()).replace(/^\"+|\"+$/g, '');
    // Decode RFC 5987 filename* if present.
    const star = stdout.match(/filename\*=UTF-8''([^\r\n;]+)/i);
    if (star) {
      try { name = decodeURIComponent(star[1]); } catch { /* keep original */ }
    }
    if (!/\.pdf$/i.test(name)) name += '.pdf';
    return name.replace(/[\\/]/g, '_').slice(0, 180);
  } catch {
    return null;
  }
}

function slug(name: string): string {
  return name
    .replace(/\.pdf$/i, '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_') + '.pdf';
}

async function main() {
  await fs.mkdir(TMP, { recursive: true });
  const resources = await prisma.resource.findMany({
    where: { published: true },
    select: { id: true, title: true, fileName: true, fileUrl: true, sourceUrl: true },
  });
  console.log(`Checking ${resources.length} published resources`);

  let updated = 0, skipped = 0, failed = 0;
  const seen = new Map<string, string>();

  for (const r of resources) {
    const id = driveId(r.fileUrl, r.sourceUrl);
    if (!id) { skipped++; continue; }

    const name = await originalName(id);
    if (!name) { skipped++; continue; }

    const keyName = slug(name);
    let key = `resources/${keyName}`;
    if (seen.has(key) && seen.get(key) !== r.id) {
      key = `resources/${keyName.replace(/\.pdf$/, '')}_${r.id.slice(-6)}.pdf`;
    }
    seen.set(key, r.id);

    if (r.fileName === name && r.fileUrl === key) { skipped++; continue; }

    console.log(`  ${r.id}`);
    console.log(`    old: ${r.fileName} -> ${r.fileUrl}`);
    console.log(`    new: ${name} -> ${key}`);

    if (!APPLY) { updated++; continue; }

    try {
      const stream = await getFileStream(r.fileUrl);
      const chunks: Buffer[] = [];
      for await (const c of stream) chunks.push(Buffer.from(c));
      const buf = Buffer.concat(chunks);
      await uploadFile(key, buf, buf.length, 'application/pdf');
      await prisma.resource.update({
        where: { id: r.id },
        data: { fileName: name, fileUrl: key },
      });
      if (r.fileUrl !== key) await deleteFile(r.fileUrl).catch(() => {});
      updated++;
    } catch (e) {
      console.log(`    [failed] ${e instanceof Error ? e.message : e}`);
      failed++;
    }
  }

  console.log(APPLY ? `Renamed ${updated} resources` : `Dry run — ${updated} would be renamed. Use --apply.`);
  console.log(`Skipped ${skipped}, failed ${failed}`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });

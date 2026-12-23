/** Convert already-downloaded verbatim .htm/.html mirror files to .htm.gz
 *  (gzip_static serves exact original bytes) and remove the raw duplicate. */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(process.cwd(), 'public', 'exam-results');
let count = 0;

async function walk(dir: string) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      await walk(p);
    } else if (/\.htm(l)?$/i.test(e.name) && !e.name.endsWith('.gz')) {
      const buf = await fs.readFile(p);
      await fs.writeFile(p + '.gz', zlib.gzipSync(buf, { level: 6 }));
      await fs.unlink(p);
      count++;
      if (count % 5000 === 0) console.log('compressed', count);
    }
  }
}

walk(ROOT).then(() => console.log('TOTAL compressed:', count)).catch((e) => { console.error(e); process.exit(1); });

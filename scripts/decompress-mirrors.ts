/** Decompress local .htm.gz mirror files back to verbatim .htm (nginx gzip on
 *  handles transfer compression; sub_filter can inject the PDF button). */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(process.cwd(), 'public', 'exam-results');
let count = 0;
async function walk(d: string) {
  for (const e of await fs.readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) await walk(p);
    else if (p.endsWith('.gz')) {
      const out = p.slice(0, -3);
      await fs.writeFile(out, zlib.gunzipSync(await fs.readFile(p)));
      await fs.unlink(p);
      count++;
      if (count % 50000 === 0) console.log('decompressed', count);
    }
  }
}
walk(ROOT).then(() => console.log('TOTAL decompressed:', count)).catch((e) => { console.error(e); process.exit(1); });

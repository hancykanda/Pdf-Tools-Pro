/**
 * Upload note images to R2 (uploads/notes_images/) and import formatted HTML
 * into Resource.contentHtml with image src rewritten to R2 public URLs.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { uploadFile, getFileUrl } from '../src/lib/storage';
import { prisma } from '../src/lib/prisma';

process.env.MAX_UPLOAD_BYTES = String(50 * 1024 * 1024);

const HTML_PATH = '/tmp/opencode/waza_formatted_html.json';
const IMG_MAP_PATH = '/tmp/opencode/waza_image_map.json';
const IMG_DIR = '/tmp/opencode/waza_images';
const PUBLIC_BASE = process.env.S3_PUBLIC_BASE_URL || '';

async function main() {
  const htmlMap = JSON.parse(await fs.readFile(HTML_PATH, 'utf8')) as Record<string, string>;
  const imageMap = JSON.parse(await fs.readFile(IMG_MAP_PATH, 'utf8')) as Record<string, string>;
  console.log(`Uploading ${Object.keys(imageMap).length} images to R2…`);
  const urlMap: Record<string, string> = {};
  let uploaded = 0;
  for (const [fname, origUrl] of Object.entries(imageMap)) {
    const local = path.join(IMG_DIR, fname);
    try {
      const buffer = await fs.readFile(local);
      const key = `uploads/notes_images/${fname}`;
      await uploadFile(key, buffer, buffer.length);
      urlMap[fname] = getFileUrl(key);
      uploaded++;
      if (uploaded % 50 === 0) console.log(`  uploaded ${uploaded} images…`);
    } catch (e) {
      console.error(`Image fail ${fname}:`, e instanceof Error ? e.message.slice(0, 80) : e);
    }
  }

  console.log(`Importing formatted HTML for ${Object.keys(htmlMap).length} pages…`);
  let updated = 0;
  for (const [pid, rawHtml] of Object.entries(htmlMap)) {
    let html = rawHtml;
    for (const [fname, r2url] of Object.entries(urlMap)) {
      html = html.split(`LOCALIMG::${fname}`).join(r2url);
    }
    const resource = await prisma.resource.findFirst({
      where: { sourceUrl: `wazaelimu:${pid}` }, select: { id: true },
    });
    if (!resource) continue;
    await prisma.resource.update({
      where: { id: resource.id },
      data: { contentHtml: html.slice(0, 16_000_000) },
    });
    updated++;
    if (updated % 200 === 0) console.log(`  imported ${updated}…`);
  }
  console.log(`DONE: ${uploaded} images uploaded, ${updated} pages formatted`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });

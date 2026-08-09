import { readFileSync } from 'node:fs';
import { pdfToImages } from '../src/lib/pdftoppm';
import { detectSafeZone } from '../src/lib/examOcr';

function pngSize(buf: Buffer) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

async function main() {
  const path = process.argv[2];
  if (!path) {
    console.error('usage: tsx test-boundary.ts <pdf>');
    process.exit(1);
  }
  const pdf = readFileSync(path);
  const raster = await pdfToImages(pdf, { dpi: 150, format: 'png', firstPage: 1, lastPage: 1 });
  const img = raster.images[0];
  const { width, height } = pngSize(img);
  const zone = await detectSafeZone(img, width, height);
  console.log(`FILE: ${path}`);
  console.log(`IMG : ${width}x${height}px`);
  console.log(`BOUNDARY y=${zone.safeZonePx}px  = ${(zone.safeZoneFraction * 100).toFixed(1)}% of page height`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

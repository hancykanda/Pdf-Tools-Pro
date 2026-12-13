import { chromium } from 'playwright';
const ids = ['s3532', 's4964', 'vpjo0L', 's4466', 's3646', 's4014', 's5419', 'S1998'];
const b = await chromium.launch({ headless: true });
const p = await b.newPage();
for (const id of ids) {
  for (const kind of ['school-gallery', 'classrooms-details', 'dormitories-details', 'sports-details']) {
    const url = kind === 'school-gallery'
      ? `https://www.school.co.tz/school-gallery/${id}`
      : `https://www.school.co.tz/${id}/${kind}`;
    try {
      await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const imgs = await p.evaluate(() => Array.from(document.images).map((i) => i.src).filter((s) => /\/uploads\//i.test(s) && !/school_logo/i.test(s)));
      const noData = (await p.content()).match(/No Uploaded Pictures|No images|empty/i);
      if (imgs.length) console.log(`${id} ${kind}: ${imgs.length} images -> ${imgs.slice(0, 3).join(', ')}`);
      else console.log(`${id} ${kind}: none${noData ? ' (source says no data)' : ''}`);
    } catch (e) { console.log(`${id} ${kind}: error ${e.message.slice(0, 60)}`); }
  }
}
await b.close();

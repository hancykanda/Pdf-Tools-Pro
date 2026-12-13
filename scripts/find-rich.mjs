import { chromium } from 'playwright';
const ids = ['s3532', 's4964', 'vpjo0L', 's4466', 's3646', 's4014', 's5419', 'S1998', 's4678', 's4281'];
const b = await chromium.launch({ headless: true });
const p = await b.newPage();
for (const id of ids) {
  for (const [label, path] of [['fee', 'primary-level-fee'], ['necta7', 'standard-seven-results'], ['necta4', 'standard-four-results']]) {
    try {
      await p.goto(`https://www.school.co.tz/${id}/${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const text = await p.evaluate(() => {
        const d = document.querySelector('.tab-content, #content, .content') || document.body;
        return (d.innerText || '').replace(/\s+/g, ' ').slice(0, 300);
      });
      const hasReal = !/No Data Uploaded Yet|No Uploaded Pictures/i.test(text);
      if (hasReal) console.log(`${id} ${label}: ${text.slice(0, 180)}`);
    } catch {}
  }
}
await b.close();

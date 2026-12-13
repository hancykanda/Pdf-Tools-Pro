import { chromium } from 'playwright';
const url = process.argv[2] || 'https://zevpdf.com/schools/school/acacia-secondary-school';
const out = process.argv[3] || '/tmp/opencode/school-detail.png';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log('saved', out);

/**
 * Inspect every tab of a school.co.tz profile with a real browser.
 * Usage: node scripts/inspect-school-profile.mjs s4964
 */
import { chromium } from 'playwright';

const id = process.argv[2] || 's4964';
const base = 'https://www.school.co.tz';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const tabs = [
  ['Basic Info', `${base}/${id}/school-profile`],
  ['Subjects', `${base}/${id}/academics`],
  ['Standard 7 NECTA', `${base}/${id}/standard-seven-results`],
  ['Standard 4 NECTA', `${base}/${id}/standard-four-results`],
  ['Classrooms', `${base}/${id}/classrooms-details`],
  ['Dormitories', `${base}/${id}/dormitories-details`],
  ['Sports', `${base}/${id}/sports-details`],
  ['Others', `${base}/${id}/other-details`],
  ['Primary Fee', `${base}/${id}/primary-level-fee`],
  ['Nursery Fee', `${base}/${id}/nursery-level-fee`],
  ['Gallery', `${base}/${base.includes('gallery') ? '' : ''}${base}/school-gallery/${id}`],
];

for (const [name, url] of tabs) {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(1200);
    const title = await page.title();
    // Grab the main content area text, stripping nav/footer noise.
    const text = await page.evaluate(() => {
      const selectors = ['.profile_aboutSchool', '.aboutSchool', '.search_output', '.profile_scontacts', '.tab-content', '#content', 'main', 'article'];
      let el = null;
      for (const s of selectors) {
        const found = document.querySelector(s);
        if (found && (found.textContent || '').trim().length > 30) { el = found; break; }
      }
      const target = el || document.body;
      return (target.innerText || '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
    });
    const images = await page.evaluate(() =>
      Array.from(document.images)
        .map((i) => i.src)
        .filter((s) => /\/uploads\//i.test(s))
        .slice(0, 20),
    );
    console.log(`\n===== ${name} =====`);
    console.log('URL:', url);
    console.log('TITLE:', title);
    console.log('IMAGES:', images.join('\n  ') || '(none)');
    console.log('TEXT:\n', text || '(empty)');
  } catch (e) {
    console.log(`\n===== ${name} ===== ERROR: ${e.message}`);
  }
}
await browser.close();

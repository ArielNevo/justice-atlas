// בדיקת נגישות אוטומטית בכל העמודים הראשיים, במחשב, בנייד ובהגדלה של 200% (רוחב 640), ומעבר מקלדת על דף הפתיחה והיחידות.
// דורש את axe מהכלים של שער האיכות: SITE_GATE_HOME או ‎~/.cache/ariel-site
import { launch, openAtlas, go } from './browser.mjs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
const axe = readFileSync(join(process.env.SITE_GATE_HOME ?? join(homedir(), '.cache/ariel-site'), 'node_modules/axe-core/axe.min.js'), 'utf8');
const PAGES = ['/', '/units', '/units?area=staff', '/units?view=table', '/people', '/rights', '/overview', '/journeys', '/topics', '/data', '/value', '/data-ai'];
const b = await launch();
let bad = 0;
for (const width of [1280, 640, 390]) {
  const { ctx, page } = await openAtlas(b, { width, storage: { atlas_tour_seen: '1', atlas_perspective: '' }, reducedMotion: 'reduce' });
  await page.evaluate(axe);
  for (const p of PAGES) {
    await go(page, '#' + p, 900);
    const { v, over } = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
      return { v: r.violations.map((x) => `${x.id} (${x.impact}) ×${x.nodes.length}: ${x.nodes[0].target}`), over: document.documentElement.scrollWidth - innerWidth };
    });
    if (v.length || over > 0) bad++, console.log(width, p, over > 0 ? 'גלישה ' + over : '', v.join(' | '));
  }
  await ctx.close();
}
const { page } = await openAtlas(b, { storage: { atlas_tour_seen: '1', atlas_perspective: '' } });
const tabTo = async (sel) => {
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate((s) => document.activeElement?.matches(s), sel)) return true;
  }
  return false;
};
const want = (ok, t) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', t); };
await go(page, '#/', 1200);
want(await tabTo('.guide-bot'), 'מגיעים לבוט במקלדת');
await page.keyboard.press('Enter'); await page.waitForTimeout(900);
want(await page.locator('.agent-panel, .agent').first().isVisible(), 'Enter פותח את חלון הסרטון');
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
want(await page.evaluate(() => !document.querySelector('.agent-panel video')), 'Escape סוגר אותו');
await go(page, '#/units', 900); await go(page, '#/', 900);
want(await tabTo('.rg-tile'), 'מגיעים לזכויות במקלדת');
await page.keyboard.press('Enter'); await page.waitForTimeout(400);
want(await page.locator('.rg-detail').isVisible(), 'Enter פותח זכות');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
want(await page.evaluate(() => document.activeElement?.matches('.rg-tile')), 'Escape מחזיר לציור שממנו יצאנו');
await go(page, '#/units', 900);
want(await tabTo('.area-card'), 'מגיעים לתחום במקלדת');
await page.keyboard.press('Enter'); await page.waitForTimeout(400);
want(await page.locator('.area-detail').isVisible(), 'Enter פותח תחום');
want(await tabTo('.area-unit'), 'וממנו אל היחידות');
await b.close();
console.log(bad ? `${bad} ממצאים` : 'בלי ממצאים');
process.exit(bad ? 1 : 0);

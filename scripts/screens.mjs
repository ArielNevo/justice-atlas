// צילומי מסך של עמוד הבית, דף רישום מקרקעין וגלגל הזכויות, בדסקטופ ובמובייל.
// שימוש: node scripts/screens.mjs before|after   (שרת הפיתוח צריך לרוץ)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, launch, openAtlas, go } from './browser.mjs';

const label = process.argv[2] ?? 'after';
const out = join(ROOT, 'docs/screenshots', label);
mkdirSync(out, { recursive: true });
const SKIP_INTRO = { atlas_tour_seen: '1', atlas_perspective: '' };

const shots = [
  { name: 'home', hash: '#/' },
  { name: 'unit-land-registry', hash: '#/unit/land-registry' },
  { name: 'rights-wheel', hash: '#/rights', el: '#wheel' },
];

const browser = await launch();
for (const [dev, opts] of [['desktop', { width: 1280, height: 900 }], ['mobile', { width: 375, height: 812, mobile: true }]]) {
  const { ctx, page } = await openAtlas(browser, { ...opts, storage: SKIP_INTRO });
  for (const s of shots) {
    await go(page, s.hash, 2200);
    if (s.el) await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView(), s.el);
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(out, `${s.name}-${dev}.png`), fullPage: !s.el });
    console.log('saved', `${label}/${s.name}-${dev}.png`);
  }
  await ctx.close();
}
await browser.close();

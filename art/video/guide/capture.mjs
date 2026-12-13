// מצלם את מסכי האתר לסרטון ההתמצאות (1280×720, רזולוציה כפולה) ושומר גם את מיקומי הלחיצות.
import { launch, openAtlas, go, accessCode, BASE } from '../../../scripts/browser.mjs';
import { writeFileSync } from 'node:fs';
const D = 'art/out/guide/';
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, locale: 'he-IL', reducedMotion: 'reduce' });
await ctx.addInitScript(() => { localStorage.setItem('atlas_tour_seen', '1'); localStorage.setItem('atlas_perspective', ''); });
const page = await ctx.newPage();
await page.goto(BASE); await page.fill('#code', accessCode()); await page.keyboard.press('Enter');
await page.waitForSelector('header.header');
await page.addStyleTag({ content: 'html{scroll-behavior:auto!important} ::-webkit-scrollbar{display:none} input{caret-color:transparent} .guide-bot.corner{display:none!important}' });
const pos = {};
const at = async (name, loc) => { const r = await loc.boundingBox(); pos[name] = [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; };
const shot = async (n) => { if (!/^s\d/.test(n) && n !== 'menu') await page.evaluate(() => document.activeElement?.blur()); await page.screenshot({ path: D + n + '.png' }); };
const top = async (sel, d = 84) => { await page.evaluate(([s, d]) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY - d); }, [sel, d]); await page.waitForTimeout(900); };
await go(page, '#/', 1800); await page.mouse.move(640, 5);
await shot('home'); await at('tile', page.locator('.rg-tile').first()); await at('menu', page.locator('.nav .lens-menu button').first()); await at('search', page.locator('.header-tools [aria-label="חיפוש"]'));
await page.locator('.rg-tile').first().click(); await page.waitForTimeout(900); await shot('right');
await go(page, '#/units', 300); await go(page, '#/', 1500);
await page.locator('.nav .lens-menu button').first().click(); await page.waitForTimeout(400); await shot('menu'); await at('units', page.locator('.lens-pop a[href="#/units"]'));
await page.keyboard.press('Escape');
await go(page, '#/units', 1500); await top('.areas', 96); await page.mouse.move(640, 5); await shot('areas'); await at('area', page.locator('.area-card').nth(1));
await page.locator('.area-card').nth(1).click(); await page.waitForTimeout(700); await page.mouse.move(640, 5);
await page.evaluate(() => scrollBy(0, 330)); await page.waitForTimeout(600); await shot('area'); await at('unit', page.locator('.area-unit').nth(1));
await page.locator('.area-unit').nth(1).click(); await page.waitForTimeout(1500); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500); await shot('unit');
// עמוד האנשים: צילום ארוך בלי הכותרת הנצמדת, והכותרת בנפרד
await go(page, '#/people', 2000); await page.evaluate(async () => { for (let y = 0; y < 5000; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } });
await top('#people-staff', 84); await page.waitForTimeout(600);
await page.screenshot({ path: D + 'header.png', clip: { x: 0, y: 0, width: 1280, height: 65 } });
const y0 = await page.evaluate(() => { const y = document.querySelector('#people-staff').getBoundingClientRect().top + scrollY; document.querySelector('header.header').style.visibility = 'hidden'; return y; });
await page.screenshot({ path: D + 'people.png', fullPage: true, clip: { x: 0, y: y0 - 84, width: 1280, height: 2600 } });
await page.evaluate(() => { document.querySelector('header.header').style.visibility = ''; });
await go(page, '#/journeys', 1500); await page.mouse.move(640, 5); await top('.journey-card', 130); await shot('journeys'); await at('journey', page.locator('.journey-card').first());
await page.locator('.journey-card').first().click(); await page.waitForTimeout(1600); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500); await shot('journey');
await go(page, '#/', 1500); await page.click('.header-tools [aria-label="חיפוש"]'); await page.waitForTimeout(500); await shot('s0');
let q = ''; for (const ch of 'טאבו') { q += ch; await page.keyboard.type(ch); await page.waitForTimeout(450); await shot('s' + q.length); }
writeFileSync(D + 'pos.json', JSON.stringify(pos, null, 1)); console.log(pos);
await b.close();

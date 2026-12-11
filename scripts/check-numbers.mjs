// בדיקה: מספרי הכותרות באתר זהים לנתונים ב-data/build/atlas.json.
// מריצים מול שרת הפיתוח (npm run dev). הקוד נקלד רק על localhost, מתוך .env.local.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, openAtlas, go } from './browser.mjs';

const atlas = JSON.parse(readFileSync(fileURLToPath(new URL('../data/build/atlas.json', import.meta.url)), 'utf8'));
const t = atlas.totals;
const he = (n) => Math.round(n).toLocaleString('en-US');
const num = (s) => Number(String(s).replace(/[^\d.]/g, ''));
const results = [];
const check = (name, shown, expected) => results.push({ name, shown, expected, ok: String(shown).trim() === String(expected).trim() });

const b = await launch();
const { page } = await openAtlas(b, { width: 1280, height: 900, storage: { atlas_tour_seen: '1' } });

// דף הבית: שלושת המספרים
await go(page, '#/', 1800);
const stats = await page.$$eval('.stats-band .stat-value', (els) => els.map((e) => e.textContent.trim()));
check('בית: יחידות', stats[0], he(t.units));
check('בית: עובדים בפועל', stats[1], he(t.staffActual));
check('בית: שירותים', stats[2], he(t.services));
const metas = await page.$$eval('.stats-band .stat-meta', (els) => els.map((e) => e.textContent));
check('בית: מכנה העובדים', /ב-(\d+) מתוך (\d+)/.exec(metas[1])?.slice(1).join('/'), `${t.staffActualUnits}/${t.units}`);
check('בית: מכנה השירותים', /(\d+) מתוך (\d+)/.exec(metas[2])?.slice(1).join('/'), `${t.servicesWithData}/${t.services}`);
check('בית: מכנה הכרטיסיות', /(\d+) מתוך (\d+)/.exec(metas[0])?.slice(1).join('/'), `${t.unitsWithCard}/${t.units}`);

// תובנות: המספר בכותרת זהה לערך המחושב
await go(page, '#/insights', 1500);
const titles = await page.$$eval('.insights-grid h3, .insights-grid .ins-title', (els) => els.map((e) => e.textContent.trim()));
for (const i of atlas.insights) check(`תובנה ${i.id}`, titles.find((x) => x === i.title) ?? '(לא נמצאה)', i.title);
for (const i of atlas.insights) if (!i.title.includes(i.figure.shown)) results.push({ name: `תובנה ${i.id}: המספר בכותרת`, shown: i.title, expected: i.figure.shown, ok: false });

// מבט־על: התקציב
await go(page, '#/overview', 1500);
const budget = await page.$eval('.budget-head', (e) => e.getAttribute('title'));
const gross = atlas.ministry.budget.summary.find((s) => s.item === 'תקציב ברוטו')?.value;
check('מבט־על: תקציב ברוטו (ערך מדויק)', num(budget), num(gross));

// דף יחידה: עובדים בפועל
const u = atlas.units.find((x) => x.id === 'land-registry');
await go(page, '#/unit/land-registry?depth=2', 1500);
const unitText = await page.textContent('main');
check('רישום מקרקעין: עובדים בפועל מופיעים', unitText.includes(he(u.staff.actual)), true);

// הסרט: פרק 1
await go(page, '#/?film=1', 1500);
const film = await page.$$eval('.fv-stats b', (els) => els.map((e) => e.textContent.trim()));
check('סרט: יחידות', film[0], he(t.units));
check('סרט: עובדים', film[1], he(t.staffActual));
check('סרט: שירותים', film[2], he(t.services));
await b.close();

const bad = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.name}: ${r.shown}${r.ok ? '' : ` (צפוי: ${r.expected})`}`);
console.log(`\n${results.length - bad.length}/${results.length} תקינים.`);
process.exitCode = bad.length ? 1 : 0;

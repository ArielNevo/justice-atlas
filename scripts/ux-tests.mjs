// בדיקות חוויית משתמש (סעיף 11 בהנחיה): 8 משימות עם ספירת לחיצות, ביקור ראשון ושני, פרמטרים בכתובת,
// localStorage חסום, תנועה מצומצמת, מקלדת, וארבעה רוחבי מסך.
// מריצים מול שרת הפיתוח: node scripts/ux-tests.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, openAtlas, go } from './browser.mjs';

const atlas = JSON.parse(readFileSync(fileURLToPath(new URL('../data/build/atlas.json', import.meta.url)), 'utf8'));
const t = atlas.totals;
const out = [];
const log = (ok, name, detail = '') => out.push({ ok, name, detail });
const b = await launch();

async function session(opts = {}) {
  const { ctx, page } = await openAtlas(b, { width: 1280, height: 900, ...opts, storage: { atlas_tour_seen: '1', ...(opts.storage ?? {}) } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let clicks = 0;
  const click = async (sel, opt) => {
    clicks++;
    await page.click(sel, opt);
    await page.waitForTimeout(700);
  };
  return { ctx, page, errors, click, clicks: () => clicks };
}

/* ---------- 11.1: משימות לפי נקודת מבט ---------- */

const persp = (id) => ({ storage: { atlas_perspective: id } });
const fam = (n) => `.nav .lens-menu:nth-child(${n}) > button`;
const tasks = [
  {
    who: 'ממשלה',
    q: 'באיזו יחידה שיעור התקנים הלא מאוישים הגבוה ביותר?',
    p: 'gov',
    run: async (s) => {
      await s.click(fam(1));
      await s.click('.lens-pop a[href="#/overview"]');
      const top = [...atlas.units].filter((u) => u.staff.vacancyRate != null).sort((a, b) => b.staff.vacancyRate - a.staff.vacancyRate)[0];
      return (await s.page.textContent('.vac-top li')).includes(top.short);
    },
  },
  {
    who: 'ממשלה',
    q: 'כמה משימות מתוכננות ל-2026?',
    p: 'gov',
    run: async (s) => {
      await s.click(fam(1));
      await s.click('.lens-pop a[href="#/overview"]');
      return (await s.page.textContent('main')).includes(String(t.tasks2026));
    },
  },
  {
    who: 'עובד/ת',
    q: 'מי מוביל את רשות התאגידים?',
    p: 'employee',
    run: async (s) => {
      await s.click('.header-tools [aria-label="חיפוש"]');
      await s.page.keyboard.type('רשות התאגידים');
      await s.page.waitForTimeout(400);
      await s.click('[role=group][aria-label="אנשים"] .result');
      const m = atlas.story.managers.find((x) => x.unit === 'corporations');
      return (await s.page.textContent('main h1')).includes(m.name);
    },
  },
  {
    who: 'עובד/ת',
    q: 'אילו יחידות עוסקות בזכויות הפרט?',
    p: 'employee',
    run: async (s) => {
      await s.click(fam(2));
      await s.click('.lens-pop a[href="#/value"]');
      await s.click('main button:has-text("הגנה על זכויות הפרט")');
      const v = atlas.values.find((x) => x.name === 'הגנה על זכויות הפרט');
      const units = atlas.units.filter((u) => u.values.includes(v.id));
      const text = await s.page.textContent('main');
      return units.every((u) => text.includes(u.short));
    },
  },
  {
    who: 'אזרח/ית',
    q: 'קניתי דירה. אילו יחידות מעורבות ובאיזה סדר?',
    p: 'citizen',
    run: async (s) => {
      await s.click('.persp-card.on');
      await s.click('a[href="#/journey/buy-home"]');
      const j = atlas.journeys.find((x) => x.id === 'buy-home');
      const text = await s.page.textContent('main');
      return j.steps.every((st) => text.includes(st.title));
    },
  },
  {
    who: 'אזרח/ית',
    q: 'האם הפקת נסח טאבו דיגיטלית?',
    p: 'citizen',
    run: async (s) => {
      await s.click('.header-tools [aria-label="חיפוש"]');
      await s.page.keyboard.type('נסח טאבו');
      await s.page.waitForTimeout(400);
      await s.click('[role=group][aria-label="שירותים"] .result');
      await s.page.waitForTimeout(600);
      const card = await s.page.textContent('#svc-4');
      return /דיגיטל/.test(card) && card.includes('100%');
    },
  },
  {
    who: 'חוקר/ת',
    q: 'הורד את נתוני ההיקף של כל השירותים ב-2025',
    p: 'research',
    run: async (s) => {
      await s.click('.persp-card.on');
      const [dl] = await Promise.all([s.page.waitForEvent('download'), s.click('.download-card:has-text("שירותים ומדדים")')]);
      const csv = readFileSync(await dl.path(), 'utf8');
      return csv.includes('2025') && csv.includes('נפתחו') && csv.split('\n').length > 100;
    },
  },
  {
    who: 'חוקר/ת',
    q: 'כמה יחידות לא דיווחו על כוח אדם?',
    p: 'research',
    run: async (s) => (await s.page.textContent('.stats-band')).includes(`ב-${t.staffActualUnits} מתוך ${t.units} יחידות שדיווחו`),
  },
];

for (const task of tasks) {
  const s = await session(persp(task.p));
  await go(s.page, '#/', 1500);
  let ok = false;
  try {
    ok = await task.run(s);
  } catch (e) {
    ok = false;
    s.errors.push('task: ' + String(e).slice(0, 120));
  }
  log(ok && s.clicks() <= 3 && !s.errors.length, `[${task.who}] ${task.q}`, `${s.clicks()} לחיצות${ok ? '' : ' · התשובה לא נמצאה'}${s.errors.length ? ' · ' + s.errors[0] : ''}`);
  await s.ctx.close();
}

/* ---------- 11.2: בדיקות טכניות ---------- */

{
  // ביקור ראשון: מסך הפתיחה; אחרי סגירה ורענון: לא מוצג
  const { ctx, page } = await openAtlas(b, { width: 1280, height: 900 });
  await page.waitForTimeout(1200);
  const first = await page.$('[role=dialog][aria-label^="ברוכים"]');
  log(!!first, 'ביקור ראשון: מסך הפתיחה מוצג');
  await page.click('.ob-choice:has-text("דלגו")');
  await page.reload();
  await page.waitForSelector('header.header', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1200);
  log(!(await page.$('[role=dialog][aria-label^="ברוכים"]')), 'ביקור שני: מסך הפתיחה לא מוצג');
  await ctx.close();
}
for (const [q, sel, name] of [
  ['?tour=1', '#tour-title', 'סיור'],
  ['?film=1', '[aria-label="סרט היכרות עם האטלס"]', 'סרט'],
]) {
  const s = await session();
  await go(s.page, '#/units' + q, 2200);
  log(!!(await s.page.$(sel)), `${q} פותח את ה${name}`);
  await s.ctx.close();
}
{
  const s = await session({ blockStorage: true, storage: {} });
  await s.page.waitForTimeout(1200);
  const welcome = !!(await s.page.$('[role=dialog][aria-label^="ברוכים"]'));
  await s.page.click('.ob-choice:has-text("דלגו")').catch(() => {});
  await s.click('.persp-btn');
  await s.click('[role=menuitemradio]:has-text("חוקר")');
  for (const h of ['#/units', '#/unit/land-registry', '#/rights', '#/journeys']) await go(s.page, h, 900);
  const again = !!(await s.page.$('[role=dialog][aria-label^="ברוכים"]'));
  const label = await s.page.textContent('.persp-btn');
  log(welcome && !again && label.includes('חוקר') && !s.errors.length, 'localStorage חסום: האתר עובד, בלי שגיאות בקונסולה', s.errors[0] ?? 'נקודת המבט נשמרת עד רענון');
  await s.ctx.close();
}
{
  const s = await session({ reducedMotion: 'reduce' });
  await go(s.page, '#/?film=1', 1500);
  const still = !!(await s.page.$('.ob-film.still'));
  const before = await s.page.textContent('.film-kicker');
  await s.page.waitForTimeout(3000);
  const after = await s.page.textContent('.film-kicker');
  const anim = await s.page.$eval('.film-stage', (e) => getComputedStyle(e).animationName);
  log(still && before === after && anim === 'none', 'תנועה מצומצמת: הסרט לא מתקדם לבד ואין אנימציה', `animation=${anim}`);
  await s.ctx.close();
}
{
  // מקלדת: בורר נקודת המבט, שכבות העומק והסיור
  const s = await session();
  await go(s.page, '#/', 1200);
  await s.page.focus('.persp-btn');
  await s.page.keyboard.press('Enter');
  await s.page.waitForTimeout(300);
  await s.page.keyboard.press('Tab');
  await s.page.keyboard.press('Enter');
  await s.page.waitForTimeout(600);
  const persp = await s.page.textContent('.persp-btn');
  await s.page.focus('.persp-btn');
  await s.page.keyboard.press('Enter');
  await s.page.keyboard.press('Escape');
  const focusBack = await s.page.evaluate(() => document.activeElement?.classList.contains('persp-btn'));
  log(!persp.includes('בחרו') && focusBack, 'מקלדת: בורר נקודת המבט (Enter, Tab, Esc והחזרת המוקד)', persp.trim());

  await go(s.page, '#/unit/land-registry', 1500);
  const deeper = await s.page.$('.deeper');
  await deeper?.focus();
  await s.page.keyboard.press('Enter');
  await s.page.waitForTimeout(500);
  log(s.page.url().includes('depth=2'), 'מקלדת: מעבר לרמת עומק 2 ב-Enter');

  await go(s.page, '#/?tour=1', 1800);
  const t1 = await s.page.textContent('#tour-title');
  await s.page.keyboard.press('ArrowLeft');
  await s.page.waitForTimeout(500);
  const t2 = await s.page.textContent('#tour-title');
  await s.page.keyboard.press('Escape');
  await s.page.waitForTimeout(300);
  log(t1 !== t2 && !(await s.page.$('#tour-title')), 'מקלדת: הסיור (חיצים ו-Esc)', `${t1} ← ${t2}`);
  await s.ctx.close();
}

/* ---------- רוחבי מסך ---------- */

const PAGES = ['#/', '#/overview', '#/units', '#/unit/land-registry', '#/person/26', '#/people', '#/rights', '#/journeys', '#/journey/buy-home', '#/topics', '#/populations', '#/value', '#/activity', '#/time', '#/space', '#/data', '#/insights', '#/data-ai', '#/search?q=טאבו'];
for (const w of [375, 768, 1280, 1920]) {
  const s = await session({ width: w, mobile: w < 500 });
  const bad = [];
  for (const h of PAGES) {
    await go(s.page, h, 1100);
    const r = await s.page.evaluate(() => {
      const sw = document.documentElement.scrollWidth;
      // כרטיס יתום: גריד שבשורה האחרונה שלו כרטיס בודד, כשבשורות אחרות יש יותר
      const orphans = [...document.querySelectorAll('.insights-grid, .persp-grid, .family-grid, .stats-grid, .jg-grid, .download-grid')].filter((g) => {
        const kids = [...g.children].filter((c) => c.getClientRects().length);
        const rows = new Map();
        kids.forEach((c) => {
          const tp = Math.round(c.getBoundingClientRect().top);
          rows.set(tp, [...(rows.get(tp) ?? []), c]);
        });
        const list = [...rows.values()];
        const lastRow = list[list.length - 1];
        // כרטיס בודד שמתפרש על כל הרוחב אינו יתום
        const spans = lastRow?.length === 1 && lastRow[0].getBoundingClientRect().width > g.getBoundingClientRect().width * 0.8;
        return list.length > 1 && Math.max(...list.map((r) => r.length)) > 1 && lastRow.length === 1 && !spans;
      }).length;
      return { sw, orphans };
    });
    if (r.sw > w + 1) bad.push(`${h}: רוחב ${r.sw}`);
    if (r.orphans) bad.push(`${h}: כרטיס יתום`);
  }
  log(!bad.length && !s.errors.length, `רוחב ${w}: אין גלישה לרוחב, אין כרטיס יתום, אין שגיאות`, [...bad, ...s.errors].slice(0, 4).join(' · '));
  await s.ctx.close();
}

await b.close();
for (const r of out) console.log(`${r.ok ? '✓' : '✗'} ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
console.log(`\n${out.filter((r) => r.ok).length}/${out.length} עברו.`);
process.exitCode = out.every((r) => r.ok) ? 0 : 1;

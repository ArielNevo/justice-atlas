// Lighthouse במצב מובייל על גרסת הייצור (vite preview), כולל הדפים שמאחורי קוד הכניסה.
// 1. ניווט לשער: ביצועים ונגישות של הטעינה הראשונה.
// 2. timespan: פתיחת הקוד וטעינת האטלס.
// 3. snapshot לנגישות: דף הבית, דף יחידה, גלגל הזכויות, הסרט.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { startFlow } from 'lighthouse';
import { ROOT, accessCode, executable } from './browser.mjs';

const PORT = 4179;
const URL_ = `http://localhost:${PORT}/`;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));

const browser = await puppeteer.launch({ executablePath: executable(), headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const flow = await startFlow(page, { name: 'Justice Atlas', config: { extends: 'lighthouse:default', settings: { formFactor: 'mobile' } } });

await flow.navigate(URL_, { name: 'שער הכניסה (טעינה ראשונה)' });
await flow.startTimespan({ name: 'פתיחת הקוד וטעינת האטלס' });
await page.type('#code', accessCode());
await page.keyboard.press('Enter');
await page.waitForSelector('header.header', { timeout: 60000 });
await new Promise((r) => setTimeout(r, 2500));
await flow.endTimespan();
// סגירת מסך הפתיחה של הביקור הראשון
await page.evaluate(() => localStorage.setItem('atlas_tour_seen', '1'));
const dlg = await page.$('.ob-choice');
if (dlg) await page.click('.ob-close');

for (const [hash, name] of [
  ['#/', 'דף הבית'],
  ['#/unit/land-registry', 'דף יחידה: רישום מקרקעין'],
  ['#/unit/land-registry?depth=3', 'דף יחידה, רמה 3'],
  ['#/rights', 'הזכויות וגלגל הזכויות'],
  ['#/journeys', 'מסעות חיים'],
  ['#/data', 'נתונים ומקורות'],
  ['#/?film=1', 'סרט ההיכרות'],
]) {
  await page.evaluate((h) => (location.hash = h), hash);
  await new Promise((r) => setTimeout(r, 2200));
  await flow.snapshot({ name });
  if (hash.includes('film')) await page.keyboard.press('Escape');
}

const result = await flow.createFlowResult();
mkdirSync(join(ROOT, 'docs/lighthouse'), { recursive: true });
writeFileSync(join(ROOT, 'docs/lighthouse/flow.html'), await flow.generateReport());
const rows = [];
for (const step of result.steps) {
  const c = step.lhr.categories;
  const s = (k) => (c[k]?.score == null ? '—' : Math.round(c[k].score * 100));
  rows.push({ step: step.name, mode: step.lhr.gatherMode, perf: s('performance'), a11y: s('accessibility'), bp: s('best-practices') });
  const fails = Object.values(step.lhr.audits).filter((a) => a.score !== null && a.score < 1 && step.lhr.categories.accessibility?.auditRefs.some((r) => r.id === a.id && r.weight > 0));
  if (fails.length) rows[rows.length - 1].a11yIssues = fails.map((a) => a.id).join(', ');
}
const nav = result.steps[0].lhr.audits;
console.table(rows);
console.log('FCP', nav['first-contentful-paint'].displayValue, '| LCP', nav['largest-contentful-paint'].displayValue, '| TBT', nav['total-blocking-time'].displayValue, '| CLS', nav['cumulative-layout-shift'].displayValue);
writeFileSync(join(ROOT, 'docs/lighthouse/summary.json'), JSON.stringify(rows, null, 2));
if (process.argv.includes('--details'))
  for (const step of result.steps) {
    const a11y = step.lhr.categories.accessibility;
    if (!a11y) continue;
    for (const ref of a11y.auditRefs) {
      const a = step.lhr.audits[ref.id];
      if (a.score === null || a.score === 1 || !ref.weight) continue;
      console.log(`\n[${step.name}] ${a.id}`);
      for (const it of (a.details?.items ?? []).slice(0, 6)) console.log('   ', it.node?.selector, '|', (it.node?.snippet ?? '').slice(0, 110), '|', (it.node?.explanation ?? '').split('\n').slice(1, 2).join(' ').slice(0, 120));
    }
    const lcp = step.lhr.audits['largest-contentful-paint-element'];
    if (lcp?.details) console.log('LCP element:', JSON.stringify(lcp.details.items?.[0]?.items?.[0]?.node?.snippet ?? '').slice(0, 160));
  }
await browser.close();
server.kill();

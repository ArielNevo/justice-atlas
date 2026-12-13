// מרכיב את הסרטון: מסכי האתר, סמן עכבר ולחיצות, לפי זמני הקריינות (timing.json). הדמות מולבשת אחר כך ב-ffmpeg.
// node render.mjs            כל הפריימים אל ffmpeg  ·  node render.mjs 3.2 10 ...   פריימים לבדיקה
import { launch } from '../../../scripts/browser.mjs';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
const D = 'art/out/guide/', FPS = 25;
const T = JSON.parse(readFileSync('art/video/guide/timing.json', 'utf8'));
const P = JSON.parse(readFileSync(D + 'pos.json', 'utf8'));
const L = T.lines; // [{id,start,end}]
const at = (i, f) => L[i].start + (L[i].end - L[i].start) * f;
const cut = (i) => (L[i - 1].end + L[i].start) / 2; // מעבר בין נושאים באמצע ההפסקה
// מצבי מסך: זמן תחילה, תמונה
const S = [
  [0, 'home'], [at(1, 0.55), 'right'],
  [cut(2), 'home'], [at(2, 0.28), 'menu'], [at(2, 0.44), 'areas'], [at(2, 0.72), 'area'], [at(2, 0.93), 'unit'],
  [cut(3), 'people'],
  [cut(4), 'journeys'], [at(4, 0.72), 'journey'],
  [cut(5), 'home'], [at(5, 0.42), 's0'], [at(5, 0.6), 's1'], [at(5, 0.63), 's2'], [at(5, 0.66), 's3'], [at(5, 0.69), 's4'],
];
// מסלול הסמן: זמן, נקודה, האם לוחצים
const C = [
  [0, [760, 560]], [at(1, 0.3), [760, 560]], [at(1, 0.53), P.tile, 1], [at(1, 0.75), [700, 640]],
  [cut(2), [980, 200]], [at(2, 0.25), P.menu, 1], [at(2, 0.41), P.units, 1], [at(2, 0.55), [860, 420]], [at(2, 0.69), P.area, 1], [at(2, 0.9), P.unit, 1], [at(2, 1), [760, 420]],
  [cut(3), [660, 620]], [at(3, 1), [660, 620]],
  [cut(4), [820, 560]], [at(4, 0.45), [820, 560]], [at(4, 0.69), P.journey, 1], [at(4, 0.9), [900, 480]],
  [cut(5), [640, 300]], [at(5, 0.39), P.search, 1], [at(5, 0.5), [420, 400]], [at(5, 1), [420, 400]],
];
const b = await launch();
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
const uri = (f) => 'data:image/png;base64,' + readFileSync(D + f + '.png').toString('base64');
const names = [...new Set(S.map((s) => s[1]))];
await page.setContent(`<style>*{margin:0}body{width:1280px;height:720px;overflow:hidden;background:#0f2540;position:relative}
.l{position:absolute;inset:0;opacity:0}.l img{width:1280px;display:block}#hd{position:absolute;top:0;width:1280px}
#c{position:absolute;left:0;top:0;width:30px;z-index:5;filter:drop-shadow(0 2px 3px #0007)}#k{position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;border:5px solid #f4bf36;z-index:4;opacity:0}
#a{position:absolute;left:20px;top:500px;width:200px;height:200px;border-radius:50%;background:#fffdf8;box-shadow:0 8px 26px #0008;z-index:6}</style>
${names.map((n) => `<div class="l" id="${n}"><img src="${uri(n)}">${n === 'people' ? `<img id="hd" src="${uri('header')}">` : ''}</div>`).join('')}
<div id="k"></div><svg id="c" viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6.9 3.8 7-3 1.5-3.7-7.1L4 20.5z" fill="#fff" stroke="#102a43" stroke-width="1.6" stroke-linejoin="round"/></svg><div id="a"></div>`);
await page.evaluate(async () => { await Promise.all([...document.images].map((i) => i.decode())); });
await page.evaluate(({ S, C, end, ps, pe }) => {
  const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), cl = (x) => Math.max(0, Math.min(1, x));
  const $ = (i) => document.getElementById(i);
  window.draw = (t) => {
    let i = S.findLastIndex((s) => s[0] <= t); if (i < 0) i = 0;
    document.querySelectorAll('.l').forEach((l) => { l.style.opacity = 0; l.style.zIndex = 0; });
    const typing = /^s[1-4]$/.test(S[i][1]), F = typing ? 0.01 : 0.28;
    if (i) $(S[i - 1][1]).style.opacity = 1;
    const n = $(S[i][1]); n.style.zIndex = 1; n.style.opacity = i ? cl((t - S[i][0]) / F) : 1;
    // גלילה איטית בעמוד האנשים
    $('people').querySelector('img').style.transform = `translateY(${-ease(cl((t - ps) / (pe - ps))) * 1500}px)`;
    let j = C.findLastIndex((c) => c[0] <= t); if (j < 0) j = 0;
    const a = C[j], z = C[j + 1] ?? a;
    // הסמן נע רק בשנייה שלפני היעד
    const d = Math.min(1, z[0] - a[0]) || 1, k = ease(cl((t - (z[0] - d)) / d));
    $('c').style.transform = `translate(${a[1][0] + (z[1][0] - a[1][0]) * k - 5}px,${a[1][1] + (z[1][1] - a[1][1]) * k - 2}px)`;
    const hit = C.findLast((c) => c[2] && c[0] <= t && t - c[0] < 0.5), r = $('k');
    if (hit) { const q = (t - hit[0]) / 0.5; r.style.left = hit[1][0] + 'px'; r.style.top = hit[1][1] + 'px'; r.style.opacity = 1 - q; r.style.transform = `scale(${0.3 + q})`; } else r.style.opacity = 0;
  };
}, { S, C, ps: at(3, 0.18), pe: at(3, 1) });
const times = process.argv.slice(2).map(Number);
if (times.length) {
  for (const t of times) { await page.evaluate((t) => window.draw(t), t); await page.screenshot({ path: `${D}t${t}.png` }); }
} else {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-pix_fmt', 'yuv420p', D + 'bg.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const N = Math.ceil(T.duration * FPS);
  for (let f = 0; f < N; f++) {
    await page.evaluate((t) => window.draw(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log('bg', N);
}
await b.close();

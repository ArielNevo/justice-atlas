// בדיקה: אין מספרים שנכתבו ידנית בטקסט שמוצג למשתמש.
// סורק מחרוזות וטקסט JSX בקבצי src, ומדווח על ספרות לצד טקסט עברי.
// מותר: שנים (2020–2029), "סעיף 08", תאריך עדכון הכרטיסיות, קיצורי מקלדת ומונחים טכניים.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../src/', import.meta.url));
const ALLOW = [/\b20[2-3]\d\b/g, /\b08\b/g, /\b1\.7\.\b/g, /Ctrl\+K/g, /\bCSV\b/g, /UTF-8/g, /ISO\s?\d+/g, /WCAG\s?[\d.]+/g, /\bX\b/g, /\b404\b/g];
// חריגים מתועדים: קבועים מתודולוגיים ותאריכי מקור, לא נתונים
const EXCEPT = [
  ['src/lib/search.ts', "'$1ועד'", 'הפניה בביטוי רגולרי'],
  ['src/pages/Activity.tsx', 'פי 10', 'סולם לוגריתמי'],
  ['src/pages/Activity.tsx', '(100%)', 'קו הייחוס של קצב סגירה'],
  ['src/pages/Data.tsx', 'מעל 100%', 'הגדרת קצב סגירה'],
  ['src/pages/Data.tsx', 'מקור 1', 'מספור מקורות'],
  ['src/pages/Data.tsx', 'מקור 2', 'מספור מקורות'],
  ['src/pages/Time.tsx', '100', 'מדד בסיס: 2024=100'],
  ['src/pages/Home.tsx', '1.7.2026', 'תאריך המצבה בכרטיסיות'],
  ['src/pages/UnitProfile.tsx', '1.7.2026', 'תאריך המצבה בכרטיסיות'],
  ['src/pages/UnitProfile.tsx', 'רמה 3', 'שם רמת עומק'],
  ['src/pages/UnitProfile.tsx', '100% בדיגיטל', 'תווית לשירות דיגיטלי מלא'],
  ['src/pages/UnitProfile.tsx', 'fmt(u.staff.actual, 0)', 'ארגומנט פונקציה, לא טקסט'],
];
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.(tsx|ts)$/.test(f) && files.push(join(d, f))));
walk(ROOT);

const hits = [];
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, n) => {
    const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '');
    if (/^\s*\*/.test(code)) return;
    // רק קטעי טקסט עבריים: מחרוזות, תבניות או טקסט JSX
    const chunks = code.match(/(['"`])(?:(?!\1).)*[֐-׿](?:(?!\1).)*\1|>[^<>{}]*[֐-׿][^<>{}]*</g) ?? [];
    for (const c of chunks) {
      let t = c.replace(/\$\{[^}]*\}/g, '');
      for (const a of ALLOW) t = t.replace(a, '');
      // קטע שהוא בעצם קוד (מאפייני JSX) ולא טקסט
      if (/style=\{\{|className=|\}\}>/.test(c)) continue;
      if (EXCEPT.some(([ef, sub]) => f.endsWith(ef.replace('src/', '')) && c.includes(sub))) continue;
      if (/\d/.test(t)) hits.push(`${f.replace(ROOT, 'src/')}:${n + 1}: ${c.trim().slice(0, 110)}`);
    }
  });
}
console.log(hits.length ? hits.join('\n') : 'לא נמצאו מספרים שנכתבו ידנית.');
console.log(`\n${hits.length} ממצאים ב-${files.length} קבצים.`);
process.exitCode = hits.length ? 1 : 0;

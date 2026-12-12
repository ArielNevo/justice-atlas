// עזרי עברית לתצוגה. המקבילה בבנייה: scripts/hebrew.mjs (אותה לוגיקה, אותה רשימת חריגים).

/** מילים שמתחילות בה"א שאינה ה"א הידיעה, ולכן לא נבלעת אחרי ב/ל/כ. */
const NOT_ARTICLE = ['הגנת', 'הכוונה', 'העמדת', 'הון', 'הוצאה', 'הלבנת', 'הסדר', 'הגירה'];

/** מצמיד אות שימוש לשם: "ב" + "הפרקליטות" = "בפרקליטות". "מ" שומרת את הה"א. */
export function prefix(letter: 'ב' | 'ל' | 'כ' | 'מ' | 'ש', name: string): string {
  if (!name) return letter;
  const first = name.split(/\s/)[0];
  if (letter !== 'מ' && letter !== 'ש' && name.startsWith('ה') && !NOT_ARTICLE.includes(first)) return letter + name.slice(1);
  return letter + name;
}

const nf1 = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });

/** מספר כותרת: אלפים עם פסיק, מיליונים ומיליארדים במילים. המספר המדויק מוצג ב-tooltip. */
export function big(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1e9) return `${nf1.format(n / 1e9)} מיליארד`;
  if (a >= 1e6) return `${nf1.format(n / 1e6)} מיליון`;
  return nf0.format(n);
}

/** אחוז בכותרת, בלי ספרה עשרונית */
export const pct0 = (n: number | null | undefined) => (n == null ? '—' : '⁦' + nf0.format(n) + '%⁩');

/** ערך במיליוני ש"ח כפי שמופיע בספר התקציב ("6,284.4") ← מספר */
export const millions = (s: string | undefined) => (s ? Number(s.replace(/,/g, '')) * 1e6 : null);

/** חלק מהמועדים הם מועד הבחירה לתפקיד ולא תחילת הכהונה, ולכן לא כותבים עליהם "מאז" */
export const isSelection = (m: { sinceKind?: string | null }) => /בחיר/.test(m.sinceKind ?? '');

// עזרי עברית לבנייה. המקבילה בצד הלקוח: src/lib/hebrew.ts (אותה לוגיקה, אותה רשימת חריגים).

/** מילים שמתחילות בה"א שאינה ה"א הידיעה, ולכן לא נבלעת אחרי ב/ל/כ. */
export const NOT_ARTICLE = ['הגנת', 'הכוונה', 'העמדת', 'הון', 'הוצאה', 'הלבנת', 'הסדר', 'הגירה'];

/** מצמיד אות שימוש (ב, ל, כ, מ) לשם. "ב" + "הפרקליטות" = "בפרקליטות"; "מ" שומרת את הה"א ("מהפרקליטות"). */
export function prefix(letter, name) {
  if (!name) return letter;
  const first = name.split(/\s/)[0];
  if (letter !== 'מ' && name.startsWith('ה') && !NOT_ARTICLE.includes(first)) return letter + name.slice(1);
  return letter + name;
}
export const bi = (name) => prefix('ב', name);

/** פורמט מספרי כותרת: אלפים עם פסיק, מיליונים ומיליארדים במילים. */
export function big(n) {
  if (n == null || Number.isNaN(n)) return '';
  const a = Math.abs(n);
  const f = (x) => x.toLocaleString('he-IL', { maximumFractionDigits: 1 });
  if (a >= 1e9) return `${f(n / 1e9)} מיליארד`;
  if (a >= 1e6) return `${f(n / 1e6)} מיליון`;
  return Math.round(n).toLocaleString('he-IL');
}
/** אחוז בכותרת: בלי ספרה עשרונית. */
export const pct0 = (n) => `${Math.round(n).toLocaleString('he-IL')}%`;

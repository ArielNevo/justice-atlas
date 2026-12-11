// משפט מסקנה אחד לכל עדשה, מחושב מהנתונים. אין כאן מספר שנכתב ידנית.
import type { Index } from './data';
import { big, pct0, prefix } from './hebrew';

const top = <T,>(m: Map<string, T[]>, name: (id: string) => string | undefined) => {
  const [id, list] = [...m.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  return id ? { name: name(id) ?? id, n: list!.length } : null;
};

export function conclusion(path: string, idx: Index): string | null {
  const { atlas } = idx;
  const t = atlas.totals;
  const services = atlas.units.flatMap((u) => u.services);
  switch (path) {
    case '/overview': {
      const byGroup = atlas.groups
        .map((g) => ({ g, staff: atlas.units.filter((u) => u.group === g.id).reduce((s, u) => s + (u.staff.actual ?? 0), 0) }))
        .sort((a, b) => b.staff - a.staff);
      const share = (byGroup[0].staff / t.staffActual) * 100;
      return `${pct0(share)} מהעובדים שדווחו נמצאים בקבוצה אחת: ${byGroup[0].g.name}.`;
    }
    case '/units': {
      const u = [...atlas.units].sort((a, b) => (b.staff.actual ?? 0) - (a.staff.actual ?? 0))[0];
      return `היחידה הגדולה ביותר היא ${u.short}, עם ${big(u.staff.actual)} עובדים בפועל.`;
    }
    case '/topics': {
      const x = top(idx.unitsByTopic, (id) => idx.topic.get(id)?.name);
      return x ? `הנושא שהכי הרבה יחידות נוגעות בו: ${x.name} (${x.n} יחידות).` : null;
    }
    case '/journeys': {
      const j = [...atlas.journeys].sort((a, b) => new Set(b.steps.flatMap((s) => s.units)).size - new Set(a.steps.flatMap((s) => s.units)).size)[0];
      const n = new Set(j.steps.flatMap((s) => s.units)).size;
      return `במסע "${j.name}" מעורבות הכי הרבה יחידות: ${n}.`;
    }
    case '/populations': {
      const x = top(idx.unitsByPopulation, (id) => idx.population.get(id)?.name);
      return x ? `האוכלוסייה שהכי הרבה יחידות משרתות: ${x.name} (${x.n} יחידות).` : null;
    }
    case '/value': {
      const x = top(idx.unitsByValue, (id) => idx.value.get(id)?.name);
      return x ? `הערך שהכי הרבה יחידות תורמות לו: ${x.name} (${x.n} יחידות).` : null;
    }
    case '/activity': {
      const withCr = services.filter((s) => s.cr['2025'] != null);
      const ok = withCr.filter((s) => s.cr['2025']! >= 100).length;
      return `${ok} מתוך ${withCr.length} השירותים שדיווחו על פתיחה וסגירה סגרו ב-2025 לפחות כמספר התיקים שנפתחו.`;
    }
    case '/time': {
      const ch = services.filter((s) => s.kind === 'activity' && s.change != null);
      const up = ch.filter((s) => s.change! > 0).length;
      const down = ch.filter((s) => s.change! < 0).length;
      return `בין 2024 ל-2025, ${up} שירותים גדלו ו-${down} קטנו. ל-2026 מתוכננות ${t.tasks2026} משימות.`;
    }
    case '/space': {
      // זוגות יחידות שחולקות נושא: כמה מהם בקבוצות ארגוניות שונות
      const pairs = new Set<string>();
      let cross = 0;
      for (const list of idx.unitsByTopic.values())
        for (let i = 0; i < list.length; i++)
          for (let j = i + 1; j < list.length; j++) {
            const k = [list[i].id, list[j].id].sort().join('|');
            if (pairs.has(k)) continue;
            pairs.add(k);
            if (list[i].group !== list[j].group) cross++;
          }
      return `${pct0((cross / pairs.size) * 100)} מהזוגות של יחידות שחולקות נושא נמצאים בקבוצות ארגוניות שונות. את הקשרים האלה התרשים הארגוני לא מראה.`;
    }
    case '/data': {
      const withCard = atlas.units.filter((u) => u.hasCard);
      const avg = withCard.reduce((s, u) => s + u.completeness, 0) / withCard.length;
      return `${t.unitsWithCard} מתוך ${t.units} יחידות מילאו כרטיסייה, והשלמות הממוצעת של כרטיסייה היא ${pct0(avg)}.`;
    }
    case '/insights':
      return `${atlas.insights.length} תובנות שחושבו אוטומטית מהכרטיסיות, כל אחת עם ההסתייגות שלה.`;
    default:
      return null;
  }
}

export { prefix };

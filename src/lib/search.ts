import type { Index } from './data';

export interface Hit {
  type: 'יחידה' | 'שירות' | 'נושא' | 'מסע חיים' | 'אוכלוסייה' | 'ערך ציבורי' | 'מונח' | 'משימה 2026' | 'זכות' | 'מנהל/ת' | 'לשונית' | 'נתונים ו-AI';
  title: string;
  sub: string;
  href: string;
  score: number;
  snippet?: string;
}

// נרמול עברי: בלי ניקוד, בלי גרשיים, אותיות סופיות לאותיות רגילות
export const norm = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[֑-ׇ]/g, '')
    .replace(/["'״׳`]/g, '')
    .replace(/[ךםןףץ]/g, (c) => ({ ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' })[c]!)
    .replace(/[-–—_/]/g, ' ')
    .toLowerCase();

interface Doc {
  type: Hit['type'];
  title: string;
  sub: string;
  href: string;
  key: string;
  body: string;
  rawBody: string;
  boost: number;
}

export function buildSearch(idx: Index) {
  const docs: Doc[] = [];
  const add = (type: Hit['type'], title: string, sub: string, href: string, body: string, boost = 1) =>
    docs.push({ type, title, sub, href, key: norm(title), body: norm(body), rawBody: body, boost });

  for (const u of idx.atlas.units) {
    const g = idx.group.get(u.group)!;
    add('יחידה', u.name, `${g.name}${u.hasCard ? '' : ' · אין כרטיסייה'}`, '/unit/' + u.id, [u.short, u.cardName, u.mission, u.doc?.mission, u.doc?.scope, u.mainServices.join(' ')].filter(Boolean).join(' '), 3);
    for (const s of u.services) add('שירות', s.name, u.short, `/unit/${u.id}#svc-${s.id.split(':')[1]}`, [s.source, s.richText?.replace(/<[^>]+>/g, ' ')].filter(Boolean).join(' '), 2);
    for (const t of u.doc?.tasks ?? []) add('משימה 2026', t.task, `${u.short} · ${t.status || 'ללא סטטוס'}`, `/unit/${u.id}#tasks`, '', 1);
  }
  for (const t of idx.atlas.topics) add('נושא', t.name, idx.domain.get(t.domain)?.name ?? '', '/topic/' + t.id, t.description + ' ' + t.frameworks.join(' '), 2.5);
  for (const j of idx.atlas.journeys) add('מסע חיים', j.name, j.story, '/journey/' + j.id, j.steps.map((s) => s.title + ' ' + s.text).join(' '), 2.5);
  for (const p of idx.atlas.populations) add('אוכלוסייה', p.name, p.description ?? '', '/populations?p=' + p.id, p.description ?? '', 2);
  for (const v of idx.atlas.values) add('ערך ציבורי', v.name, v.description ?? '', '/value?v=' + v.id, v.description ?? '', 2);
  const st = idx.atlas.story;
  add('לשונית', 'הזכויות שאנחנו שומרים', 'סיפור המשרד, גלגל הזכויות ומפת המשרד בזום', '/rights', st.lead + ' מבנה ארגוני מפה זום', 2);
  add('לשונית', 'האנשים', 'מנהלות ומנהלי היחידות', '/people', 'מנהלים מנהל דיוקן', 2);
  add('לשונית', 'נתונים ובינה מלאכותית', 'כיווני הפעולה של יחידת ה-CDO', '/data-ai', st.cdo.lead + ' מדידה דאטה אנליטיקה בינה מלאכותית', 2);
  for (const r of st.rights) add('זכות', r.name, r.promise, '/rights?r=' + r.id, r.how, 2.5);
  for (const m of st.managers) if (m.name && !m.hidden) add('מנהל/ת', m.name, `${m.role ?? ''} · ${m.unitName}`, m.unit ? '/unit/' + m.unit : '/data-ai', m.unitName, 2.2);
  for (const e of st.cdo.entries) add('נתונים ו-AI', e.text.slice(0, 80), idx.unit.get(e.unit)?.short ?? '', '/data-ai', e.text, 1);
  for (const g of idx.atlas.ministry.glossary) add('מונח', g.term, g.definition, '/data#glossary', g.definition, 1.5);

  return function search(q: string, limit = 40): Hit[] {
    const nq = norm(q).trim();
    if (nq.length < 2) return [];
    const terms = nq.split(/\s+/).filter(Boolean);
    const hits: Hit[] = [];
    for (const d of docs) {
      let score = 0;
      let all = true;
      for (const t of terms) {
        const inKey = d.key.includes(t);
        const inBody = d.body.includes(t);
        if (!inKey && !inBody) {
          all = false;
          break;
        }
        score += inKey ? (d.key.startsWith(t) ? 6 : 4) : 1;
      }
      if (!all) continue;
      if (d.key === nq) score += 10;
      let snippet: string | undefined;
      if (!d.key.includes(terms[0]) && d.rawBody) {
        const i = norm(d.rawBody).indexOf(terms[0]);
        if (i >= 0) snippet = (i > 40 ? '…' : '') + d.rawBody.slice(Math.max(0, i - 40), i + 90).replace(/\s+/g, ' ') + '…';
      }
      hits.push({ type: d.type, title: d.title, sub: d.sub, href: d.href, score: score * d.boost, snippet });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  };
}

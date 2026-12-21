import type { Index } from './data';

export interface Hit {
  type: 'יחידה' | 'שירות' | 'נושא' | 'מסע חיים' | 'אוכלוסייה' | 'ערך ציבורי' | 'מונח' | 'משימה 2026' | 'זכות' | 'מנהל/ת' | 'לשונית' | 'נתונים ו-AI' | 'תובנה';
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
    // שני האיותים של אותה מילה נחשבים זהים: סניגוריה/סנגוריה, וועדה/ועדה
    .replace(/סניגור/g, 'סנגור')
    .replace(/(^|\s)וועד/g, '$1ועד')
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
  const add = (type: Hit['type'], title: string, sub: string, href: string, body: string, boost = 1, aliases: string[] = []) =>
    docs.push({ type, title, sub, href, key: norm([title, ...aliases].join(' | ')), body: norm(body), rawBody: body, boost });
  const syn = idx.atlas.editorial.synonyms;

  for (const u of idx.atlas.units) {
    const g = idx.group.get(u.group)!;
    add('יחידה', u.name, `${g.name}${u.hasCard ? '' : ' · אין כרטיסייה'}`, '/unit/' + u.id, [u.summaryPlain, u.cardName, u.mission, u.doc?.mission, u.doc?.scope, u.mainServices.join(' ')].filter(Boolean).join(' '), 3, [u.short, ...(syn[u.id] ?? [])]);
    for (const s of u.services) add('שירות', s.name, u.short, `/unit/${u.id}#svc-${s.id.split(':')[1]}`, [s.source, s.richText?.replace(/<[^>]+>/g, ' ')].filter(Boolean).join(' '), 2, s.nameOrig ? [s.nameOrig] : []);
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
  for (const f of idx.atlas.editorial.families) for (const l of [f.gate, ...f.lenses]) if (l) add('לשונית', l.q, `${f.name} · ${l.name}`, l.to, l.name, 1.8, [l.name]);
  for (const r of st.rights) add('זכות', r.name, r.promise, '/rights?r=' + r.id, r.how, 2.5);
  for (const m of st.managers) if (m.name && !m.hidden) add('מנהל/ת', m.name, `${m.role ?? ''} · ${m.unit ? idx.unit.get(m.unit)?.short ?? m.unitName : m.unitName}`, '/person/' + m.n, `${m.unitName} ${m.unit ? idx.unit.get(m.unit)?.name ?? '' : ''} ${m.unit ? (syn[m.unit] ?? []).join(' ') : ''}`, 2.2, m.aka);
  for (const i of idx.atlas.insights) add('תובנה', i.title, i.text, '/insights#' + i.id, `${i.kicker} ${i.text}`, 1.5);
  for (const g of idx.atlas.editorial.glossary) add('מונח', g.term, g.definition, '/data#glossary', g.definition, 1.5, g.also);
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

/** סדר הקבוצות בתוצאות */
export const TYPE_ORDER: Hit['type'][] = ['יחידה', 'מנהל/ת', 'שירות', 'נושא', 'מסע חיים', 'זכות', 'אוכלוסייה', 'ערך ציבורי', 'תובנה', 'לשונית', 'מונח', 'משימה 2026', 'נתונים ו-AI'];
const PLURAL: Partial<Record<Hit['type'], string>> = { יחידה: 'יחידות', 'מנהל/ת': 'אנשים', שירות: 'שירותים', נושא: 'נושאים', 'מסע חיים': 'מסעות חיים', זכות: 'זכויות', אוכלוסייה: 'אוכלוסיות', 'ערך ציבורי': 'ערכים', תובנה: 'תובנות', לשונית: 'עמודים', מונח: 'מונחים', 'משימה 2026': 'משימות 2026' };
export const typePlural = (t: Hit['type']) => PLURAL[t] ?? t;

/** תוצאות מקובצות לפי סוג, עד `per` בכל קבוצה */
export function groupHits(hits: Hit[], per = 3): { type: Hit['type']; hits: Hit[] }[] {
  const by = new Map<Hit['type'], Hit[]>();
  for (const h of hits) (by.get(h.type) ?? by.set(h.type, []).get(h.type)!).push(h);
  return TYPE_ORDER.filter((t) => by.has(t)).map((t) => ({ type: t, hits: by.get(t)!.slice(0, per) }));
}

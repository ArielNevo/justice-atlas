#!/usr/bin/env node
/**
 * Justice Atlas — בניית מודל הנתונים האחוד והצפנתו.
 *
 * קלט:  data/build/extracted.json (מ-scripts/extract.py) + data/taxonomy/taxonomy.mjs
 * פלט:  public/data/atlas.enc.json   (מוצפן, AES-GCM עם מפתח שנגזר מקוד הכניסה)
 *       data/build/atlas.json         (גרסה גלויה לבדיקה מקומית; לא נשמרת בגיט)
 *
 * קוד הכניסה נקרא מ-ACCESS_CODE או מ-.env.local. אם אין, נוצר קוד חדש ונשמר ב-.env.local.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { webcrypto as crypto, randomBytes } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../data/taxonomy/taxonomy.mjs';
import * as ST from '../data/taxonomy/story.mjs';
import * as E from '../data/taxonomy/editorial.mjs';
import { bi, big, pct0 } from './hebrew.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const extracted = JSON.parse(readFileSync(join(ROOT, 'data/build/extracted.json'), 'utf8'));
const warn = [];

// ─────────────────────────────────────────────── helpers
const YEARS = ['2024', '2025', '2026'];
const METRICS = ['opened', 'closed', 'inventory', 'sla', 'digital', 'satisfaction'];

function parseValue(raw, field) {
  const s = (raw ?? '').toString().trim();
  if (!s || s === '—' || s === '-') return null;
  const out = { raw: s };
  if (/לא רלוונטי/.test(s)) return { ...out, status: 'na' };
  const m = s.match(/^(כ-?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(%)?\s*(?:\+\s*(\d[\d,]*))?/);
  if (!m) return { ...out, status: 'text' };
  let v = parseFloat(m[2].replace(/,/g, ''));
  if (m[4]) { v += parseFloat(m[4].replace(/,/g, '')); out.sum = true; }
  out.v = v;
  out.pct = !!m[3] || s.includes('%') || ((field === 'sla' || field === 'digital') && v <= 100 && !/[א-ת]/.test(s));
  if (m[1]) out.approx = true;
  const rest = s.slice(m[0].length).replace(/^[\s\-–:,]+/, '').trim();
  if (rest) out.note = rest;
  out.status = 'num';
  return out;
}

function sanitizeHtml(html) {
  if (!html) return '';
  let h = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(style|script|xml)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?o:p>/gi, '')
    .replace(/&nbsp;/g, ' ');
  // allowlist tags, drop all attributes
  h = h.replace(/<\s*(\/?)\s*([a-z0-9:]+)[^>]*>/gi, (_, slash, tag) => {
    tag = tag.toLowerCase();
    const map = { div: 'p', h1: 'h4', h2: 'h4', h3: 'h4', strong: 'b', em: 'i' };
    const t = map[tag] || tag;
    if (['p', 'br', 'b', 'i', 'u', 'ul', 'ol', 'li', 'h4', 'table', 'tr', 'td', 'th', 'tbody', 'thead'].includes(t)) {
      return t === 'br' ? '<br>' : `<${slash}${t}>`;
    }
    return '';
  });
  h = h.replace(/<p>\s*(<br>)?\s*<\/p>/g, '').replace(/\s{2,}/g, ' ').trim();
  return h;
}

const textOf = (html) => (html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function classifyActivity(name) {
  const n = name || '';
  for (const a of T.ACTIVITIES) if (a.keywords.some((k) => n.includes(k))) return a.id;
  return 'public-service';
}

// ─────────────────────────────────────────────── doc (knowledge document)
const doc = extracted.doc;
const docUnits = new Map((doc?.units || []).map((u) => [u.name, u]));
const budgetPrograms = new Map((doc?.budget?.programs || []).map((p) => [p.code, p]));
const num = (s) => (s == null ? null : parseFloat(String(s).replace(/,/g, '')) || null);

// ─────────────────────────────────────────────── cards
const cardsByFile = new Map(extracted.cards.map((c) => [c.file, c]));
const usedFiles = new Set();

const units = T.UNITS.map((def) => {
  const files = (def.cards || []).filter((f) => cardsByFile.has(f));
  (def.cards || []).forEach((f) => { if (!cardsByFile.has(f)) warn.push(`קובץ כרטיסייה חסר: ${f}`); });
  files.forEach((f) => usedFiles.add(f));
  const card = files.length ? cardsByFile.get(files[0]) : null;
  const d = card?.data;
  const du = def.doc ? docUnits.get(def.doc) : null;
  if (def.doc && !du) warn.push(`יחידה לא נמצאה במסמך הידע: ${def.doc}`);

  // services
  const services = (d?.services || []).map((s, i) => {
    const metrics = {};
    for (const k of METRICS) {
      const row = {};
      for (const y of YEARS) {
        const pv = parseValue(s[k]?.[y], k);
        if (pv) row[y] = pv;
      }
      if (Object.keys(row).length) metrics[k] = row;
    }
    // clearance rate
    const cr = {};
    for (const y of YEARS) {
      const o = metrics.opened?.[y], c = metrics.closed?.[y];
      if (o?.status === 'num' && c?.status === 'num' && !o.pct && !c.pct && o.v > 0) cr[y] = Math.round((c.v / o.v) * 1000) / 10;
    }
    const o24 = metrics.opened?.['2024'], o25 = metrics.opened?.['2025'];
    const change = o24?.status === 'num' && o25?.status === 'num' && o24.v > 0 && !o24.pct
      ? Math.round(((o25.v - o24.v) / o24.v) * 1000) / 10 : null;
    const hasData = Object.values(metrics).some((row) => Object.values(row).some((v) => v.status === 'num'));
    // מדדים שאינם היקף פעילות (עוקבים, הוצאה כספית) — מוצגים, אך לא נכנסים לדירוגי היקף
    const indicator = /עוקבים|קידום ממומן/.test(s.name || '');
    return {
      kind: indicator ? 'indicator' : 'activity',
      id: `${def.id}:${i}`,
      unit: def.id,
      name: s.name || `שירות ${i + 1}`,
      activity: classifyActivity(s.name),
      source: s.sourceText || '',
      richText: s.richText ? sanitizeHtml(s.richText) : undefined,
      metrics,
      cr,
      change,
      hasData,
    };
  });

  // HR
  const hr = {};
  for (const [k, row] of Object.entries(d?.hr || {})) {
    for (const [y, v] of Object.entries(row || {})) {
      const pv = parseValue(v, k);
      if (pv) (hr[k] ||= {})[y] = pv;
    }
  }
  let actual = hr.actual?.['2026']?.v ?? null;
  let standard = hr.standard?.['2026']?.v ?? null;
  // fallback: "מצבה/תקן" text
  if ((actual == null || standard == null) && d?.employeeCount) {
    const m = d.employeeCount.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
    if (m) { actual ??= +m[1]; standard ??= +m[2]; }
    else {
      const m1 = d.employeeCount.match(/^(?:תקן\s*)?(\d+)/);
      if (m1 && actual == null) actual = +m1[1];
    }
  }
  const vacant = actual != null && standard != null ? Math.max(0, Math.round((standard - actual) * 10) / 10) : null;
  const breakdown = {};
  for (const k of ['hrBreakdown', 'hrStandardBreakdown']) {
    for (const [kk, v] of Object.entries(d?.[k] || {})) {
      const pv = parseValue(v, kk);
      if (pv) (breakdown[k === 'hrBreakdown' ? 'actual' : 'standard'] ||= {})[kk] = pv;
    }
  }

  // budget filled in card?
  const cardBudget = {};
  for (const [k, row] of Object.entries(d?.budget || {})) {
    for (const [y, v] of Object.entries(row || {})) {
      const pv = parseValue(v, k);
      if (pv) (cardBudget[k] ||= {})[y] = pv;
    }
  }

  const prog = def.budget ? budgetPrograms.get(def.budget) : null;
  const tasks = (du?.tasks || [])
    .filter((t) => !def.docTaskPrefix || t.task.startsWith(def.docTaskPrefix + ':'))
    .map((t) => ({ task: def.docTaskPrefix ? t.task.replace(new RegExp('^' + def.docTaskPrefix + ':\\s*'), '') : t.task, status: t.status }));

  const unitMetrics = (d?.unitMetrics || []).map((m) => ({
    name: m.name,
    target: m.target,
    values: Object.fromEntries(Object.entries(m.values || {}).map(([y, v]) => [y, parseValue(v, 'um')]).filter(([, v]) => v)),
  }));

  const intl = (d?.intlMetrics || []).filter((m) => !/לא רלוונטי/.test(m.name) || m.score || m.position);
  const intlNA = (d?.intlMetrics || []).some((m) => /לא רלוונטי/.test(m.name));

  // completeness: which sections of the card are filled
  const sections = {
    general: !!(d?.unitMission && d?.unitName),
    services: services.length > 0,
    serviceData: services.some((s) => s.hasData),
    intl: intl.length > 0,
    hr: actual != null,
    hrBreakdown: !!breakdown.actual,
    budget: Object.keys(cardBudget).length > 0,
    events: (d?.eventsTable || []).length > 0,
    analysis: !!textOf(d?.analysisText),
    unitMetrics: unitMetrics.length > 0,
  };
  const completeness = card ? Object.values(sections).filter(Boolean).length / Object.keys(sections).length : 0;

  return {
    id: def.id,
    name: def.name,
    cardName: d?.unitName || null,
    short: def.short,
    group: def.group,
    hasCard: !!card,
    outsideRound: !!def.outsideRound,
    mission: d?.unitMission || '',
    banner: d?.bannerSubtitle || '',
    employeeText: d?.employeeCount || '',
    mainServices: d?.mainServices || [],
    services,
    intl,
    intlNA,
    unitMetrics,
    hr,
    staff: { actual, standard, vacant, vacancyRate: vacant != null && standard ? Math.round((vacant / standard) * 1000) / 10 : null },
    breakdown,
    cardBudget,
    events: d?.eventsTable || [],
    analysis: sanitizeHtml(d?.analysisText || ''),
    sections,
    completeness: Math.round(completeness * 100),
    topics: def.topics || [],
    populations: def.populations || [],
    values: def.values || [],
    doc: du ? {
      name: du.name,
      mission: du.mission,
      scope: du.scope,
      tasks,
      cdoWork: du.cdoWork,
      notes: du.notes.filter((n) => !/^(משימות|עבודה משותפת)/.test(n)),
    } : null,
    budget: prog ? { code: prog.code, name: prog.name, positions: num(prog.positions), gross: num(prog.gross) }
      : def.id === 'sharia-courts' || def.id === 'druze-courts'
        ? (() => { const p = budgetPrograms.get('085119'); return p ? { code: p.code, name: p.name, positions: num(p.positions), gross: num(p.gross), shared: true } : null; })()
        : null,
    source: card ? { file: card.file, format: card.format, modified: card.modified, sha1: card.sha1, alternates: files.slice(1) } : null,
  };
});

for (const c of extracted.cards) if (!usedFiles.has(c.file)) warn.push(`כרטיסייה שלא שויכה ליחידה: ${c.file}`);

// ─────────────────────────────────────────────── validate references
const ids = (arr) => new Set(arr.map((x) => x.id));
const topicIds = ids(T.TOPICS), popIds = ids(T.POPULATIONS), valIds = ids(T.VALUES), unitIds = ids(units);
for (const u of units) {
  u.topics.forEach((t) => topicIds.has(t) || warn.push(`נושא לא מוכר ${t} ב-${u.id}`));
  u.populations.forEach((t) => popIds.has(t) || warn.push(`אוכלוסייה לא מוכרת ${t} ב-${u.id}`));
  u.values.forEach((t) => valIds.has(t) || warn.push(`ערך לא מוכר ${t} ב-${u.id}`));
}
const unitById = new Map(units.map((u) => [u.id, u]));

// journeys: resolve service references
const journeys = T.JOURNEYS.map((j) => ({
  ...j,
  steps: j.steps.map((s) => {
    s.units.forEach((uid) => unitIds.has(uid) || warn.push(`יחידה לא מוכרת ${uid} במסע ${j.id}`));
    const services = [];
    for (const [uid, match] of s.svc || []) {
      const u = unitById.get(uid);
      const found = u?.services.filter((sv) => sv.name.includes(match)) || [];
      if (!found.length) warn.push(`שירות "${match}" לא נמצא ב-${uid} (מסע ${j.id})`);
      found.forEach((f) => services.includes(f.id) || services.push(f.id));
    }
    return { title: s.title, text: s.text, units: s.units, services };
  }),
}));
for (const l of T.LINKS) [l.a, l.b].forEach((x) => unitIds.has(x) || warn.push(`קשר עם יחידה לא מוכרת: ${x}`));

// ─────────────────────────────────────────────── editorial display layer
// תיקוני כתיב בתצוגה (השם הרשמי "הסנגוריה", "ועדת" בתחילת שם). המקור נשמר ב-textFixes ומוצג בשכבת "לחקור".
const SKIP_KEYS = new Set(['source', 'cardName', 'id', 'unit', 'richText']);
const fixText = (t) => E.SPELLING.reduce((x, [re, to]) => x.replace(re, to), t);
function fixDeep(obj, path, log) {
  for (const [k, v] of Object.entries(obj)) {
    if (SKIP_KEYS.has(k) || v == null) continue;
    const p = path ? `${path}.${k}` : k;
    if (typeof v === 'string') {
      const f = fixText(v);
      if (f !== v) { log.push({ field: p, from: v, to: f }); obj[k] = f; }
    } else if (typeof v === 'object') fixDeep(v, p, log);
  }
}
for (const u of units) {
  const log = [];
  for (const s of u.services) {
    const disp = E.DISPLAY_NAMES[s.id];
    if (disp) { s.nameOrig = s.name; s.name = disp; s.editorialName = true; }
  }
  fixDeep(u, '', log);
  u.textFixes = log;
  u.summaryPlain = E.SUMMARY_PLAIN[u.id] || null;
  u.keyTopics = u.topics.slice(0, 3);
  // המספר המעניין: היקף גדול ביותר, אחר כך השינוי החד ביותר, אחר כך 100% דיגיטל, ולבסוף כוח אדם
  const vol = u.services.filter((s) => s.kind === 'activity' && s.metrics.opened?.['2025']?.status === 'num' && !s.metrics.opened['2025'].pct)
    .sort((a, b) => b.metrics.opened['2025'].v - a.metrics.opened['2025'].v)[0];
  const chg = u.services.filter((s) => s.kind === 'activity' && s.change != null && s.metrics.opened['2024'].v >= 200)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))[0];
  const dig = u.services.find((s) => s.metrics.digital?.['2025']?.v === 100);
  if (vol) u.highlight = { rule: 'volume', ruleText: 'השירות עם ההיקף הגדול ביותר שהיחידה דיווחה ל-2025', service: vol.id, value: vol.metrics.opened['2025'].v, year: '2025', digital: vol.metrics.digital?.['2025']?.v ?? null };
  else if (chg) u.highlight = { rule: 'change', ruleText: 'השינוי החד ביותר בין 2024 ל-2025 (שירות עם 200 פעולות ומעלה)', service: chg.id, value: chg.change, year: '2025' };
  else if (dig) u.highlight = { rule: 'digital', ruleText: 'שירות שכל הפניות אליו ב-2025 הגיעו בערוץ דיגיטלי', service: dig.id, value: 100, year: '2025' };
  else if (u.staff.actual != null) u.highlight = { rule: 'staff', ruleText: 'אין ליחידה נתוני היקף שירות, ולכן מוצג כוח האדם', value: u.staff.actual, year: '2026' };
  else u.highlight = null;
}
for (const g of T.GROUPS) g.name = fixText(g.name);

// ─────────────────────────────────────────────── aggregates & insights
const withCard = units.filter((u) => u.hasCard);
const allServices = units.flatMap((u) => u.services);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const staffActual = sum(withCard.map((u) => u.staff.actual || 0));
const staffStandardUnits = withCard.filter((u) => u.staff.actual != null && u.staff.standard != null);
const staffStandard = sum(staffStandardUnits.map((u) => u.staff.standard));
const staffActualPaired = sum(staffStandardUnits.map((u) => u.staff.actual));

const volumeServices = allServices.filter((s) => s.kind === 'activity' && s.metrics.opened?.['2025']?.status === 'num' && !s.metrics.opened['2025'].pct);
const biggest = [...volumeServices].sort((a, b) => b.metrics.opened['2025'].v - a.metrics.opened['2025'].v);
const changers = allServices.filter((s) => s.kind === 'activity' && s.change != null && s.metrics.opened['2024'].v >= 200);
const growth = [...changers].sort((a, b) => b.change - a.change);
const crServices = allServices.filter((s) => s.cr['2025'] != null && s.metrics.opened['2025'].v >= 100);
const vacancy = withCard.filter((u) => u.staff.vacancyRate != null && u.staff.standard >= 10).sort((a, b) => b.staff.vacancyRate - a.staff.vacancyRate);
const digitalFull = allServices.filter((s) => s.metrics.digital?.['2025']?.v === 100);

const fmt = (n) => (n == null ? '' : Number(n).toLocaleString('he-IL', { maximumFractionDigits: 1 }));
const uname = (id) => unitById.get(id).short;
// כל תובנה: כותרת פשוטה (עד 10 מילים) עם מספר אחד, משפט אחד, ופירוט לשכבת "להעמיק". figure הוא המספר שבכותרת, לבדיקה האוטומטית.
const insights = [];
const ins = (o) => insights.push({ ...o, audience: E.INSIGHT_AUDIENCE[o.id] || ['gov', 'employee', 'citizen', 'research'] });
if (biggest[0]) ins({
  id: 'biggest', kicker: 'השירות בהיקף הגדול ביותר',
  title: `${biggest[0].name}: ${big(biggest[0].metrics.opened['2025'].v)} ב-2025`,
  text: `ההיקף השנתי הגדול ביותר מבין כל השירותים בכרטיסיות, ${bi(uname(biggest[0].unit))}.`,
  detail: biggest.slice(1, 4).map((s) => ({ label: s.name, unit: s.unit, value: fmt(s.metrics.opened['2025'].v) })),
  detailLead: 'אחריו:',
  figure: { value: biggest[0].metrics.opened['2025'].v, shown: big(biggest[0].metrics.opened['2025'].v), exact: fmt(biggest[0].metrics.opened['2025'].v) },
  caveat: 'כל יחידה סופרת "פעולה" אחרת, ולכן אין לחבר את המספרים לסך אחד.',
  link: `/unit/${biggest[0].unit}`, services: biggest.slice(0, 6).map((s) => s.id),
});
if (growth[0]) ins({
  id: 'growth', kicker: 'הצמיחה המהירה ביותר',
  title: `${growth[0].name}: עלייה של ${pct0(growth[0].change)}`,
  text: `${bi(uname(growth[0].unit))}: מ-${fmt(growth[0].metrics.opened['2024'].v)} ב-2024 ל-${fmt(growth[0].metrics.opened['2025'].v)} ב-2025.`,
  detail: growth.slice(1, 3).map((s) => ({ label: s.name, unit: s.unit, value: `${s.change > 0 ? '+' : ''}${fmt(s.change)}%` })),
  detailLead: 'צמחו בחדות גם:',
  figure: { value: growth[0].change, shown: pct0(growth[0].change), exact: `${fmt(growth[0].change)}%` },
  caveat: (() => {
    // הקשר מהכרטיסייה עצמה: אם השיעור הדיגיטלי של השירות עלה, חלק מהגידול הוא מעבר ערוץ
    const d = growth[0].metrics.digital;
    const d24 = d?.['2024']?.v, d25 = d?.['2025']?.v;
    const ctx = d24 != null && d25 != null && d25 > d24 ? ` לפי הכרטיסייה, השיעור הדיגיטלי של השירות עלה מ-${fmt(d24)}% ל-${fmt(d25)}%, כך שחלק מהגידול הוא מעבר מנייר לדיגיטל ולא ביקוש חדש.` : '';
    return 'השוואה בין שתי שנים בלבד. שינוי חד יכול לנבוע גם משינוי בהגדרה או באופן הספירה.' + ctx;
  })(),
  link: '/time', services: growth.slice(0, 5).map((s) => s.id),
});
const decline = [...changers].sort((a, b) => a.change - b.change);
if (decline[0] && decline[0].change < 0) ins({
  id: 'decline', kicker: 'הירידה החדה ביותר',
  title: `${decline[0].name}: ירידה של ${pct0(Math.abs(decline[0].change))}`,
  text: `${bi(uname(decline[0].unit))}: מ-${fmt(decline[0].metrics.opened['2024'].v)} ב-2024 ל-${fmt(decline[0].metrics.opened['2025'].v)} ב-2025.`,
  detail: [{ label: 'שם השירות בכרטיסייה', value: decline[0].nameOrig || decline[0].name }],
  figure: { value: Math.abs(decline[0].change), shown: pct0(Math.abs(decline[0].change)), exact: `${fmt(Math.abs(decline[0].change))}%` },
  caveat: 'ירידה בהיקף אינה בהכרח שלילית: היא יכולה לשקף שינוי בביקוש או בדרך הספירה. הסבר אפשרי מופיע לעתים בהערות היחידה.',
  link: `/unit/${decline[0].unit}`, services: decline.slice(0, 4).map((s) => s.id),
});
const crHigh = crServices.filter((s) => s.cr['2025'] > 100).sort((a, b) => b.cr['2025'] - a.cr['2025']);
if (crHigh.length) ins({
  id: 'clearance', kicker: 'שירותים שמצמצמים מלאי',
  title: `${crHigh.length} שירותים צמצמו את המלאי ב-2025`,
  text: 'הם סגרו יותר תיקים מאלה שנפתחו באותה שנה.',
  detail: crHigh.slice(0, 3).map((s) => ({ label: s.name, unit: s.unit, value: `${fmt(s.cr['2025'])}%` })),
  detailLead: 'שיעור הסגירה הגבוה ביותר:',
  figure: { value: crHigh.length, shown: String(crHigh.length), exact: String(crHigh.length) },
  caveat: 'שיעור סגירה (Clearance Rate) מחושב רק כשהיחידה דיווחה גם על תיקים שנפתחו וגם על תיקים שנסגרו באותה שנה, ורק לשירותים עם 100 תיקים ומעלה.',
  link: '/activity', services: crHigh.slice(0, 6).map((s) => s.id),
});
if (vacancy[0]) ins({
  id: 'vacancy', kicker: 'תקנים לא מאוישים',
  title: `${vacancy[0].short}: ${pct0(vacancy[0].staff.vacancyRate)} מהתקנים לא מאוישים`,
  text: `השיעור הגבוה ביותר ביחידות עם 10 תקנים ומעלה. בכל היחידות שדיווחו: ${fmt(staffStandard - staffActualPaired)} תקנים לא מאוישים מתוך ${fmt(staffStandard)}.`,
  detail: vacancy.slice(1, 4).map((u) => ({ label: u.short, unit: u.id, value: `${fmt(u.staff.vacancyRate)}%` })),
  detailLead: 'שיעורים גבוהים גם:',
  figure: { value: vacancy[0].staff.vacancyRate, shown: pct0(vacancy[0].staff.vacancyRate), exact: `${fmt(vacancy[0].staff.vacancyRate)}%` },
  caveat: 'נתוני כוח אדם נכונים ל-1.7.2026 לפי דיווח היחידות. ביחידות עם פחות מ-10 תקנים השיעור לא נכלל בדירוג.',
  link: '/units?metric=vacancyRate', units: vacancy.slice(0, 6).map((u) => u.id),
});
if (digitalFull.length) ins({
  id: 'digital', kicker: 'דיגיטל מלא',
  title: `${digitalFull.length} שירותים פועלים במלואם בדיגיטל`,
  text: 'כל הפניות אליהם ב-2025 הגיעו בערוץ מקוון, לפי דיווח היחידות.',
  detail: digitalFull.slice(0, 4).map((s) => ({ label: s.name, unit: s.unit })),
  detailLead: 'ביניהם:',
  figure: { value: digitalFull.length, shown: String(digitalFull.length), exact: String(digitalFull.length) },
  caveat: 'אחוז הדיגיטל מדווח על ידי היחידות, וכל יחידה מגדירה ערוץ דיגיטלי לפי השירות שלה.',
  link: '/activity?metric=digital', services: digitalFull.map((s) => s.id),
});
const rightsUnits = units.filter((u) => u.topics.includes('human-rights') || u.values.includes('individual-rights'));
ins({
  id: 'rights', kicker: 'זכויות הפרט',
  title: `${rightsUnits.length} יחידות שומרות על זכויות הפרט`,
  text: 'רובן בקבוצות ארגוניות שונות, וזה בדיוק מה שהתרשים הארגוני לא מראה.',
  detail: [{ label: 'מהסנגוריה ועד רשם הזוגיות, מהרשות להגנת הפרטיות ועד האפוטרופוס הכללי.' }],
  figure: { value: rightsUnits.length, shown: String(rightsUnits.length), exact: String(rightsUnits.length) },
  caveat: 'השיוך לנושאים ולערכים הוא סיווג עריכתי של Justice Atlas, לפי ייעוד היחידה והשירותים שדיווחה.',
  link: '/topic/human-rights', units: rightsUnits.map((u) => u.id),
});
for (const g of E.JOURNEY_GROUPS) g.journeys.forEach((j) => journeys.some((x) => x.id === j) || warn.push(`מסע לא מוכר בקבוצה: ${j}`));
if (E.JOURNEY_GROUPS.flatMap((g) => g.journeys).length !== journeys.length) warn.push('לא כל המסעות שויכו לקבוצת תחום חיים');
const journeyUnits = new Set(journeys.flatMap((j) => j.steps.flatMap((s) => s.units)));
ins({
  id: 'journeys', kicker: 'מסעות חיים',
  title: `${journeyUnits.size} יחידות מלוות ${journeys.length} אירועי חיים`,
  text: 'רכישת דירה, הקמת עסק, אובדן בן משפחה, משבר כלכלי ועוד.',
  figure: { value: journeyUnits.size, shown: String(journeyUnits.size), exact: String(journeyUnits.size) },
  caveat: 'המסעות ממחישים מעורבות של יחידות ואינם ייעוץ משפטי.',
  link: '/journeys',
});

// ─────────────────────────────────────────────── assemble

// ─────────────────────────────────────────────── story layer (rights, org, managers, data & AI)
const rightIds = new Set(ST.RIGHTS.map((r) => r.id));
for (const u of units) {
  const st = ST.UNIT_STORY[u.id];
  if (!st) { warn.push(`אין שיוך לזכות ליחידה ${u.id}`); continue; }
  st.rights.forEach((r) => rightIds.has(r) || warn.push(`זכות לא מוכרת ${r} ביחידה ${u.id}`));
  u.story = { rights: st.rights, guard: st.guard, glyph: st.glyph };
}

const managersRaw = JSON.parse(readFileSync(join(ROOT, 'data/taxonomy/managers.json'), 'utf8'));
const PORTRAITS = new Set(
  existsSync(join(ROOT, 'data/media/people')) ? readdirSync(join(ROOT, 'data/media/people')).map((f) => f.replace(/\.\w+$/, '')) : []
);
const managers = [
  ...managersRaw.map((m) => {
    const unitId = ST.MANAGER_UNIT[m.n] || null;
    unitId && !unitById.has(unitId) && warn.push(`מנהל ${m.n}: יחידה לא מוכרת ${unitId}`);
    const hidden = m.status === 'זיהוי ראשוני בלבד';
    const key = String(m.n).padStart(2, '0');
    return {
      n: m.n, unit: unitId, unitName: m.unitName,
      name: hidden ? null : m.name, role: hidden ? null : m.role,
      since: hidden ? null : m.since, sinceKind: hidden ? null : m.sinceKind, term: hidden ? null : m.term,
      status: m.status, verify: !!m.verify, hidden,
      portrait: !hidden && PORTRAITS.has(key) ? `people/${key}.webp` : null,
      photoCredit: hidden ? null : m.photoCredit, photoSource: hidden ? null : m.photoSource, source: hidden ? null : m.source,
      ...(m.level && { level: m.level }), ...(m.orgId && { orgId: m.orgId }), ...(m.aka && { aka: m.aka }), ...(m.office && { office: m.office }),
      ...(m.former && { former: true }), ...((m.former || !unitId) && m.note && { note: m.note }),
    };
  }),
  ...ST.EXTRA_MANAGERS.map((m) => ({ ...m, since: null, verify: false, hidden: false,
    portrait: PORTRAITS.has(String(m.n)) ? `people/${m.n}.webp` : null, photoCredit: 'על בסיס צילום של ד"ר אריאל נבו' })),
];

let orgSeq = 0;
function buildOrg(node, depth = 0) {
  const u = node.unit ? unitById.get(node.unit) : null;
  if (node.unit && !u) warn.push(`מבנה: יחידה לא מוכרת ${node.unit}`);
  const out = {
    id: node.id || (u ? `u:${u.id}` : `n${++orgSeq}`),
    name: u ? u.short : node.name,
    full: u ? u.name : node.full || node.name,
    kind: u ? 'unit' : node.kind || 'sub',
    unit: u ? u.id : null,
    note: node.note || null,
    independent: !!node.independent,
    rights: u ? u.story?.rights || [] : node.rights || [],
    glyph: u ? u.story?.glyph : node.glyph || null,
    guard: u ? u.story?.guard : node.guard || null,
    staff: u ? u.staff.actual ?? null : null,
    children: (node.children || []).map((c) => buildOrg(c, depth + 1)),
  };
  if (u && out.children.length === 0 && u.services.length) {
    out.children = u.services.map((s, i) => ({
      id: `${out.id}:s${i}`, name: s.name, full: s.name, kind: 'service', unit: u.id, svc: i, children: [],
      rights: out.rights, opened: s.metrics?.opened?.['2025']?.status === 'num' ? s.metrics.opened['2025'].v : null,
    }));
  }
  return out;
}
const org = buildOrg(ST.ORG);

// קבוצות האנשים לפי סוג היחידה: מי מופיע בכל חלק, לפי סדר היחידות במבנה הארגוני
const orgNode = (id, n = org) => (n.id === id ? n : n.children.reduce((f, c) => f || orgNode(id, c), null));
managers.forEach((m) => m.orgId && !orgNode(m.orgId) && warn.push(`מנהל ${m.n}: צומת מבנה לא מוכר ${m.orgId}`));
const peopleGroups = ST.PEOPLE_GROUPS.map((g) => ({
  id: g.id, name: g.name, lead: g.lead,
  parts: g.parts.map((p) => {
    const node = p.cluster ? orgNode(p.cluster) : null;
    const cluster = node && { ...node };
    if (p.cluster && !cluster) throw new Error(`קבוצת אנשים: אשכול לא מוכר ${p.cluster}`);
    if (p.first) {
      // מי שמוצגים ראשונים, לפי הסדר: יחידה מהאשכול, או תפקיד שנמצא במקום אחר במבנה
      const top = p.first.map((id) => cluster.children.find((c) => c.unit === id) || orgNode(id));
      if (top.some((c) => !c)) throw new Error(`קבוצת אנשים: ראשונים לא מוכרים ${p.first}`);
      cluster.children = [...top, ...cluster.children.filter((c) => !top.includes(c))];
    }
    const people = cluster
      ? cluster.children.flatMap((c) => managers.filter((m) => (c.unit ? m.unit === c.unit : m.orgId === c.id)))
      : managers.filter((m) => m.unit === p.unit && (!p.level || (p.level === 'district') === (m.level === 'district')));
    return { name: p.name || cluster?.name || null, note: p.note || null, people: people.map((m) => m.n) };
  }),
}));
{
  const seen = peopleGroups.flatMap((g) => g.parts.flatMap((p) => p.people));
  managers.forEach((m) => seen.filter((n) => n === m.n).length !== 1 && warn.push(`מנהל ${m.n}: צריך להופיע בדיוק בקבוצה אחת בעמוד האנשים`));
}
const areas = ST.UNIT_AREAS.map((a) => {
  const n = orgNode(a.cluster);
  if (!n) throw new Error(`תחום יחידות: אשכול לא מוכר ${a.cluster}`);
  return { id: a.art, art: a.art, name: a.name || n.name, lead: a.lead, meet: a.meet, ...(a.meetLabel && { meetLabel: a.meetLabel }), units: n.children.filter((c) => c.unit).map((c) => c.unit) };
});
{
  const seen = [...areas.flatMap((a) => a.units), ...org.children.filter((c) => c.independent && c.unit).map((c) => c.unit)];
  units.forEach((u) => seen.filter((x) => x === u.id).length !== 1 && warn.push(`יחידה ${u.id}: צריכה להופיע בדיוק בתחום אחד`));
}
const inOrg = new Set();
(function walk(n) { n.unit && n.kind === 'unit' && inOrg.add(n.unit); n.children.forEach(walk); })(org);
units.forEach((u) => inOrg.has(u.id) || warn.push(`יחידה חסרה במבנה: ${u.id}`));

const cdoEntries = [];
for (const u of units) {
  for (const raw of u.doc?.cdoWork || []) {
    const tag = (raw.match(/\[([^\]]+)\]\s*$/) || [])[1] || null;
    const text = raw.replace(/\s*\[[^\]]+\]\s*$/, '');
    const pillars = ST.CDO.pillars.filter((p) => p.match.test(text)).map((p) => p.id);
    const order = ['ai', 'measure', 'analytics', 'data'];
    const primary = order.find((p) => pillars.includes(p)) || 'data';
    cdoEntries.push({ unit: u.id, text, tag, pillars: pillars.length ? pillars : ['data'], primary });
  }
}
const story = {
  ...ST.STORY,
  rights: ST.RIGHTS,
  org,
  managers,
  peopleGroups,
  areas,
  cdo: { title: ST.CDO.title, lead: ST.CDO.lead, pillars: ST.CDO.pillars.map(({ match, ...p }) => p), entries: cdoEntries },
};

const atlas = {
  meta: {
    title: 'Justice Atlas | משרד המשפטים בנתונים',
    builtAt: new Date().toISOString(),
    extractedAt: extracted.extractedAt,
    cardsCount: extracted.cards.length,
    unitsWithCard: withCard.length,
    duplicates: units.filter((u) => u.source?.alternates?.length).map((u) => ({ unit: u.id, used: u.source.file, alternates: u.source.alternates })),
    docFile: doc?.file || null,
    docModified: doc?.modified || null,
  },
  totals: {
    units: units.length,
    unitsWithCard: withCard.length,
    staffActual,
    staffActualUnits: withCard.filter((u) => u.staff.actual != null).length,
    staffStandard,
    staffActualPaired,
    staffStandardUnits: staffStandardUnits.length,
    services: allServices.length,
    servicesWithData: allServices.filter((s) => s.hasData).length,
    intlMetrics: sum(units.map((u) => u.intl.length)),
    unitMetrics: sum(units.map((u) => u.unitMetrics.length)),
    events: sum(units.map((u) => u.events.length)),
    topics: T.TOPICS.length,
    journeys: journeys.length,
    tasks2026: sum(units.map((u) => u.doc?.tasks.length || 0)),
  },
  groups: T.GROUPS,
  domains: T.DOMAINS,
  topics: T.TOPICS,
  populations: T.POPULATIONS,
  values: T.VALUES,
  activities: T.ACTIVITIES.map(({ keywords, ...a }) => a),
  journeys,
  links: T.LINKS,
  units,
  insights,
  story,
  editorial: {
    glossary: E.GLOSSARY,
    synonyms: E.SYNONYMS,
    families: E.FAMILIES,
    perspectives: E.PERSPECTIVES,
    journeyGroups: E.JOURNEY_GROUPS,
    journeyDisclaimer: E.JOURNEY_DISCLAIMER,
  },
  ministry: {
    budget: doc?.budget || null,
    goals: doc?.goals || [],
    timeline: doc?.timeline || [],
    glossary: doc?.glossary || [],
    gaps: doc?.gaps || [],
    groupsDoc: doc?.groups || [],
  },
  warnings: warn,
};

mkdirSync(join(ROOT, 'data/build'), { recursive: true });
writeFileSync(join(ROOT, 'data/build/atlas.json'), JSON.stringify(atlas, null, 1));

// ─────────────────────────────────────────────── encrypt
function readCode() {
  if (process.env.ACCESS_CODE) return process.env.ACCESS_CODE.trim();
  const envPath = join(ROOT, '.env.local');
  if (existsSync(envPath)) {
    const m = readFileSync(envPath, 'utf8').match(/^ACCESS_CODE=(.+)$/m);
    if (m) return m[1].trim();
  }
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  const code = 'JA-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('').replace(/(.{4})/, '$1-');
  writeFileSync(envPath, `# קוד הכניסה ל-Justice Atlas. אל תשמרו את הקובץ בגיט.\nACCESS_CODE=${code}\n`);
  console.log(`נוצר קוד כניסה חדש ונשמר ב-.env.local: ${code}`);
  return code;
}

const code = readCode();
const ITER = 310000;
// מלח קבוע לכל האתר (נשמר ב-.env.local), כדי שהמפתח יהיה יציב ושקבצי הכספת לא ישתנו בכל בנייה
function readSalt() {
  const envPath = join(ROOT, '.env.local');
  const env = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
  const m = env.match(/^ATLAS_SALT=(.+)$/m);
  if (m) return new Uint8Array(Buffer.from(m[1].trim(), 'base64'));
  const s = crypto.getRandomValues(new Uint8Array(16));
  writeFileSync(envPath, env.replace(/\n?$/, '\n') + `ATLAS_SALT=${Buffer.from(s).toString('base64')}\n`);
  return s;
}
const salt = readSalt();
const iv = crypto.getRandomValues(new Uint8Array(12));
const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(code.normalize('NFKC').toUpperCase()), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, baseKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(atlas))));
const b64 = (u8) => Buffer.from(u8).toString('base64');
mkdirSync(join(ROOT, 'public/data'), { recursive: true });
writeFileSync(join(ROOT, 'public/data/atlas.enc.json'), JSON.stringify({ v: 1, kdf: 'PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));

// ─────────────────────────────────────────────── vault
// דיוקנאות ומדיה אישית (הקול והאווטאר) מוצפנים באותו מפתח, כל קובץ עם IV משלו: 12 בתים של IV ואחריהם הצופן.
// המקור הגלוי נשמר ב-data/media (מחוץ לגיט), והמוצפן ב-public/vault.
const MEDIA = join(ROOT, 'data/media');
const VAULT = join(ROOT, 'public/vault');
const keep = new Set();
let vaultCount = 0;
const { createHash } = await import('node:crypto');
const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)])) : []);
for (const file of walk(MEDIA)) {
  const rel = file.slice(MEDIA.length + 1);
  if (rel.startsWith('.') || rel.includes('/.')) continue;
  // IV נגזר מהמלח, מהנתיב ומהתוכן: קובץ שלא השתנה מקבל צופן זהה (אין שינוי בגיט), וקובץ ששונה מקבל IV חדש
  const data = readFileSync(file);
  const fiv = new Uint8Array(createHash('sha256').update(salt).update(rel).update(data).digest().subarray(0, 12));
  const out = join(VAULT, rel + '.bin');
  keep.add(out);
  if (existsSync(out) && Buffer.compare(readFileSync(out).subarray(0, 12), Buffer.from(fiv)) === 0) { vaultCount++; continue; }
  const enc = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: fiv }, key, data));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.concat([Buffer.from(fiv), Buffer.from(enc)]));
  vaultCount++;
}
for (const f of walk(VAULT)) if (!keep.has(f)) rmSync(f);
console.log(`כספת: ${vaultCount} קבצים מוצפנים`);

console.log(`יחידות: ${units.length} (עם כרטיסייה: ${withCard.length}) | שירותים: ${allServices.length} | מצבה: ${staffActual} | תובנות: ${insights.length}`);
if (warn.length) { console.log(`\nאזהרות (${warn.length}):`); warn.forEach((w) => console.log(' - ' + w)); }

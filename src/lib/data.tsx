import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Atlas, Group, Journey, Named, Service, Topic, Unit, Domain, Right, Manager } from './types';

export interface Index {
  atlas: Atlas;
  unit: Map<string, Unit>;
  group: Map<string, Group>;
  domain: Map<string, Domain>;
  topic: Map<string, Topic>;
  population: Map<string, Named>;
  value: Map<string, Named>;
  activity: Map<string, Named>;
  journey: Map<string, Journey>;
  service: Map<string, Service>;
  services: Service[];
  unitsByTopic: Map<string, Unit[]>;
  unitsByPopulation: Map<string, Unit[]>;
  unitsByValue: Map<string, Unit[]>;
  journeysByUnit: Map<string, Journey[]>;
  journeysByTopic: Map<string, Journey[]>;
  journeysByPopulation: Map<string, Journey[]>;
  unitsWithCard: Unit[];
  right: Map<string, Right>;
  unitsByRight: Map<string, Unit[]>;
  managerByUnit: Map<string, Manager>;
  /** בעלי תפקידים בכירים בתוך היחידה: משנים ופרקליטי מחוז */
  teamByUnit: Map<string, Manager[]>;
}

function push<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const arr = m.get(k);
  if (arr) {
    if (!arr.includes(v)) arr.push(v);
  } else m.set(k, [v]);
}

export function buildIndex(atlas: Atlas): Index {
  const byId = <T extends { id: string }>(arr: T[]) => new Map(arr.map((x) => [x.id, x]));
  const services = atlas.units.flatMap((u) => u.services);
  const unitsByTopic = new Map<string, Unit[]>();
  const unitsByPopulation = new Map<string, Unit[]>();
  const unitsByValue = new Map<string, Unit[]>();
  for (const u of atlas.units) {
    u.topics.forEach((t) => push(unitsByTopic, t, u));
    u.populations.forEach((p) => push(unitsByPopulation, p, u));
    u.values.forEach((v) => push(unitsByValue, v, u));
  }
  const journeysByUnit = new Map<string, Journey[]>();
  const journeysByTopic = new Map<string, Journey[]>();
  const journeysByPopulation = new Map<string, Journey[]>();
  for (const j of atlas.journeys) {
    j.steps.forEach((s) => s.units.forEach((u) => push(journeysByUnit, u, j)));
    j.topics.forEach((t) => push(journeysByTopic, t, j));
    j.populations.forEach((p) => push(journeysByPopulation, p, j));
  }
  return {
    atlas,
    unit: byId(atlas.units),
    group: byId(atlas.groups),
    domain: byId(atlas.domains),
    topic: byId(atlas.topics),
    population: byId(atlas.populations),
    value: byId(atlas.values),
    activity: byId(atlas.activities),
    journey: byId(atlas.journeys),
    service: byId(services),
    services,
    unitsByTopic,
    unitsByPopulation,
    unitsByValue,
    journeysByUnit,
    journeysByTopic,
    journeysByPopulation,
    unitsWithCard: atlas.units.filter((u) => u.hasCard),
    right: byId(atlas.story.rights),
    unitsByRight: (() => {
      const m = new Map<string, Unit[]>();
      atlas.units.forEach((u) => u.story?.rights.forEach((r) => push(m, r, u)));
      return m;
    })(),
    managerByUnit: new Map(atlas.story.managers.filter((m) => m.unit && !m.level).map((m) => [m.unit as string, m])),
    teamByUnit: (() => {
      const t = new Map<string, Manager[]>();
      atlas.story.managers.forEach((m) => m.unit && m.level && push(t, m.unit, m));
      return t;
    })(),
  };
}

const Ctx = createContext<Index | null>(null);

export function DataProvider({ atlas, children }: { atlas: Atlas; children: ReactNode }) {
  const idx = useMemo(() => buildIndex(atlas), [atlas]);
  return <Ctx.Provider value={idx}>{children}</Ctx.Provider>;
}

export function useAtlas(): Index {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAtlas מחוץ ל-DataProvider');
  return v;
}

/* ---------- מדדים להשוואה בין יחידות ---------- */

export interface UnitMetricDef {
  id: string;
  label: string;
  short: string;
  unit: string;
  period: string;
  source: string;
  get: (u: Unit, idx: Index) => number | null;
  note?: string;
  /** מדד שמתאים לגודל (סכום הגיוני של חלקים) */
  additive: boolean;
}

export const UNIT_METRICS: UnitMetricDef[] = [
  {
    id: 'staff',
    label: 'עובדים בפועל',
    short: 'עובדים',
    unit: 'עובדים',
    period: '2026 (מועד מילוי הכרטיסייה)',
    source: 'כרטיסיות היחידות, פרק כוח אדם',
    get: (u) => u.staff.actual,
    additive: true,
    note: 'כולל רק יחידות שמילאו את מצבת העובדים. היחידות סופרות לעיתים גם סטודנטים, מתמחים ובנות שירות.',
  },
  {
    id: 'standard',
    label: 'תקנים מאושרים',
    short: 'תקנים',
    unit: 'תקנים',
    period: '2026',
    source: 'כרטיסיות היחידות, פרק כוח אדם',
    get: (u) => u.staff.standard,
    additive: true,
  },
  {
    id: 'vacancyRate',
    label: 'שיעור תקנים לא מאוישים',
    short: 'לא מאויש',
    unit: '%',
    period: '2026',
    source: 'חישוב: (תקן − בפועל) ÷ תקן, לפי הכרטיסייה',
    get: (u) => u.staff.vacancyRate,
    additive: false,
    note: 'ערך שלילי פירושו יותר עובדים מתקנים (למשל בגלל העסקה זמנית).',
  },
  {
    id: 'budget',
    label: 'תקציב ברוטו מוצע',
    short: 'תקציב',
    unit: 'מיליון ₪',
    period: 'הצעת התקציב 2026',
    source: 'מסמך הידע המרכז, לפי תכנית תקציב',
    get: (u) => (u.budget && !u.budget.shared ? u.budget.gross : null),
    additive: true,
    note: 'רק יחידות שיש להן תכנית תקציב נפרדת. יחידות המטה מתוקצבות יחד ב"מטה המשרד".',
  },
  {
    id: 'services',
    label: 'שירותים בכרטיסייה',
    short: 'שירותים',
    unit: 'שירותים',
    period: 'כרטיסייה',
    source: 'כרטיסיות היחידות, פרק שירותים',
    get: (u) => (u.hasCard ? u.services.length : null),
    additive: true,
  },
  {
    id: 'tasks',
    label: 'משימות 2026',
    short: 'משימות',
    unit: 'משימות',
    period: 'תכנית העבודה 2026',
    source: 'מסמך הידע המרכז',
    get: (u) => (u.doc ? u.doc.tasks.length : null),
    additive: true,
  },
  {
    id: 'topics',
    label: 'נושאים',
    short: 'נושאים',
    unit: 'נושאים',
    period: 'מיפוי עריכתי',
    source: 'טקסונומיית Justice Atlas',
    get: (u) => u.topics.length,
    additive: false,
  },
  {
    id: 'completeness',
    label: 'שלמות הכרטיסייה',
    short: 'שלמות',
    unit: '%',
    period: 'כרטיסייה',
    source: 'חישוב: חלק הפרקים שמולאו',
    get: (u) => (u.hasCard ? u.completeness : null),
    additive: false,
  },
  {
    id: 'equal',
    label: 'גודל שווה',
    short: 'שווה',
    unit: '',
    period: '',
    source: '',
    get: () => 1,
    additive: true,
  },
];

export const metricById = (id: string) => UNIT_METRICS.find((m) => m.id === id) ?? UNIT_METRICS[0];

/* ---------- יחידות קשורות ---------- */

export function relatedUnits(u: Unit, idx: Index, limit = 8) {
  const scores = new Map<string, { unit: Unit; score: number; why: string[] }>();
  const add = (other: Unit, s: number, why: string) => {
    if (other.id === u.id) return;
    const cur = scores.get(other.id) ?? { unit: other, score: 0, why: [] };
    cur.score += s;
    if (!cur.why.includes(why)) cur.why.push(why);
    scores.set(other.id, cur);
  };
  for (const l of idx.atlas.links) {
    if (l.a === u.id) add(idx.unit.get(l.b)!, 3, l.label);
    if (l.b === u.id) add(idx.unit.get(l.a)!, 3, l.label);
  }
  for (const t of u.topics) for (const o of idx.unitsByTopic.get(t) ?? []) add(o, 1, idx.topic.get(t)!.name);
  for (const j of idx.journeysByUnit.get(u.id) ?? [])
    for (const s of j.steps) for (const o of s.units) add(idx.unit.get(o)!, 0.5, `מסע: ${j.name}`);
  return [...scores.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

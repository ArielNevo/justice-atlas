// טיפוסי הנתונים שהסקריפט scripts/build-data.mjs מייצר (atlas.json)

export type Status = 'num' | 'text' | 'na';

export interface Value {
  raw: string;
  v?: number | null;
  pct?: boolean;
  approx?: boolean;
  sum?: boolean;
  note?: string;
  status: Status;
}

export type YearMap<T> = Record<string, T>;

export type MetricKey = 'opened' | 'closed' | 'inventory' | 'sla' | 'digital' | 'satisfaction';

export interface Service {
  id: string;
  unit: string;
  name: string;
  kind: 'activity' | 'indicator';
  activity: string;
  source: string;
  richText?: string;
  metrics: Partial<Record<MetricKey, YearMap<Value>>>;
  cr: YearMap<number>;
  change: number | null;
  hasData: boolean;
  /** השם כפי שנמסר בכרטיסייה, כשמוצג שם קצר עריכתי */
  nameOrig?: string;
  editorialName?: boolean;
}

export interface IntlMetric {
  name: string;
  score: string;
  scale: string;
  position: string;
  details: string;
}

export interface UnitMetric {
  name: string;
  target: string;
  values: YearMap<Value>;
}

export interface Staff {
  actual: number | null;
  standard: number | null;
  vacant: number | null;
  vacancyRate: number | null;
}

export interface DocTask {
  task: string;
  status: string;
}

export interface UnitDoc {
  name: string;
  mission: string;
  scope: string;
  tasks: DocTask[];
  cdoWork: string[];
  notes: string[];
}

export interface UnitBudget {
  code: string;
  name: string;
  positions: number | null;
  gross: number | null;
  shared?: boolean;
  note?: string;
}

export interface UnitSource {
  file: string;
  format: 'json' | 'dom' | 'static';
  modified: string;
  sha1: string;
  alternates: string[];
}

export type SectionKey =
  | 'general'
  | 'services'
  | 'serviceData'
  | 'intl'
  | 'hr'
  | 'hrBreakdown'
  | 'budget'
  | 'events'
  | 'analysis'
  | 'unitMetrics';

export interface Unit {
  id: string;
  name: string;
  cardName: string | null;
  short: string;
  group: string;
  hasCard: boolean;
  outsideRound: boolean;
  mission: string;
  banner: string;
  employeeText: string;
  mainServices: string[];
  services: Service[];
  intl: IntlMetric[];
  intlNA: boolean;
  unitMetrics: UnitMetric[];
  hr: Record<string, YearMap<Value>>;
  staff: Staff;
  breakdown: Record<string, Record<string, Value>>;
  cardBudget: Record<string, unknown>;
  events: { event: string; detail: string }[];
  analysis: string;
  sections: Record<SectionKey, boolean>;
  completeness: number;
  topics: string[];
  populations: string[];
  values: string[];
  doc: UnitDoc | null;
  budget: UnitBudget | null;
  source: UnitSource | null;
  story?: { rights: string[]; guard: string; glyph: string };
  /** "מה היחידה עושה" בשפה פשוטה. ניסוח עריכתי. */
  summaryPlain: string | null;
  keyTopics: string[];
  highlight: Highlight | null;
  /** תיקוני כתיב שנעשו בתצוגה, עם הטקסט המקורי */
  textFixes: { field: string; from: string; to: string }[];
}

export interface Highlight {
  rule: 'volume' | 'change' | 'digital' | 'staff';
  ruleText: string;
  service?: string;
  value: number;
  year: string;
  digital?: number | null;
}

export interface Group {
  id: string;
  name: string;
  short: string;
  color: string;
  description: string;
}

export interface Domain {
  id: string;
  name: string;
  color: string;
}

export interface Topic {
  id: string;
  name: string;
  domain: string;
  description: string;
  frameworks: string[];
}

export interface Named {
  id: string;
  name: string;
  description?: string;
}

export interface JourneyStep {
  title: string;
  text: string;
  units: string[];
  services: string[];
}

export interface Journey {
  id: string;
  name: string;
  icon: string;
  populations: string[];
  topics: string[];
  story: string;
  steps: JourneyStep[];
}

export interface Link {
  a: string;
  b: string;
  type: string;
  label: string;
  source: string;
}

export type PerspectiveId = 'gov' | 'employee' | 'citizen' | 'research';

export interface Insight {
  id: string;
  kicker: string;
  /** כותרת פשוטה, עד 10 מילים, עם מספר אחד */
  title: string;
  /** משפט אחד מתחת לכותרת */
  text: string;
  detailLead?: string;
  detail?: { label: string; unit?: string; value?: string }[];
  figure: { value: number; shown: string; exact: string };
  audience: PerspectiveId[];
  caveat: string;
  link: string;
  services?: string[];
  units?: string[];
}

export interface Atlas {
  meta: {
    title: string;
    builtAt: string;
    extractedAt: string;
    cardsCount: number;
    unitsWithCard: number;
    duplicates: { unit: string; used: string; alternates: string[] }[];
    docFile: string;
    docModified: string;
  };
  totals: {
    units: number;
    unitsWithCard: number;
    staffActual: number;
    staffActualUnits: number;
    staffStandard: number;
    staffActualPaired: number;
    staffStandardUnits: number;
    services: number;
    servicesWithData: number;
    intlMetrics: number;
    unitMetrics: number;
    events: number;
    topics: number;
    journeys: number;
    tasks2026: number;
  };
  groups: Group[];
  domains: Domain[];
  topics: Topic[];
  populations: Named[];
  values: Named[];
  activities: Named[];
  journeys: Journey[];
  links: Link[];
  units: Unit[];
  insights: Insight[];
  story: Story;
  editorial: Editorial;
  ministry: {
    budget: {
      summary: { item: string; value: string }[];
      programs: { code: string; name: string; positions: string; gross: string }[];
    };
    goals: { goal: string; directions: string[] }[];
    timeline: { when: string; event: string }[];
    glossary: { term: string; definition: string }[];
    gaps: { topic: string; detail: string; handling: string }[];
    groupsDoc: { group: string; units: string[] }[];
  };
  warnings: string[];
}

/* ---------- שכבת הסיפור ---------- */

export interface Right {
  id: string;
  name: string;
  short: string;
  color: string;
  glyph: string;
  promise: string;
  how: string;
}

export interface OrgNode {
  id: string;
  name: string;
  full: string;
  kind: 'root' | 'branch' | 'cluster' | 'unit' | 'unit-like' | 'role' | 'sub' | 'service' | 'external';
  unit: string | null;
  note?: string | null;
  /** יחידה עצמאית באחריות השר, שאינה כפופה למנהל הכללי */
  independent?: boolean;
  rights: string[];
  glyph?: string | null;
  guard?: string | null;
  staff?: number | null;
  svc?: number;
  opened?: number | null;
  children: OrgNode[];
}

export interface Manager {
  n: number;
  unit: string | null;
  orgId?: string;
  unitName: string;
  name: string | null;
  role: string | null;
  since: string | null;
  sinceKind?: string | null;
  term?: string | null;
  status: string;
  verify: boolean;
  hidden: boolean;
  note?: string | null;
  portrait: string | null;
  photoCredit?: string | null;
  photoSource?: string | null;
  source?: string | null;
  /** תפקיד בתוך היחידה, מתחת לראש היחידה */
  level?: 'deputy' | 'district';
  /** תיאור האגף שהאדם מנהל בתוך היחידה: ניסוח ומספרים מעמוד רשמי */
  office?: { lead: string; text: string; points: string[]; figures: { value: string; label: string }[]; sourceLabel: string; sourceNote: string };
  /** כתיבים נוספים של השם, לחיפוש בלבד */
  aka?: string[];
  /** סיים/ה את התפקיד */
  former?: boolean;
}
/** תחום בכניסה הראשונה לעמוד היחידות */
export interface UnitArea {
  id: string;
  art: string;
  name: string;
  lead: string;
  meet: string;
  meetLabel?: string;
  units: string[];
}
export interface PeopleGroup {
  id: string;
  name: string;
  lead: string;
  parts: { name: string | null; note: string | null; people: number[] }[];
}

export interface CdoPillar {
  id: string;
  name: string;
  color: string;
  glyph: string;
  lead: string;
  points: string[];
}

export interface CdoEntry {
  unit: string;
  text: string;
  tag: string | null;
  pillars: string[];
  primary: string;
}

export interface Story {
  title: string;
  lead: string;
  chapters: { kicker: string; title: string; text: string }[];
  rights: Right[];
  org: OrgNode;
  managers: Manager[];
  peopleGroups: PeopleGroup[];
  areas: UnitArea[];
  cdo: { title: string; lead: string; pillars: CdoPillar[]; entries: CdoEntry[] };
}

/* ---------- שכבה עריכתית: מילון, נקודות מבט ומשפחות ---------- */

export interface GlossaryTerm {
  term: string;
  definition: string;
  also: string[];
  plain?: string;
}

export interface Lens {
  to: string;
  q: string;
  name: string;
  mini?: string;
}

export interface Family {
  id: 'structure' | 'impact' | 'performance';
  name: string;
  tagline: string;
  q: string;
  gate?: Lens;
  lenses: Lens[];
}

export interface Perspective {
  id: PerspectiveId;
  name: string;
  icon: string;
  who: string;
  question: string;
  route: { to: string; label: string; why: string }[];
  emphasis: string[];
  hidden: string[];
  tone: string;
  staff: boolean;
}

export interface Editorial {
  glossary: GlossaryTerm[];
  synonyms: Record<string, string[]>;
  families: Family[];
  perspectives: Perspective[];
  journeyGroups: { id: string; name: string; journeys: string[] }[];
  journeyDisclaimer: string;
}

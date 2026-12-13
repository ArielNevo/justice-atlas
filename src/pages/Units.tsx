import { LensHead } from '../components/Depth';
import * as d3 from 'd3';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Empty, HowToRead, Legend, Seg, SourceNote, TopicChip, VizActions } from '../components/ui';
import { NextSteps, ViewBy } from '../components/Depth';
import { metricById, UNIT_METRICS, useAtlas, type Index } from '../lib/data';
import { fmt, fmtPct } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import type { Unit } from '../lib/types';
import UnitAreas from '../components/UnitAreas';
import Hierarchy from '../viz/Hierarchy';
import Network, { type NetLink, type NetNode } from '../viz/Network';

type View = 'areas' | 'treemap' | 'pack' | 'tree' | 'network' | 'table';
type ColorBy = 'group' | 'completeness';

const VIEWS: { id: View; label: string }[] = [
  { id: 'areas', label: 'תחומים' },
  { id: 'treemap', label: 'מפת עץ' },
  { id: 'pack', label: 'עיגולים' },
  { id: 'tree', label: 'היררכיה' },
  { id: 'network', label: 'רשת' },
  { id: 'table', label: 'טבלה' },
];

const completenessColor = d3.scaleLinear<string>().domain([0, 50, 100]).range(['#E88D54', '#F4BF36', '#319C9B']);

function valueText(u: Unit, metricId: string, idx: Index) {
  const m = metricById(metricId);
  const v = m.get(u, idx);
  if (v == null) return 'לא דווח';
  if (m.unit === '%') return fmtPct(v);
  if (m.id === 'budget') return fmt(v) + ' מ׳ ₪';
  return fmt(v) + ' ' + m.unit;
}

export function unitNetwork(idx: Index, colorOf: (u: Unit) => string, metricId: string) {
  const m = metricById(metricId);
  const vals = idx.atlas.units.map((u) => m.get(u, idx) ?? 0);
  const max = d3.max(vals) || 1;
  const nodes: NetNode[] = idx.atlas.units.map((u) => ({
    id: u.id,
    label: u.short,
    kind: 'unit',
    r: m.id === 'equal' ? 9 : 5 + Math.sqrt((m.get(u, idx) ?? 0) / max) * 22,
    color: colorOf(u),
    cluster: u.group,
    tip: (
      <>
        <b>{u.name}</b>
        <span className="t-meta">
          {m.label}: {valueText(u, metricId, idx)}
        </span>
      </>
    ),
  }));
  const links: NetLink[] = [];
  const units = idx.atlas.units;
  for (let i = 0; i < units.length; i++)
    for (let j = i + 1; j < units.length; j++) {
      const shared = units[i].topics.filter((t) => units[j].topics.includes(t)).length;
      if (shared >= 2) links.push({ source: units[i].id, target: units[j].id, w: shared, kind: 'topic' });
    }
  for (const l of idx.atlas.links) links.push({ source: l.a, target: l.b, w: 3, kind: 'process', label: l.label });
  return { nodes, links };
}

const GROUP_POS: Record<string, [number, number]> = {
  legal: [0.72, 0.3],
  authorities: [0.3, 0.3],
  rights: [0.72, 0.75],
  tribunals: [0.3, 0.75],
  staff: [0.5, 0.52],
};

export default function Units() {
  useDocTitle('יחידות');
  const idx = useAtlas();
  const { atlas } = idx;
  const navigate = useNavigate();
  const [viewQ, setView] = useQueryState('view', '');
  const [area, setArea] = useQueryState('area', '');
  const [metric, setMetric] = useQueryState('metric', 'staff');
  const [colorBy, setColorBy] = useQueryState('color', 'group');
  const [groupF, setGroupF] = useQueryState('group', '');
  const [topicF, setTopicF] = useQueryState('topic', '');
  const [sel, setSel] = useQueryState('sel', '');
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 }>({ key: metric, dir: -1 });
  // בלי תצוגה בכתובת נפתחים התחומים. קישור עם מדד, סינון או יחידה נבחרת מוביל ישר לתרשים.
  const [params] = useSearchParams();
  const view = viewQ || (['metric', 'group', 'topic', 'sel', 'color'].some((k) => params.has(k)) ? 'treemap' : 'areas');
  const vizRef = useRef<HTMLDivElement>(null);

  const m = metricById(metric);
  const colorOf = (u: Unit) => (colorBy === 'completeness' ? (u.hasCard ? completenessColor(u.completeness) : '#c9c2b2') : idx.group.get(u.group)!.color);
  const passes = (u: Unit) => (!groupF || u.group === groupF) && (!topicF || u.topics.includes(topicF));
  const filtered = atlas.units.filter(passes);
  const withValue = filtered.filter((u) => m.get(u, idx) != null && (m.get(u, idx) as number) > 0);
  const missing = filtered.filter((u) => !withValue.includes(u));
  const selected = sel ? idx.unit.get(sel) : undefined;

  const leaves = (m.additive ? withValue : filtered).map((u) => ({
    id: u.id,
    label: u.short,
    group: u.group,
    value: m.additive ? (m.get(u, idx) as number) : Math.max(1, m.get(u, idx) ?? 1),
    color: colorOf(u),
    tip: (
      <>
        <b>{u.name}</b>
        <span className="t-meta">
          {m.label}: {valueText(u, metric, idx)}
        </span>
      </>
    ),
  }));

  const net = useMemo(() => unitNetwork(idx, colorOf, metric), [idx, metric, colorBy]); // eslint-disable-line react-hooks/exhaustive-deps
  const netNodes = useMemo(() => net.nodes.filter((n) => passes(idx.unit.get(n.id)!)), [net, groupF, topicF]); // eslint-disable-line react-hooks/exhaustive-deps

  const tableRows = useMemo(() => {
    const rows = filtered.map((u) => ({ u, vals: Object.fromEntries(UNIT_METRICS.filter((x) => x.id !== 'equal').map((x) => [x.id, x.get(u, idx)])) as Record<string, number | null> }));
    return rows.sort((a, b) => {
      if (sort.key === 'name') return a.u.short.localeCompare(b.u.short, 'he') * sort.dir;
      const av = a.vals[sort.key];
      const bv = b.vals[sort.key];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      return (av - bv) * sort.dir;
    });
  }, [filtered, sort, idx]);

  const csv = () => [
    ['יחידה', 'קבוצה', ...UNIT_METRICS.filter((x) => x.id !== 'equal').map((x) => `${x.label} (${x.period})`), 'כרטיסייה'],
    ...tableRows.map((r) => [r.u.name, idx.group.get(r.u.group)!.name, ...UNIT_METRICS.filter((x) => x.id !== 'equal').map((x) => r.vals[x.id] ?? ''), r.u.source?.file ?? 'אין כרטיסייה']),
  ];

  const pick = (id: string | null) => setSel(id ?? '');
  const th = (key: string, label: string, n = true) => (
    <th className={n ? 'n' : undefined} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))}>
        {label} {sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : ''}
      </button>
    </th>
  );

  return (
    <div className="wrap page">
      <LensHead
        path="/units"
        conclusion={view === 'areas' ? null : undefined}
        lede={view === 'areas' ? `המשרד בנוי מ-${atlas.story.areas.length} תחומים. בחרו תחום כדי לראות מה עושים בו, ומה התפקיד של כל יחידה.` : `${atlas.units.length} יחידות ב-${atlas.groups.length} קבוצות. בחרו תצוגה ומדד, סננו לפי קבוצה או נושא, ולחצו על יחידה כדי לראות את פרטיה.`}
      >
        <ViewBy current="units" />
      </LensHead>

      {view === 'areas' && (
        <>
          <div className="toolbar">
            <Seg label="תצוגה" value={view as View} onChange={(v) => setView(v)} options={VIEWS} />
          </div>
          <UnitAreas open={area} onOpen={setArea} />
        </>
      )}
      {view !== 'areas' && (
      <>
      <div className="toolbar">
        <Seg label="תצוגה" value={view as View} onChange={(v) => setView(v)} options={VIEWS} />
        {view !== 'table' && (
          <label className="control">
            גודל לפי
            <select value={metric} onChange={(e) => setMetric(e.target.value)}>
              {UNIT_METRICS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {view !== 'table' && (
          <label className="control">
            צבע לפי
            <select value={colorBy} onChange={(e) => setColorBy(e.target.value as ColorBy)}>
              <option value="group">קבוצת יחידות</option>
              <option value="completeness">שלמות הכרטיסייה</option>
            </select>
          </label>
        )}
        <label className="control">
          קבוצה
          <select value={groupF} onChange={(e) => setGroupF(e.target.value)}>
            <option value="">כל הקבוצות</option>
            {atlas.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          נושא
          <select value={topicF} onChange={(e) => setTopicF(e.target.value)}>
            <option value="">כל הנושאים</option>
            {atlas.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <span className="spacer" />
        <VizActions target={() => vizRef.current} name={`justice-atlas-units-${view}-${metric}`} title={`יחידות משרד המשפטים לפי ${m.label}`} source={m.source || 'כרטיסיות היחידות'} csv={csv} />
      </div>

      <div className="split">
        <div className="viz-frame" ref={vizRef}>
          <HowToRead>
            <ul>
              {view === 'treemap' && <li>כל מלבן הוא יחידה. השטח שלו יחסי ל{m.label}. המלבנים מקובצים לפי קבוצת היחידות.</li>}
              {view === 'pack' && <li>כל עיגול קטן הוא יחידה, והשטח שלו יחסי ל{m.label}. העיגולים הגדולים הם הקבוצות.</li>}
              {view === 'tree' && <li>מהמרכז (המשרד) אל הקבוצות ואל היחידות. גודל הנקודה יחסי ל{m.label}.</li>}
              {view === 'network' && <li>קו דק מחבר יחידות ששותפות לשני נושאים או יותר. קו כהה ומקווקו הוא קשר עבודה ישיר שמתואר בכרטיסיות. לחצו על יחידה כדי להדגיש את שכנותיה.</li>}
              {view === 'table' && <li>לחצו על כותרת עמודה כדי למיין. "לא דווח" פירושו שהיחידה לא מילאה את הנתון, ולא שהוא אפס.</li>}
              {!m.additive && view !== 'table' && view !== 'network' && <li>{m.label} אינו מדד של גודל, ולכן השטחים מציגים אותו להשוואה בלבד ולא כחלק מסכום.</li>}
              {m.note && <li>{m.note}</li>}
            </ul>
          </HowToRead>

          {view === 'table' ? (
            <div className="table-wrap" style={{ maxHeight: 640 }}>
              <table>
                <thead>
                  <tr>
                    {th('name', 'יחידה', false)}
                    {UNIT_METRICS.filter((x) => x.id !== 'equal').map((x) => th(x.id, x.short))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map(({ u, vals }) => (
                    <tr key={u.id} style={{ background: u.id === sel ? '#fff6d8' : undefined }}>
                      <td>
                        <Link to={'/unit/' + u.id} style={{ fontWeight: 600 }}>
                          {u.short}
                        </Link>
                        <span className="sub">
                          <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: idx.group.get(u.group)!.color, marginInlineEnd: 5 }} />
                          {idx.group.get(u.group)!.short}
                          {!u.hasCard && ' · אין כרטיסייה'}
                        </span>
                      </td>
                      {UNIT_METRICS.filter((x) => x.id !== 'equal').map((x) => (
                        <td key={x.id} className="n" style={{ color: vals[x.id] == null ? 'var(--muted)' : undefined }}>
                          {vals[x.id] == null ? 'לא דווח' : x.unit === '%' ? fmtPct(vals[x.id]) : fmt(vals[x.id])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : view === 'network' ? (
            <Network
              nodes={netNodes}
              links={net.links}
              height={620}
              labels="big"
              bigThreshold={11}
              selected={sel || null}
              onSelect={pick}
              clusterPos={GROUP_POS}
              strength={-90}
              linkStyle={(k) => (k === 'process' ? { stroke: '#102A43', dash: '5 3' } : { stroke: '#b9c5cf' })}
              ariaLabel="רשת יחידות לפי נושאים משותפים וקשרי עבודה"
            />
          ) : leaves.length === 0 ? (
            <Empty>אין יחידות שעונות על הסינון ויש להן נתון ב{m.label}. נסו לשנות את המדד או את הסינון.</Empty>
          ) : (
            <Hierarchy mode={view as 'treemap' | 'pack' | 'tree'} leaves={leaves} groups={atlas.groups.map((g) => ({ id: g.id, label: g.name, color: g.color }))} rootLabel="משרד המשפטים" height={view === 'tree' ? 760 : 600} selected={sel || null} onSelect={pick} ariaLabel={`יחידות המשרד לפי ${m.label}`} />
          )}

          {view !== 'table' && (
            <>
              {colorBy === 'group' ? (
                <Legend items={[...atlas.groups.map((g) => ({ label: g.name, color: g.color })), ...(view === 'network' ? [{ label: 'קשר עבודה ישיר', color: '#102A43', shape: 'line' as const }] : [])]} />
              ) : (
                <Legend items={[{ label: 'שלמות נמוכה', color: completenessColor(20) }, { label: 'בינונית', color: completenessColor(55) }, { label: 'גבוהה', color: completenessColor(90) }, { label: 'אין כרטיסייה', color: '#c9c2b2' }]} />
              )}
              {m.additive && m.id !== 'equal' && missing.length > 0 && view !== 'network' && (
                <p className="small muted" style={{ marginTop: 10 }}>
                  לא מוצגות ({missing.length}) כי אין להן נתון ב{m.label}:{' '}
                  {missing.map((u, i) => (
                    <span key={u.id}>
                      {i > 0 && ', '}
                      <Link to={'/unit/' + u.id}>{u.short}</Link>
                    </span>
                  ))}
                </p>
              )}
            </>
          )}
          <SourceNote source={m.source || 'כרטיסיות היחידות'} period={m.period || undefined} />
        </div>

        <aside className="card panel" aria-live="polite">
          {selected ? (
            <UnitPanel u={selected} metric={metric} onClose={() => setSel('')} onOpen={() => navigate('/unit/' + selected.id)} />
          ) : (
            <div className="panel-empty">
              <h3 style={{ marginBottom: 8 }}>בחרו יחידה</h3>
              <p>לחצו על יחידה בתרשים כדי לראות כאן את עיקרי הנתונים שלה. מכאן אפשר לעבור לפרופיל המלא, עם כל המידע שבכרטיסייה.</p>
              <div className="divider" />
              <h4>הגדולות לפי {m.label}</h4>
              <ol className="small" style={{ paddingInlineStart: 18, marginTop: 8 }}>
                {[...withValue]
                  .sort((a, b) => (m.get(b, idx) ?? 0) - (m.get(a, idx) ?? 0))
                  .slice(0, 6)
                  .map((u) => (
                    <li key={u.id}>
                      <button type="button" className="chip" style={{ border: 0, padding: 0, background: 'none', color: 'var(--blue)' }} onClick={() => setSel(u.id)}>
                        {u.short}
                      </button>{' '}
                      <span className="muted num">{valueText(u, metric, idx)}</span>
                    </li>
                  ))}
              </ol>
            </div>
          )}
        </aside>
      </div>
      </>
      )}
      <NextSteps path="/units" />
    </div>
  );
}

function UnitPanel({ u, metric, onClose, onOpen }: { u: Unit; metric: string; onClose: () => void; onOpen: () => void }) {
  const idx = useAtlas();
  const g = idx.group.get(u.group)!;
  const journeys = idx.journeysByUnit.get(u.id) ?? [];
  const mission = (u.mission || u.doc?.mission || '').replace(/\s+/g, ' ');
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <span className="tag" style={{ background: g.color, color: '#fff' }}>
          {g.name}
        </span>
        <button type="button" className="btn small" onClick={onClose} aria-label="סגירת הפאנל">
          ✕
        </button>
      </div>
      <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.35rem', margin: '10px 0 4px' }}>{u.name}</h3>
      {!u.hasCard && <p className="small" style={{ color: 'var(--bad)' }}>אין ליחידה כרטיסייה בסבב הנוכחי. המידע מגיע ממסמך הידע המרכז בלבד.</p>}
      <dl className="kv">
        {!['staff', 'standard', 'services', 'tasks', 'equal'].includes(metric) && (
          <>
            <dt>{metricById(metric).label}</dt>
            <dd className="num">{valueText(u, metric, idx)}</dd>
          </>
        )}
        <dt>עובדים בפועל</dt>
        <dd className="num">{u.staff.actual != null ? fmt(u.staff.actual, 0) : 'לא דווח'}</dd>
        <dt>תקנים</dt>
        <dd className="num">{u.staff.standard != null ? fmt(u.staff.standard) : 'לא דווח'}</dd>
        <dt>שירותים בכרטיסייה</dt>
        <dd className="num">{u.services.length}</dd>
        <dt>משימות 2026</dt>
        <dd className="num">{u.doc?.tasks.length ?? 0}</dd>
      </dl>
      {mission && <p className="small clamp" style={{ WebkitLineClamp: 5 }}>{mission}</p>}
      <div className="chips" style={{ margin: '10px 0' }}>
        {u.topics.map((t) => (
          <TopicChip key={t} id={t} />
        ))}
      </div>
      {journeys.length > 0 && (
        <p className="small muted">
          משתתפת ב-{journeys.length} מסעות חיים: {journeys.map((j) => j.name).join(', ')}
        </p>
      )}
      <button type="button" className="btn primary" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} onClick={onOpen}>
        לפרופיל המלא של היחידה
      </button>
    </div>
  );
}

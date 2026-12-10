import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HowToRead, Legend, PageHead, SectionHead, SourceNote, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt, fmtCompact, fmtPct, showValue } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import type { Service } from '../lib/types';
import { BarList, Scatter } from '../viz/Charts';

const Y_METRICS = [
  { id: 'cr', label: 'קצב סגירה (נסגרו ÷ נפתחו)', ref: 100 },
  { id: 'digital', label: 'שיעור פניות דיגיטליות' },
  { id: 'sla', label: 'עמידה ב-SLA' },
  { id: 'satisfaction', label: 'שביעות רצון' },
] as const;

function yVal(s: Service, m: string, y: string): number | null {
  if (m === 'cr') return s.cr[y] ?? null;
  const v = s.metrics[m as 'digital' | 'sla' | 'satisfaction']?.[y];
  return v && v.status === 'num' && v.v != null ? v.v : null;
}

export default function Activity() {
  useDocTitle('פעילות');
  const idx = useAtlas();
  const { atlas } = idx;
  const [a, setA] = useQueryState('a', '');
  const [metric, setMetric] = useQueryState('metric', 'cr');
  const [year, setYear] = useQueryState('year', '2025');
  const [sel, setSel] = useQueryState('sel', '');
  const ref = useRef<HTMLDivElement>(null);
  const ym = Y_METRICS.find((x) => x.id === metric) ?? Y_METRICS[0];

  const services = idx.services.filter((s) => s.kind === 'activity' && (!a || s.activity === a));
  const points = useMemo(
    () =>
      services
        .map((s) => {
          const x = s.metrics.opened?.[year];
          const y = yVal(s, metric, year);
          if (!x || x.status !== 'num' || !x.v || y == null) return null;
          const u = idx.unit.get(s.unit)!;
          return {
            id: s.id,
            x: x.v,
            y,
            color: idx.group.get(u.group)!.color,
            label: s.name,
            r: s.id === sel ? 9 : 6.5,
            tip: (
              <>
                <b>{s.name}</b>
                <span className="t-meta">
                  {u.short} · נפתחו {fmt(x.v, 0)} · {ym.label}: {metric === 'satisfaction' && !s.metrics.satisfaction?.[year]?.pct ? fmt(y) : fmtPct(y)}
                </span>
              </>
            ),
          };
        })
        .filter((p): p is NonNullable<typeof p> => !!p),
    [services, metric, year, idx, sel, ym.label],
  );
  const selected = sel ? idx.service.get(sel) : undefined;

  const actCounts = atlas.activities
    .map((x) => {
      const ss = idx.services.filter((s) => s.activity === x.id);
      return { x, n: ss.length, withData: ss.filter((s) => s.hasData).length, units: new Set(ss.map((s) => s.unit)).size };
    })
    .filter((r) => r.n > 0)
    .sort((p, q) => q.n - p.n);

  const csv = () => [
    ['שירות', 'יחידה', 'סוג פעילות', 'שנה', 'נפתחו', 'נסגרו', 'מלאי', 'קצב סגירה %', 'SLA', 'דיגיטלי', 'שביעות רצון'],
    ...services.map((s) => [s.name, idx.unit.get(s.unit)!.short, idx.activity.get(s.activity)?.name ?? '', year, s.metrics.opened?.[year]?.raw ?? '', s.metrics.closed?.[year]?.raw ?? '', s.metrics.inventory?.[year]?.raw ?? '', s.cr[year] != null ? Math.round(s.cr[year] * 10) / 10 : '', s.metrics.sla?.[year]?.raw ?? '', s.metrics.digital?.[year]?.raw ?? '', s.metrics.satisfaction?.[year]?.raw ?? '']),
  ];

  const tableRows = [...services].filter((s) => s.metrics.opened?.[year]?.v).sort((p, q) => (q.metrics.opened![year].v ?? 0) - (p.metrics.opened![year].v ?? 0));

  return (
    <div className="wrap page">
      <PageHead kicker="עדשת הפעילות" title="מה המשרד עושה, ובאיזה קצב" lede="כל נקודה היא שירות מתוך כרטיסיות היחידות. ציר אחד מראה היקף, השני את קצב הסגירה, השיעור הדיגיטלי, העמידה ביעד או שביעות הרצון." />

      <div className="toolbar">
        <label className="control">
          סוג פעילות
          <select value={a} onChange={(e) => setA(e.target.value)}>
            <option value="">כל הסוגים</option>
            {atlas.activities.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          ציר אנכי
          <select value={metric} onChange={(e) => setMetric(e.target.value)}>
            {Y_METRICS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          שנה
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
          </select>
        </label>
        <span className="spacer" />
        <VizActions target={() => ref.current} name={`justice-atlas-activity-${metric}-${year}`} title={`שירותי משרד המשפטים: היקף מול ${ym.label}, ${year}`} source="כרטיסיות היחידות" csv={csv} />
      </div>

      <div className="split">
        <div className="viz-frame" ref={ref}>
          <HowToRead>
            <ul>
              <li>ציר אופקי: כמה תיקים או פניות נפתחו בשנה, בסולם לוגריתמי (כל קו הוא פי 10). מימין קטן, משמאל גדול.</li>
              {metric === 'cr' && <li>ציר אנכי: קצב סגירה. מעל הקו המקווקו (100%) נסגרו יותר תיקים משנפתחו, כלומר המלאי קטן.</li>}
              {metric !== 'cr' && <li>ציר אנכי: {ym.label}, כפי שהיחידה דיווחה.</li>}
              <li>כל יחידה סופרת "תיק" בדרכה. אפשר להשוות קצב סגירה בין שירותים, אבל לא לחבר את ההיקפים לסכום אחד.</li>
            </ul>
          </HowToRead>
          {points.length ? (
            <Scatter points={points} xLabel={`נפתחו ב-${year} (סולם לוגריתמי)`} yLabel={ym.label} logX refY={'ref' in ym ? ym.ref : undefined} yFmt={(v) => (metric === 'satisfaction' ? fmt(v) : v + '%')} xFmt={fmtCompact} onPick={(id) => setSel(id === sel ? '' : id)} selected={sel || null} ariaLabel={`פיזור שירותים: היקף מול ${ym.label}`} />
          ) : (
            <div className="empty">אין שירותים עם נתוני היקף ו{ym.label} ב-{year} עבור הסינון הזה. נסו שנה או סוג פעילות אחרים.</div>
          )}
          <Legend items={atlas.groups.map((g) => ({ label: g.name, color: g.color, shape: 'dot' }))} />
          <SourceNote source="כרטיסיות היחידות, פרק נתוני שירותים" period={year} note={`${points.length} שירותים מוצגים מתוך ${services.length}. השאר לא דיווחו את שני הנתונים.`} />
        </div>
        <aside className="card panel" aria-live="polite">
          {selected ? (
            <div>
              <span className="tag">{idx.activity.get(selected.activity)?.name}</span>
              <h3 style={{ margin: '10px 0 4px' }}>{selected.name}</h3>
              <Link to={'/unit/' + selected.unit}>{idx.unit.get(selected.unit)!.name}</Link>
              <table style={{ marginTop: 12 }}>
                <tbody>
                  {(['opened', 'closed', 'inventory', 'sla', 'digital', 'satisfaction'] as const).map((k) =>
                    selected.metrics[k]?.[year] ? (
                      <tr key={k}>
                        <td>{{ opened: 'נפתחו', closed: 'נסגרו', inventory: 'מלאי', sla: 'SLA', digital: 'דיגיטלי', satisfaction: 'שביעות רצון' }[k]}</td>
                        <td className="n">{showValue(selected.metrics[k]![year])}</td>
                      </tr>
                    ) : null,
                  )}
                  {selected.cr[year] != null && (
                    <tr>
                      <td>קצב סגירה</td>
                      <td className="n">{fmtPct(selected.cr[year])}</td>
                    </tr>
                  )}
                </tbody>
              </table>
              <Link to={`/unit/${selected.unit}#svc-${selected.id.split(':')[1]}`} className="btn primary" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}>
                לכל נתוני השירות
              </Link>
            </div>
          ) : (
            <div className="panel-empty">
              <h3 style={{ marginBottom: 8 }}>בחרו שירות</h3>
              <p>לחצו על נקודה כדי לראות את הנתונים של השירות כפי שדווחו.</p>
            </div>
          )}
        </aside>
      </div>

      <section className="section">
        <SectionHead title="סוגי הפעילות" sub="כמה שירותים מכל סוג מופיעים בכרטיסיות. סופרים שירותים, לא היקפים." />
        <div className="grid g2">
          <div className="card">
            <BarList rows={actCounts.map((r) => ({ id: r.x.id, label: r.x.name, value: r.n, display: `${r.n} שירותים`, sub: `${r.units} יחידות · ${r.withData} עם נתוני היקף`, color: r.x.id === a ? 'var(--gold)' : '#2459A6' }))} onPick={(id) => setA(id === a ? '' : id)} selected={a || null} />
            <SourceNote source="כרטיסיות היחידות; סיווג אוטומטי של האטלס לפי מילות מפתח בשם השירות" />
          </div>
          <div className="card">
            <h4>השירותים הגדולים ב-{year}</h4>
            <div className="table-wrap" style={{ marginTop: 10, maxHeight: 460 }}>
              <table>
                <thead>
                  <tr>
                    <th>שירות</th>
                    <th className="n">נפתחו</th>
                    <th className="n">קצב סגירה</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.slice(0, 30).map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link to={`/unit/${s.unit}#svc-${s.id.split(':')[1]}`}>{s.name}</Link>
                        <span className="sub">{idx.unit.get(s.unit)!.short}</span>
                      </td>
                      <td className="n">{showValue(s.metrics.opened![year])}</td>
                      <td className="n">{s.cr[year] != null ? fmtPct(s.cr[year], 0) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Empty, LongText, Meter, PopulationChip, Rich, SectionHead, ShareButton, SourceNote, Stat, TASK_STATUS, TaskStatus, TopicChip, UnitChip, ValueChip, Icon } from '../components/ui';
import { relatedUnits, useAtlas } from '../lib/data';
import { downloadCSV } from '../lib/exporting';
import { fmt, fmtPct, fmtSigned, showValue } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import { BREAKDOWN_LABEL, FORMAT_LABEL, HR_LABEL, METRIC_KEYS, METRIC_LABEL, SECTION_LABEL } from '../lib/labels';
import type { Service, Unit, SectionKey } from '../lib/types';
import NotFound from './NotFound';
import { RightBadge, UnitEmblem } from '../components/Emblem';
import { VaultImg } from '../components/Vault';
import TeamList from '../components/Team';
import { Breadcrumbs, EditorialTag, Info, Layered, NextSteps, RouteProgress, Term, useDepth } from '../components/Depth';
import { usePerspective } from '../lib/perspective';
import { big, isSelection, pct0 } from '../lib/hebrew';

function years(s: Service) {
  const ys = new Set<string>();
  METRIC_KEYS.forEach((k) => Object.keys(s.metrics[k] ?? {}).forEach((y) => ys.add(y)));
  Object.keys(s.cr).forEach((y) => ys.add(y));
  return [...ys].sort();
}

function ServiceCard({ s, n }: { s: Service; n: number }) {
  const { activity } = useAtlas();
  const ys = years(s);
  const rows = METRIC_KEYS.filter((k) => s.metrics[k] && Object.keys(s.metrics[k]!).length);
  return (
    <article className="service anchor" id={'svc-' + s.id.split(':')[1]}>
      <div className="service-head">
        <div>
          <div className="tiny muted">שירות {n}</div>
          <h3>{s.name}</h3>
          {s.nameOrig && (
            <div className="tiny muted">
              בכרטיסייה: {s.nameOrig} {s.editorialName && <EditorialTag title="שם קצר לתצוגה שנכתב לאטלס. השם המקורי מופיע לידו." />}
            </div>
          )}
        </div>
        <div className="chips">
          <Link className="chip" to={'/activity?a=' + s.activity}>
            {activity.get(s.activity)?.name}
          </Link>
          {s.kind === 'indicator' && <span className="tag info" title="מדד תקשורתי ולא היקף פעילות. לא נכלל בדירוגי היקף">מדד, לא היקף</span>}
          {s.change != null && s.kind === 'activity' && <span className={'tag ' + (s.change >= 0 ? 'info' : 'warn')}>{fmtSigned(s.change)} נפתחו, 2024←2025</span>}
        </div>
      </div>
      <div className="service-body">
        {rows.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>מדד</th>
                  {ys.map((y) => (
                    <th key={y} className="n">
                      {y}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((k) => (
                  <tr key={k}>
                    <td>{METRIC_LABEL[k]}</td>
                    {ys.map((y) => {
                      const v = s.metrics[k]?.[y];
                      return (
                        <td key={y} className="n" title={v?.raw}>
                          {v ? (
                            <>
                              {v.status === 'num' ? showValue(v) : <span className="muted">{v.raw}</span>}
                              {v.note && <span className="sub">{v.note}</span>}
                            </>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {Object.keys(s.cr).length > 0 && (
                  <tr>
                    <td>
                      קצב סגירה (Clearance)
                      <span className="sub">נסגרו ÷ נפתחו, חישוב של האטלס</span>
                    </td>
                    {ys.map((y) => (
                      <td key={y} className="n" style={{ fontWeight: 700, color: s.cr[y] == null ? undefined : s.cr[y] >= 100 ? 'var(--ok)' : 'var(--bad)' }}>
                        {s.cr[y] != null ? fmtPct(s.cr[y]) : '—'}
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          !s.richText && <Empty>לא דווחו נתונים כמותיים לשירות הזה בכרטיסייה.</Empty>
        )}
        {s.richText && <Rich html={s.richText} />}
        {s.source && (
          <div className="small" style={{ background: '#f6f2e7', borderRadius: 8, padding: '10px 12px' }}>
            <b>הערות היחידה ומקור הנתון:</b>
            <div className="prewrap" style={{ marginTop: 4 }}>
              {s.source}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

function SectionMissing({ u, k, what }: { u: Unit; k: SectionKey; what: string }) {
  if (!u.hasCard) return <Empty>אין ליחידה כרטיסייה בסבב הנוכחי, ולכן אין כאן {what}.</Empty>;
  return <Empty>הפרק "{SECTION_LABEL[k]}" לא מולא בכרטיסייה של היחידה.</Empty>;
}

export default function UnitProfile() {
  const { id = '' } = useParams();
  const idx = useAtlas();
  const loc = useLocation();
  const u = idx.unit.get(id);
  const { showStaff } = usePerspective();
  const [depth, setDepth] = useDepth();
  useDocTitle(u?.short ?? 'יחידה');

  // קישור עמוק לשירות או לפרק (למשל #svc-3) פותח את הרמה שבה הוא נמצא
  useEffect(() => {
    if (!loc.hash) return;
    const k = loc.hash.slice(1);
    const need = /^(svc-|services|links|numbers|tasks|unit-metrics|events)/.test(k) ? 2 : /^(about|intl|budget|analysis|sources|fixes|hr)/.test(k) ? 3 : 1;
    if (need > depth) {
      setDepth(need as 2 | 3);
      return;
    }
    const el = document.getElementById(k);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }, [loc.hash, id, depth]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!u) return <NotFound what="יחידה" />;

  const g = idx.group.get(u.group)!;
  const journeys = idx.journeysByUnit.get(u.id) ?? [];
  const related = relatedUnits(u, idx);
  const team = idx.teamByUnit.get(u.id) ?? [];
  const deputies = team.filter((m) => m.level === 'deputy');
  const districts = team.filter((m) => m.level === 'district');
  const links = idx.atlas.links.filter((l) => l.a === u.id || l.b === u.id);
  const tasks = u.doc?.tasks ?? [];
  const taskCounts = Object.keys(TASK_STATUS).map((s) => ({ s, n: tasks.filter((t) => t.status === s).length }));
  const hrYears = [...new Set(Object.values(u.hr).flatMap((y) => Object.keys(y)))].sort();
  const bdKeys = Object.keys(BREAKDOWN_LABEL).filter((k) => u.breakdown.actual?.[k] || u.breakdown.standard?.[k]);
  const umYears = [...new Set(u.unitMetrics.flatMap((m) => Object.keys(m.values)))].sort();
  const anchor = (k: string) => ({ id: k, className: 'section anchor' });

  const exportUnit = () => {
    const rows: (string | number | null)[][] = [['שירות', 'מדד', 'שנה', 'ערך כפי שנמסר', 'ערך מספרי']];
    for (const s of u.services) {
      for (const k of METRIC_KEYS) for (const [y, v] of Object.entries(s.metrics[k] ?? {})) rows.push([s.name, METRIC_LABEL[k], y, v.raw, v.v ?? null]);
      for (const [y, v] of Object.entries(s.cr)) rows.push([s.name, 'קצב סגירה (חישוב)', y, '', Math.round(v * 10) / 10]);
    }
    downloadCSV(rows, `justice-atlas-${u.id}-services`);
  };

  return (
    <>
      <section className="profile-hero" style={{ ['--group' as string]: g.color }}>
        <div className="wrap">
          <Breadcrumbs items={[{ label: 'מבנה', to: '/#family-structure' }, { label: 'יחידות', to: '/units' }, { label: g.name, to: '/units?group=' + g.id }, { label: u.short }]} />
          <RouteProgress />
          <div className="unit-top">
            <div className="unit-understand">
              <div className="row gap-s" style={{ alignItems: 'center', gap: 14 }}>
                <UnitEmblem unit={u} size={64} />
                <h1>{u.name}</h1>
              </div>
              {u.cardName && u.cardName !== u.name && u.cardName !== u.textFixes.find((f) => f.field === 'name')?.from && <p className="muted" style={{ margin: '6px 0 0' }}>בכרטיסייה: {u.cardName}</p>}
              <p className="unit-plain">
                {u.summaryPlain ?? u.doc?.mission?.replace(/\s*\[[^\]]+\]/g, '') ?? u.mission}
                {u.summaryPlain && <EditorialTag title="משפט בשפה פשוטה שנכתב לאטלס לפי ייעוד היחידה בכרטיסייה. הייעוד כפי שדווח מופיע ברמה 3." />}
              </p>
              {u.keyTopics.length > 0 && (
                <div className="chips key-topics" aria-label="נושאים מרכזיים">
                  {u.keyTopics.map((t) => (
                    <TopicChip key={t} id={t} />
                  ))}
                </div>
              )}
              <UnitIdentity unit={u} />
            </div>
            <div className="unit-side">
              <Highlight u={u} />
              <div className="chips" style={{ gap: 8 }}>
                <ShareButton />
                {u.services.length > 0 && (
                  <button type="button" className="btn small" onClick={exportUnit}>
                    <Icon name="download" />
                    נתוני השירותים (CSV)
                  </button>
                )}
                <button type="button" className="btn small" onClick={() => window.print()}>
                  הדפסה
                </button>
              </div>
            </div>
          </div>
          {idx.atlas.story.org.children.some((n) => n.independent && n.unit === u.id) && (
            <p className="small" style={{ marginTop: 12 }}>
              <b>יחידה עצמאית באחריות שר המשפטים.</b> היא פועלת לצד המשרד ואינה כפופה למנהל הכללי. <Link to="/rights#map">למפת המשרד</Link>
            </p>
          )}
          {!u.hasCard && (
            <div className="empty" style={{ marginTop: 14, borderColor: 'var(--coral)' }}>
              ליחידה הזו אין כרטיסייה בסבב הנוכחי{u.outsideRound ? ' (היא מחוץ לסבב הכרטיסיות)' : ''}. כל מה שמוצג כאן מגיע ממסמך הידע המרכז ומהמיפוי העריכתי.
            </div>
          )}
        </div>
      </section>

      <div className="wrap unit-layers">
        <Layered
          label2="להעמיק: שירותים, מסעות וקשרים"
          label3="לנתונים המלאים: כל שדות הכרטיסייה"
          level2={
            <>
              {deputies.length + districts.length > 0 && (
                <section className="section anchor" id="team">
                  <SectionHead title="בעלי תפקידים בכירים" sub="לפי האתר הממשלתי והודעות המינוי" />
                  {deputies.length > 0 && districts.length > 0 && <h3>המשנים</h3>}
                  {deputies.length > 0 && <TeamList people={deputies} />}
                  {districts.length > 0 && (
                    <>
                      <h3 style={{ marginTop: 20 }}>פרקליטי המחוז</h3>
                      <TeamList people={districts} />
                    </>
                  )}
                </section>
              )}
              <section className="section anchor" id="numbers">
                <SectionHead title="במספרים" sub="מה היחידה דיווחה, ומה חסר" />
          <div className="grid unit-stats">
            {showStaff && <Stat value={u.staff.actual != null ? fmt(u.staff.actual, 0) : 'לא דווח'} label={<Term t="מצבה">עובדים בפועל</Term>} meta={u.staff.actual != null ? 'כרטיסייה, 1.7.2026' : 'היחידה לא מסרה'} accent={false} />}
            {showStaff && <Stat value={u.staff.standard != null ? fmt(u.staff.standard) : 'לא דווח'} label={<Term t="תקן">תקנים</Term>} meta={u.staff.vacancyRate != null ? `${fmtPct(u.staff.vacancyRate)} לא מאויש` : 'היחידה לא מסרה'} accent={false} />}
            <Stat value={u.services.length} label="שירותים בכרטיסייה" meta={`${u.services.filter((s) => s.hasData).length} עם נתוני היקף`} accent={false} />
            {showStaff && <Stat value={u.budget?.gross != null ? fmt(u.budget.gross) : '—'} label="תקציב ברוטו (מ׳ ₪)" meta={u.budget ? (u.budget.shared ? `תכנית ${u.budget.code}, משותפת` : `תכנית ${u.budget.code} · הצעת 2026`) : 'אין תכנית נפרדת'} accent={false} />}
            {showStaff && <Stat value={tasks.length} label="משימות 2026" meta="מסמך הידע המרכז" accent={false} />}
            <Stat value={u.hasCard ? fmtPct(u.completeness, 0) : '—'} label="שלמות הכרטיסייה" meta="חלק הפרקים שמולאו" accent={false} />
          </div>
              </section>
        <section {...anchor('services')}>
          <SectionHead title="שירותים ונתוני פעילות" sub="כל הנתונים כפי שנמסרו בכרטיסייה. ערך שאינו מספר מוצג כטקסט המקורי. קצב הסגירה הוא חישוב של האטלס." />
          {u.services.length ? (
            <div style={{ display: 'grid', gap: 14 }}>
              {u.services.map((s, i) => (
                <ServiceCard key={s.id} s={s} n={i + 1} />
              ))}
            </div>
          ) : (
            <SectionMissing u={u} k="services" what="פירוט שירותים" />
          )}
        </section>
        {u.populations.length > 0 && (
          <section className="section anchor" id="populations">
            <SectionHead title="למי היחידה נותנת מענה" sub="אוכלוסיות שהיחידה משרתת, לפי המיפוי העריכתי של האטלס" />
            <div className="chips">
              {u.populations.map((p) => (
                <PopulationChip key={p} id={p} />
              ))}
            </div>
          </section>
        )}
        <section {...anchor('links')}>
          <SectionHead title="קשרים" sub="יחידות קשורות, מסעות חיים וקשרי עבודה" />
          <div className="grid g3">
            <div className="card">
              <h3 className="h4">יחידות קשורות</h3>
              <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                {related.map((r) => (
                  <div key={r.unit.id}>
                    <UnitChip id={r.unit.id} />
                    <div className="tiny muted" style={{ marginTop: 2 }}>
                      {r.why.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <h3 className="h4">מסעות חיים</h3>
              {journeys.length ? (
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {journeys.map((j) => (
                    <div key={j.id}>
                      <Link to={'/journey/' + j.id} style={{ fontWeight: 700 }}>
                        {j.name}
                      </Link>
                      <div className="tiny muted">
                        {j.steps
                          .filter((s) => s.units.includes(u.id))
                          .map((s) => s.title)
                          .join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small muted">היחידה לא משויכת לאף מסע חיים במיפוי הנוכחי.</p>
              )}
            </div>
            <div className="card">
              <h3 className="h4">קשרי עבודה מתועדים</h3>
              {links.length ? (
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {links.map((l, i) => (
                    <div key={i}>
                      <UnitChip id={l.a === u.id ? l.b : l.a} />
                      <div className="tiny" style={{ marginTop: 2 }}>
                        {l.label}
                      </div>
                      <div className="tiny muted">מקור: {l.source}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="small muted">לא תועדו קשרי עבודה ישירים.</p>
              )}
            </div>
          </div>
        </section>
{showStaff && (
        <section {...anchor('hr')}>
          <SectionHead title="כוח אדם" sub="תקן, מצבה ותנועת עובדים, ופילוח לפי סוג משרה" />
          {Object.keys(u.hr).length || bdKeys.length ? (
            <div className="grid g2">
              <div className="card">
                <h3 className="h4">תמונת מצב</h3>
                {u.staff.standard != null && u.staff.actual != null && (
                  <div style={{ margin: '12px 0 16px' }}>
                    <div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        <b className="num">{fmt(u.staff.actual, 0)}</b> בפועל מתוך <b className="num">{fmt(u.staff.standard)}</b> תקנים
                      </span>
                      <span className="num">{fmtPct((u.staff.actual / u.staff.standard) * 100)}</span>
                    </div>
                    <Meter value={u.staff.actual} max={Math.max(u.staff.standard, u.staff.actual)} color={g.color} label="שיעור איוש" />
                  </div>
                )}
                <table>
                  <thead>
                    <tr>
                      <th>נתון</th>
                      {hrYears.map((y) => (
                        <th key={y} className="n">
                          {y}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(u.hr).map(([k, ys]) => (
                      <tr key={k}>
                        <td>{HR_LABEL[k] ?? k}</td>
                        {hrYears.map((y) => (
                          <td key={y} className="n">
                            {ys[y] ? (ys[y].status === 'num' ? showValue(ys[y]) : <span className="muted">{ys[y].raw}</span>) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card">
                <h3 className="h4">פילוח לפי סוג משרה</h3>
                {bdKeys.length ? (
                  <table style={{ marginTop: 10 }}>
                    <thead>
                      <tr>
                        <th>סוג</th>
                        <th className="n">בפועל</th>
                        <th className="n">תקן</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bdKeys.map((k) => (
                        <tr key={k}>
                          <td>{BREAKDOWN_LABEL[k]}</td>
                          <td className="n">{showValue(u.breakdown.actual?.[k]) || '—'}</td>
                          <td className="n">{showValue(u.breakdown.standard?.[k]) || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="small muted">הפילוח לא מולא בכרטיסייה.</p>
                )}
              </div>
            </div>
          ) : (
            <SectionMissing u={u} k="hr" what="נתוני כוח אדם" />
          )}
          <SourceNote source="כרטיסיית היחידה, פרק כוח אדם" period="2026" />
        </section>
)}
        <section {...anchor('tasks')}>
          <SectionHead title="תכנית העבודה 2026" sub="משימות היחידה וסטטוס האישור שלהן, לפי מסמך הידע המרכז" />
          {tasks.length ? (
            <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(220px, 1fr)', gap: 16 }}>
              <div className="card">
                {tasks.map((t, i) => (
                  <div key={i} className="task">
                    <span className="status-light" style={{ background: TASK_STATUS[t.status]?.color ?? '#ccc' }} aria-hidden />
                    <span style={{ flex: 1 }}>{t.task}</span>
                    <TaskStatus status={t.status} />
                  </div>
                ))}
              </div>
              <div className="card">
                <h3 className="h4">סיכום סטטוסים</h3>
                <div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', margin: '12px 0' }}>
                  {taskCounts
                    .filter((c) => c.n)
                    .map((c) => (
                      <span key={c.s} style={{ flex: c.n, background: TASK_STATUS[c.s].color }} title={`${c.s}: ${c.n}`} />
                    ))}
                </div>
                {taskCounts
                  .filter((c) => c.n)
                  .map((c) => (
                    <div key={c.s} className="small" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        <span className="status-light" style={{ display: 'inline-block', marginInlineEnd: 6, marginTop: 0, verticalAlign: 'middle', background: TASK_STATUS[c.s].color }} />
                        {c.s}
                      </span>
                      <b className="num">{c.n}</b>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <Empty>{u.doc?.notes.find((n) => n.includes('משימות')) ?? 'לא זוהו משימות 2026 של היחידה בקובץ המשימות המתכלל.'}</Empty>
          )}
          {u.doc && u.doc.cdoWork.length > 0 && (
            <div className="card" style={{ marginTop: 16, borderInlineStart: '5px solid var(--gold)' }}>
              <h3 className="h4">עבודה משותפת עם יחידת ה-CDO</h3>
              <ul className="small" style={{ paddingInlineStart: 18, margin: '8px 0 0' }}>
                {u.doc.cdoWork.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section {...anchor('unit-metrics')}>
          <SectionHead title="מדדי היחידה" sub="מדדים שהיחידה בחרה למדוד את עצמה, עם היעד שהגדירה" />
          {u.unitMetrics.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>מדד</th>
                    <th>יעד</th>
                    {umYears.map((y) => (
                      <th key={y} className="n">
                        {y}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {u.unitMetrics.map((m, i) => (
                    <tr key={i}>
                      <td>{m.name}</td>
                      <td>{m.target || <span className="muted">—</span>}</td>
                      {umYears.map((y) => (
                        <td key={y} className="n">
                          {m.values[y] ? (m.values[y].status === 'num' ? showValue(m.values[y]) : <span className="muted">{m.values[y].raw}</span>) : <span className="muted">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <SectionMissing u={u} k="unitMetrics" what="מדדי יחידה" />
          )}
        </section>
        <section {...anchor('events')}>
          <SectionHead title="אירועים צפויים ב-2027" sub="מה היחידה צופה שיקרה בשנה הבאה" />
          {u.events.length ? (
            <div className="grid g2">
              {u.events.map((e, i) => (
                <div key={i} className="card">
                  <h3 className="h4">{e.event}</h3>
                  {e.detail && <p className="small prewrap" style={{ marginTop: 6, marginBottom: 0 }}>{e.detail}</p>}
                </div>
              ))}
            </div>
          ) : (
            <SectionMissing u={u} k="events" what="אירועים צפויים" />
          )}
        </section>
            </>
          }
          level3={
            <>
        <section {...anchor('about')}>
          <SectionHead title="ייעוד ותחומי פעילות" sub="כפי שהיחידה תיארה את עצמה בכרטיסייה" />
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 16 }}>
            <div className="card pad-l">
              {u.banner && <p style={{ fontWeight: 600, color: 'var(--ink)' }}>{u.banner}</p>}
              {u.mission ? (
                <div style={{ fontSize: '0.98rem' }}>
                  <LongText text={u.mission} />
                </div>
              ) : (
                <SectionMissing u={u} k="general" what="תיאור ייעוד" />
              )}
              {u.employeeText && (
                <p className="small muted" style={{ marginTop: 14 }}>
                  מספר עובדים כפי שנכתב בכרטיסייה: <b className="num">{u.employeeText}</b>
                </p>
              )}
            </div>
            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              <div className="card">
                <h3 className="h4">שירותים עיקריים</h3>
                {u.mainServices.length ? (
                  <ul className="small" style={{ paddingInlineStart: 18, margin: '8px 0 0' }}>
                    {u.mainServices.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="small muted">לא פורטו בכרטיסייה.</p>
                )}
              </div>
              {u.doc && (u.doc.scope || u.doc.notes.length > 0) && (
                <div className="card">
                  <h3 className="h4">היקף ותקציב לפי מסמך הידע</h3>
                  {u.doc.scope && <p className="small prewrap" style={{ marginTop: 8 }}>{u.doc.scope}</p>}
                  {u.doc.notes.map((n) => (
                    <p key={n} className="tiny muted">
                      {n}
                    </p>
                  ))}
                </div>
              )}
              <div className="card">
                <h3 className="h4">אוכלוסיות וערכים</h3>
                <div className="chips" style={{ marginTop: 8 }}>
                  {u.populations.map((p) => (
                    <PopulationChip key={p} id={p} />
                  ))}
                </div>
                <div className="chips" style={{ marginTop: 8 }}>
                  {u.values.map((v) => (
                    <ValueChip key={v} id={v} />
                  ))}
                </div>
                <p className="tiny muted" style={{ marginTop: 8, marginBottom: 0 }}>
                  נושאים, אוכלוסיות וערכים הם מיפוי עריכתי של האטלס, ולא חלק מהכרטיסייה.
                </p>
              </div>
            </div>
          </div>
        </section>
        <section {...anchor('intl')}>
          <SectionHead title="מדדים בין-לאומיים" sub="מיקום היחידה או התחום שלה במדדים בין-לאומיים, לפי הכרטיסייה" />
          {u.intl.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>מדד</th>
                    <th>ציון</th>
                    <th>סולם</th>
                    <th>מיקום</th>
                    <th>פרטים</th>
                  </tr>
                </thead>
                <tbody>
                  {u.intl.map((m, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 600 }}>{m.name}</td>
                      <td className="n">{m.score || '—'}</td>
                      <td>{m.scale || '—'}</td>
                      <td>{m.position || '—'}</td>
                      <td className="small">{m.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : u.intlNA ? (
            <Empty>היחידה ציינה שאין מדדים בין-לאומיים רלוונטיים לתחומה.</Empty>
          ) : (
            <SectionMissing u={u} k="intl" what="מדדים בין-לאומיים" />
          )}
        </section>
        <section {...anchor('budget')}>
          <SectionHead title="תקציב" />
          <div className="grid g2">
            <div className="card">
              <h3 className="h4">לפי הצעת התקציב 2026</h3>
              {u.budget ? (
                <dl className="kv">
                  <dt>תכנית</dt>
                  <dd>
                    {u.budget.name} <span className="num muted">({u.budget.code})</span>
                  </dd>
                  <dt>תקציב ברוטו</dt>
                  <dd className="num">{u.budget.gross != null ? fmt(u.budget.gross) + ' מ׳ ₪' : '—'}</dd>
                  <dt>משרות</dt>
                  <dd className="num">{u.budget.positions != null ? fmt(u.budget.positions) : '—'}</dd>
                </dl>
              ) : (
                <p className="small muted">ליחידה אין תכנית תקציב נפרדת. היא מתוקצבת במסגרת "מטה המשרד" או תכנית רחבה אחרת.</p>
              )}
              {u.budget?.shared && <p className="tiny muted">התכנית משותפת לבתי הדין השרעיים והדרוזיים. הסכום הוא של שניהם יחד.</p>}
              <SourceNote source="מסמך הידע המרכז [ציבורי]" period="הצעת 2026" />
            </div>
            <div className="card">
              <h3 className="h4">בכרטיסייה</h3>
              <p className="small muted">פרק התקציב לא מולא באף אחת מהכרטיסיות בסבב הנוכחי, ולכן אין כאן נתוני תקציב מהיחידה עצמה.</p>
            </div>
          </div>
        </section>
        <section {...anchor('analysis')}>
          <SectionHead title="ניתוח, פערים ואתגרים" sub="בלשון היחידה, כפי שנכתב בכרטיסייה" />
          {u.analysis ? (
            <div className="card pad-l">
              <Rich html={u.analysis} />
            </div>
          ) : (
            <SectionMissing u={u} k="analysis" what="ניתוח" />
          )}
        </section>
{!showStaff && (
        <section {...anchor('hr')}>
          <SectionHead title="כוח אדם" sub="תקן, מצבה ותנועת עובדים, ופילוח לפי סוג משרה" />
          {Object.keys(u.hr).length || bdKeys.length ? (
            <div className="grid g2">
              <div className="card">
                <h3 className="h4">תמונת מצב</h3>
                {u.staff.standard != null && u.staff.actual != null && (
                  <div style={{ margin: '12px 0 16px' }}>
                    <div className="small" style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>
                        <b className="num">{fmt(u.staff.actual, 0)}</b> בפועל מתוך <b className="num">{fmt(u.staff.standard)}</b> תקנים
                      </span>
                      <span className="num">{fmtPct((u.staff.actual / u.staff.standard) * 100)}</span>
                    </div>
                    <Meter value={u.staff.actual} max={Math.max(u.staff.standard, u.staff.actual)} color={g.color} label="שיעור איוש" />
                  </div>
                )}
                <table>
                  <thead>
                    <tr>
                      <th>נתון</th>
                      {hrYears.map((y) => (
                        <th key={y} className="n">
                          {y}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(u.hr).map(([k, ys]) => (
                      <tr key={k}>
                        <td>{HR_LABEL[k] ?? k}</td>
                        {hrYears.map((y) => (
                          <td key={y} className="n">
                            {ys[y] ? (ys[y].status === 'num' ? showValue(ys[y]) : <span className="muted">{ys[y].raw}</span>) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card">
                <h3 className="h4">פילוח לפי סוג משרה</h3>
                {bdKeys.length ? (
                  <table style={{ marginTop: 10 }}>
                    <thead>
                      <tr>
                        <th>סוג</th>
                        <th className="n">בפועל</th>
                        <th className="n">תקן</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bdKeys.map((k) => (
                        <tr key={k}>
                          <td>{BREAKDOWN_LABEL[k]}</td>
                          <td className="n">{showValue(u.breakdown.actual?.[k]) || '—'}</td>
                          <td className="n">{showValue(u.breakdown.standard?.[k]) || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="small muted">הפילוח לא מולא בכרטיסייה.</p>
                )}
              </div>
            </div>
          ) : (
            <SectionMissing u={u} k="hr" what="נתוני כוח אדם" />
          )}
          <SourceNote source="כרטיסיית היחידה, פרק כוח אדם" period="2026" />
        </section>
)}
<TextFixes u={u} />
        <section {...anchor('sources')}>
          <SectionHead title="מקורות ושלמות" />
          <div className="grid g2">
            <div className="card">
              <h3 className="h4">מקור הנתונים</h3>
              {u.source ? (
                <dl className="kv">
                  <dt>קובץ הכרטיסייה</dt>
                  <dd>{u.source.file}</dd>
                  <dt>סוג</dt>
                  <dd>{FORMAT_LABEL[u.source.format]}</dd>
                  <dt>עודכן</dt>
                  <dd className="num">{u.source.modified}</dd>
                  <dt>טביעת אצבע</dt>
                  <dd className="num tiny">{u.source.sha1}</dd>
                  {u.source.alternates.length > 0 && (
                    <>
                      <dt>גרסאות נוספות</dt>
                      <dd className="small">{u.source.alternates.join(', ')} (לא בשימוש, נבחרה הגרסה המעודכנת)</dd>
                    </>
                  )}
                </dl>
              ) : (
                <p className="small muted">אין כרטיסייה.</p>
              )}
              {u.doc && <p className="small">פרטי היחידה במסמך הידע המרכז: "{u.doc.name}".</p>}
            </div>
            <div className="card">
              <h3 className="h4">אילו פרקים מולאו בכרטיסייה</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 14px', marginTop: 10 }}>
                {(Object.keys(SECTION_LABEL) as SectionKey[]).map((k) => (
                  <div key={k} className="small" style={{ display: 'flex', gap: 6, alignItems: 'center', color: u.sections[k] ? 'var(--ink)' : 'var(--muted)' }}>
                    <span aria-hidden style={{ color: u.sections[k] ? 'var(--ok)' : 'var(--muted)' }}>
                      {u.sections[k] ? '●' : '○'}
                    </span>
                    {SECTION_LABEL[k]}
                    <span className="sr-only">{u.sections[k] ? 'מולא' : 'לא מולא'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
            </>
          }
        />
        <NextSteps path="/units" />
      </div>
    </>
  );
}

function UnitIdentity({ unit }: { unit: Unit }) {
  const idx = useAtlas();
  const m = idx.managerByUnit.get(unit.id);
  return (
    <div className="unit-identity">
      {unit.story?.rights.map((r) => (
        <Link key={r} to={`/rights?r=${r}`} className="chip-right">
          <RightBadge id={r} size={22} /> {idx.right.get(r)?.name}
        </Link>
      ))}
      {m && !m.hidden && m.name && (
        <Link to={'/person/' + m.n} className="unit-manager">
          {m.portrait && <VaultImg path={m.portrait} alt={`דיוקן מצויר של ${m.name}`} />}
          <div>
            <b>{m.name}</b>
            <span className="tiny muted">{m.role}{m.since ? ` · ${isSelection(m) ? 'מועד הבחירה:' : 'מאז'} ${m.since}` : ''}</span>
            {m.former && <span className="tag warn">פרש לאחרונה</span>}
          </div>
        </Link>
      )}
      {m?.hidden && <span className="tag warn">זהות המנהל טעונה אימות</span>}
    </div>
  );
}

/** המספר המעניין של היחידה, לפי כלל שקוף */
function Highlight({ u }: { u: Unit }) {
  const idx = useAtlas();
  const { id: persp } = usePerspective();
  const h = u.highlight;
  if (!h || (persp === 'citizen' && h.rule === 'staff')) return null;
  const s = h.service ? idx.service.get(h.service) : undefined;
  let value = '';
  let label = '';
  let exact = '';
  if (h.rule === 'volume') {
    value = big(h.value);
    exact = fmt(h.value, 0);
    label = `${s?.name} ב-${h.year}`;
  } else if (h.rule === 'change') {
    value = (h.value > 0 ? '+' : '−') + pct0(Math.abs(h.value));
    exact = fmtSigned(h.value);
    label = `${s?.name}: שינוי בין 2024 ל-2025`;
  } else if (h.rule === 'digital') {
    value = '100%';
    exact = '100%';
    label = `${s?.name}: כל הפניות בערוץ דיגיטלי`;
  } else {
    value = big(h.value);
    exact = fmt(h.value, 0);
    label = 'עובדים בפועל';
  }
  return (
    <div className="unit-highlight">
      <div className="uh-kick">
        מספר אחד מעניין
        <Info label="איך נבחר המספר">{h.ruleText}. המספר המדויק: {exact}.</Info>
      </div>
      <div className="uh-value" title={`המספר המדויק: ${exact}`}>
        {value}
      </div>
      <div className="uh-label">{label}</div>
      {h.rule === 'volume' && h.digital === 100 && <div className="uh-extra">100% בדיגיטל</div>}
    </div>
  );
}

/** תיקוני כתיב שנעשו בתצוגה, עם הטקסט כפי שנמסר */
function TextFixes({ u }: { u: Unit }) {
  if (!u.textFixes.length) return null;
  return (
    <section className="section anchor" id="fixes">
      <SectionHead title="תיקוני כתיב בתצוגה" sub="הטקסט בכרטיסייה לא שונה. כך הוא נמסר, וכך הוא מוצג באטלס." />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>שדה</th>
              <th>כפי שנמסר</th>
              <th>כפי שמוצג</th>
            </tr>
          </thead>
          <tbody>
            {u.textFixes.slice(0, 40).map((f, i) => (
              <tr key={i}>
                <td className="tiny muted">{f.field}</td>
                <td className="small">{f.from.length > 140 ? f.from.slice(0, 140) + '…' : f.from}</td>
                <td className="small">{f.to.length > 140 ? f.to.slice(0, 140) + '…' : f.to}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

import { LensHead } from '../components/Depth';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HowToRead, Legend, SectionHead, Seg, SourceNote, TASK_STATUS, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt, fmtSigned } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { norm } from '../lib/search';
import { Slope, SLOPE_CLIP } from '../viz/Charts';

export default function Time() {
  useDocTitle('זמן');
  const idx = useAtlas();
  const { atlas } = idx;
  const [groupF, setGroupF] = useQueryState('group', '');
  const [sel, setSel] = useQueryState('sel', '');
  const [taskView, setTaskView] = useState<'units' | 'groups'>('units');
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const changes = useMemo(
    () =>
      idx.services
        .filter((s) => s.kind === 'activity' && s.change != null && s.metrics.opened?.['2024']?.v && s.metrics.opened?.['2025']?.v)
        .filter((s) => !groupF || idx.unit.get(s.unit)!.group === groupF)
        .map((s) => {
          const u = idx.unit.get(s.unit)!;
          const a = s.metrics.opened!['2024'].v!;
          const b = s.metrics.opened!['2025'].v!;
          return { s, u, a, b, ch: s.change! };
        }),
    [idx, groupF],
  );

  const rows = changes.map(({ s, u, a, b, ch }) => ({
    id: s.id,
    label: s.name,
    a,
    b,
    color: idx.group.get(u.group)!.color,
    tip: (
      <>
        <b>{s.name}</b>
        <span className="t-meta">
          {u.short} · {fmt(a, 0)} ← {fmt(b, 0)} ({fmtSigned(ch)})
        </span>
      </>
    ),
  }));
  const up = [...changes].sort((x, y) => y.ch - x.ch).slice(0, 6);
  const down = [...changes].sort((x, y) => x.ch - y.ch).slice(0, 6);

  const taskUnits = atlas.units.filter((u) => u.doc && u.doc.tasks.length).sort((a, b) => b.doc!.tasks.length - a.doc!.tasks.length);
  const statuses = Object.keys(TASK_STATUS);
  const allTasks = atlas.units.flatMap((u) => u.doc?.tasks ?? []);
  const taskRows =
    taskView === 'units'
      ? taskUnits.map((u) => ({ id: u.id, label: u.short, href: '/unit/' + u.id + '#tasks', counts: statuses.map((s) => u.doc!.tasks.filter((t) => t.status === s).length) }))
      : atlas.groups.map((g) => {
          const ts = atlas.units.filter((u) => u.group === g.id).flatMap((u) => u.doc?.tasks ?? []);
          return { id: g.id, label: g.name, href: '/units?group=' + g.id, counts: statuses.map((s) => ts.filter((t) => t.status === s).length) };
        });
  const maxTasks = Math.max(...taskRows.map((r) => r.counts.reduce((a, b) => a + b, 0)), 1);

  const events = atlas.units.flatMap((u) => u.events.map((e) => ({ u, ...e })));
  const nq = norm(q.trim());
  const shownEvents = nq ? events.filter((e) => norm(e.event + ' ' + e.detail + ' ' + e.u.name).includes(nq)) : events;

  return (
    <div className="wrap page">
      <LensHead path="/time" lede="שלוש שכבות זמן: השינוי בהיקפי השירות בין 2024 ל-2025, תכנית העבודה של 2026, והאירועים שהיחידות צופות ל-2027." />

      <section>
        <SectionHead title="השינוי בהיקף, 2024←2025" sub="כל קו הוא שירות. נקודת המוצא היא 100, כך שאפשר להשוות שירותים בגדלים שונים.">
          <div className="chips" style={{ alignItems: 'center' }}>
            <select value={groupF} onChange={(e) => setGroupF(e.target.value)} aria-label="סינון לפי קבוצה">
              <option value="">כל הקבוצות</option>
              {atlas.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <VizActions target={() => ref.current} name="justice-atlas-change-2024-2025" title="שינוי בהיקף השירותים, 2024←2025 (2024=100)" source="כרטיסיות היחידות" csv={() => [['שירות', 'יחידה', '2024', '2025', 'שינוי %'], ...changes.map((c) => [c.s.name, c.u.short, c.a, c.b, Math.round(c.ch * 10) / 10])]} />
          </div>
        </SectionHead>
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.5fr) minmax(260px, 1fr)', gap: 16 }}>
          <div className="viz-frame" ref={ref}>
            <HowToRead>
              <ul>
                <li>מימין: 2024, שבה כל השירותים מתחילים ב-100. משמאל: 2025. קו שעולה פירושו גידול במספר התיקים או הפניות שנפתחו.</li>
                <li>שינויים חריגים (מעל {SLOPE_CLIP}) נחתכים בקצה הציר. הערך המדויק מופיע בריחוף ובטבלה.</li>
                <li>שינוי חד יכול לנבוע גם משינוי בהגדרה או באופן הספירה, ולא רק משינוי בביקוש.</li>
              </ul>
            </HowToRead>
            {rows.length ? <Slope rows={rows} onPick={(id) => setSel(id === sel ? '' : id)} selected={sel || null} ariaLabel="שינוי בהיקף השירותים בין 2024 ל-2025" /> : <div className="empty">אין שירותים עם נתוני שתי השנים בקבוצה הזו.</div>}
            <Legend items={atlas.groups.map((g) => ({ label: g.name, color: g.color, shape: 'line' }))} />
            <SourceNote source="כרטיסיות היחידות, שורת 'נפתחו'" period="2024–2025" note={`${rows.length} שירותים עם נתון בשתי השנים.`} />
          </div>
          <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
            {[
              { title: 'הגידול החד ביותר', list: up },
              { title: 'הירידה החדה ביותר', list: down },
            ].map((b) => (
              <div key={b.title} className="card">
                <h4>{b.title}</h4>
                <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
                  {b.list.map((c) => (
                    <button key={c.s.id} type="button" onClick={() => setSel(c.s.id)} style={{ border: 0, background: c.s.id === sel ? '#fff6d8' : 'transparent', textAlign: 'inherit', padding: '4px 6px', borderRadius: 6, cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span className="small">
                        {c.s.name}
                        <span className="sub muted tiny" style={{ display: 'block' }}>
                          {c.u.short}
                        </span>
                      </span>
                      <b className="num small" style={{ color: c.ch >= 0 ? 'var(--blue)' : 'var(--bad)' }}>
                        {fmtSigned(c.ch)}
                      </b>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHead title={`תכנית העבודה 2026: ${allTasks.length} משימות`} sub="סטטוס האישור של כל משימה, לפי מסמך הידע המרכז.">
          <Seg
            label="קיבוץ"
            value={taskView}
            onChange={setTaskView}
            options={[
              { id: 'units', label: 'לפי יחידה' },
              { id: 'groups', label: 'לפי קבוצה' },
            ]}
          />
        </SectionHead>
        <div className="card">
          <div style={{ display: 'grid', gap: 7 }}>
            {taskRows.map((r) => {
              const total = r.counts.reduce((a, b) => a + b, 0);
              return (
                <Link key={r.id} to={r.href} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 220px) 1fr 36px', gap: 12, alignItems: 'center', color: 'var(--ink)' }}>
                  <span className="small" style={{ fontWeight: 600 }}>
                    {r.label}
                  </span>
                  <span style={{ display: 'flex', height: 14, borderRadius: 4, overflow: 'hidden', width: (total / maxTasks) * 100 + '%', minWidth: 6 }} title={statuses.map((s, i) => `${s}: ${r.counts[i]}`).join(' · ')}>
                    {r.counts.map((n, i) => (n ? <span key={i} style={{ flex: n, background: TASK_STATUS[statuses[i]].color }} /> : null))}
                  </span>
                  <b className="num small">{total}</b>
                </Link>
              );
            })}
          </div>
          <Legend items={statuses.map((s) => ({ label: `${s} (${allTasks.filter((t) => t.status === s).length})`, color: TASK_STATUS[s].color }))} />
          <SourceNote source="מסמך הידע המרכז, קובץ המשימות המתכלל" period="2026" note="יחידות שלא זוהו להן משימות לא מוצגות." />
        </div>
      </section>

      <section className="section">
        <SectionHead title={`אירועים צפויים ב-2027 (${events.length})`} sub="מה היחידות צופות: מכרזים, חקיקה, מערכות חדשות ושינויים ארגוניים.">
          <input type="search" placeholder="סינון אירועים…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="סינון אירועים" />
        </SectionHead>
        <div className="grid auto">
          {shownEvents.map((e, i) => (
            <div key={i} className="card" style={{ borderInlineStart: `4px solid ${idx.group.get(e.u.group)!.color}` }}>
              <Link to={'/unit/' + e.u.id + '#events'} className="tiny" style={{ fontWeight: 700 }}>
                {e.u.short}
              </Link>
              <h4 style={{ margin: '4px 0' }}>{e.event}</h4>
              {e.detail && <p className="small muted clamp" style={{ margin: 0 }}>{e.detail}</p>}
            </div>
          ))}
        </div>
        {shownEvents.length === 0 && <div className="empty">אין אירועים שתואמים לסינון.</div>}
        <SourceNote source="כרטיסיות היחידות, פרק אירועים צפויים" period="2027" />
      </section>

      <section className="section">
        <SectionHead title="ציר הזמן של המשרד והדאטה" sub="אבני דרך מתוך מסמך הידע המרכז" />
        <ol style={{ listStyle: 'none', padding: 0, margin: 0, borderInlineStart: '3px solid var(--line-2)', display: 'grid', gap: 14 }}>
          {atlas.ministry.timeline.map((t, i) => (
            <li key={i} style={{ position: 'relative', paddingInlineStart: 22 }}>
              <span style={{ position: 'absolute', insetInlineStart: -8, top: 6, width: 13, height: 13, borderRadius: 7, background: 'var(--gold)', boxShadow: '0 0 0 3px var(--paper)' }} />
              <b className="num" style={{ color: 'var(--blue)' }}>{t.when}</b>
              <div>{t.event}</div>
            </li>
          ))}
        </ol>
        <SourceNote source="מסמך הידע המרכז" />
      </section>
    </div>
  );
}

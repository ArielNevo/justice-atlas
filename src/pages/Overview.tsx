import { ink } from '../lib/ink';
import { Term } from '../components/Depth';
import { big, millions } from '../lib/hebrew';
import { LensHead } from '../components/Depth';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HowToRead, Legend, SectionHead, Seg, SourceNote, Stat, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt, fmtPct } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import { BarList } from '../viz/Charts';
import Hierarchy from '../viz/Hierarchy';

const toNum = (s: string) => {
  const n = parseFloat(String(s).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

export default function Overview() {
  useDocTitle('מבט־על');
  const idx = useAtlas();
  const { atlas } = idx;
  const [budgetBy, setBudgetBy] = useState<'gross' | 'positions'>('gross');
  const treeRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const groups = useMemo(
    () =>
      atlas.groups.map((g) => {
        const units = atlas.units.filter((u) => u.group === g.id);
        const paired = units.filter((u) => u.staff.actual != null && u.staff.standard != null);
        return {
          g,
          units,
          staff: units.reduce((s, u) => s + (u.staff.actual ?? 0), 0),
          reported: units.filter((u) => u.staff.actual != null).length,
          actualP: paired.reduce((s, u) => s + u.staff.actual!, 0),
          standardP: paired.reduce((s, u) => s + u.staff.standard!, 0),
          services: units.reduce((s, u) => s + u.services.length, 0),
          tasks: units.reduce((s, u) => s + (u.doc?.tasks.length ?? 0), 0),
        };
      }),
    [atlas],
  );

  const leaves = atlas.units.map((u) => ({
    id: u.id,
    label: u.short,
    group: u.group,
    value: u.staff.actual ?? 4,
    color: idx.group.get(u.group)!.color,
    tip: (
      <>
        <b>{u.name}</b>
        <span className="t-meta">{u.staff.actual != null ? `${fmt(u.staff.actual, 0)} עובדים בפועל` : 'מספר העובדים לא דווח'}</span>
      </>
    ),
  }));

  const programs = atlas.ministry.budget.programs
    .filter((p) => !p.name.includes('סה"כ'))
    .map((p) => ({ ...p, g: toNum(p.gross), pos: toNum(p.positions), unit: atlas.units.find((u) => u.budget?.code === p.code) }))
    .sort((a, b) => ((budgetBy === 'gross' ? b.g : b.pos) ?? -1) - ((budgetBy === 'gross' ? a.g : a.pos) ?? -1));

  const sum = atlas.ministry.budget.summary;

  return (
    <div className="wrap page">
      <LensHead path="/overview" lede="קבוצות היחידות, כוח האדם שלהן, התקציב והיעדים האסטרטגיים. מכאן אפשר לצלול לכל יחידה." />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        {groups.map(({ g, units, staff, reported, services, tasks }) => (
          <Link key={g.id} to={'/units?group=' + g.id} className="card" style={{ borderTop: `5px solid ${g.color}` }}>
            <h3 style={{ color: ink(g.color) }}>{g.name}</h3>
            <p className="small muted" style={{ margin: '6px 0 12px', minHeight: 66 }}>
              {g.description}
            </p>
            <dl className="kv" style={{ margin: 0 }}>
              <dt>יחידות</dt>
              <dd className="num">{units.length}</dd>
              <dt>עובדים בפועל</dt>
              <dd>
                <span className="num">{fmt(staff, 0)}</span> <span className="tiny muted">({reported} דיווחו)</span>
              </dd>
              <dt>שירותים</dt>
              <dd className="num">{services}</dd>
              <dt>משימות 2026</dt>
              <dd className="num">{tasks}</dd>
            </dl>
          </Link>
        ))}
      </div>

      <section className="section">
        <SectionHead title="המבנה: מהמשרד אל היחידות" sub="כל ענף הוא קבוצה, כל נקודה היא יחידה. גודל הנקודה לפי מספר העובדים בפועל.">
          <VizActions target={() => treeRef.current} name="justice-atlas-structure" title="מבנה משרד המשפטים" source="כרטיסיות היחידות 2026" />
        </SectionHead>
        <div className="viz-frame" ref={treeRef}>
          <Hierarchy mode="tree" leaves={leaves} groups={atlas.groups.map((g) => ({ id: g.id, label: g.short, color: g.color }))} rootLabel="משרד המשפטים" height={760} onSelect={(id) => navigate('/unit/' + id)} ariaLabel="עץ רדיאלי של יחידות המשרד לפי קבוצה" />
          <Legend items={atlas.groups.map((g) => ({ label: g.name, color: g.color, shape: 'dot' }))} />
          <SourceNote source="כרטיסיות היחידות (מצבת עובדים); שיוך לקבוצות לפי מסמך הידע המרכז" period="2026" note="יחידה שלא דיווחה על עובדים מוצגת בנקודה קטנה." />
        </div>
      </section>

      <section className="section">
        <SectionHead title="כוח אדם: תקן מול בפועל" sub="רק יחידות שדיווחו גם תקן וגם מצבה בפועל, כדי שההשוואה תהיה הוגנת." />
        <div className="grid g2">
          <div className="card">
            <BarList
              rows={groups.map(({ g, actualP, standardP }) => ({
                id: g.id,
                label: g.name,
                value: standardP ? ((standardP - actualP) / standardP) * 100 : null,
                display: standardP ? `${fmtPct(((standardP - actualP) / standardP) * 100)} לא מאויש` : undefined,
                color: g.color,
                sub: standardP ? `${fmt(actualP, 0)} בפועל מתוך ${fmt(standardP)} תקנים` : 'לא דווחו תקן ומצבה יחד',
                href: '/units?group=' + g.id + '&metric=vacancyRate&view=table',
              }))}
              max={40}
            />
            <SourceNote source="כרטיסיות היחידות, פרק כוח אדם" period="2026" />
          </div>
          <div className="card" style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
            <Stat value={fmt(atlas.totals.staffActual, 0)} label="עובדים בפועל לפי הכרטיסיות" meta={`${atlas.totals.staffActualUnits} יחידות דיווחו · 2026`} />
            <Stat value={fmtPct(((atlas.totals.staffStandard - atlas.totals.staffActualPaired) / atlas.totals.staffStandard) * 100)} label="מהתקנים לא מאוישים" meta={`${fmt(atlas.totals.staffStandard)} תקנים מול ${fmt(atlas.totals.staffActualPaired, 0)} בפועל, ב-${atlas.totals.staffStandardUnits} יחידות`} />
            <div>
              <div className="stat-label">השיעור הגבוה ביותר של תקנים לא מאוישים</div>
              <ol className="vac-top">
                {atlas.units
                  .filter((u) => u.staff.vacancyRate != null)
                  .sort((a, b) => b.staff.vacancyRate! - a.staff.vacancyRate!)
                  .slice(0, 3)
                  .map((u) => (
                    <li key={u.id}>
                      <Link to={'/unit/' + u.id}>{u.short}</Link>: <b>{fmtPct(u.staff.vacancyRate!)}</b>{' '}
                      <span className="small muted">
                        ({fmt(u.staff.actual, 0)} בפועל מתוך {fmt(u.staff.standard)} תקנים)
                      </span>
                    </li>
                  ))}
              </ol>
              <p className="small muted" style={{ margin: 0 }}>
                ביחידה קטנה כל משרה פנויה משנה את השיעור מאוד. <Link to="/units?metric=vacancyRate&view=table">לכל היחידות בטבלה</Link>
              </p>
            </div>
            <div className="empty small">
              <b>שימו לב:</b> {atlas.ministry.gaps.find((g) => g.topic === 'מספר העובדים')?.detail ?? 'מספרי העובדים במקורות השונים נמדדים בהגדרות שונות.'}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHead
          title="התקציב המוצע ל-2026"
          sub={
            <>
              <b className="budget-head" title={`${sum.find((x) => x.item === 'תקציב ברוטו')?.value ?? ''} מיליון ₪`}>
                {big(millions(sum.find((x) => x.item === 'תקציב ברוטו')?.value))} ₪ · <Term t="סעיף 08">סעיף 08</Term> כולל בתי המשפט
              </b>
              <br />
              הצעת התקציב לפי תכנית (מיליוני ₪). זהו תקציב ברוטו של כל הסעיף, ואינו מופיע בכרטיסיות היחידות, ולכן אין כאן סכום של יחידות המשרד בלבד.
            </>
          }
        >
          <Seg
            label="מדד תקציב"
            value={budgetBy}
            onChange={setBudgetBy}
            options={[
              { id: 'gross', label: 'תקציב ברוטו' },
              { id: 'positions', label: 'משרות' },
            ]}
          />
        </SectionHead>
        <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(240px, 1fr)', gap: 16 }}>
          <div className="card">
            <HowToRead>
              <ul>
                <li>"מטה המשרד" כולל את יחידות המטה ויחידות נוספות שאין להן תכנית נפרדת.</li>
                <li>מערכת בתי המשפט ורשות האכיפה והגבייה מתוקצבות בסעיף 08. אלה יחידות עצמאיות באחריות שר המשפטים, והן אינן כפופות למנהל הכללי של המשרד.</li>
                <li>"רזרבה" אינה יחידה. היא מוצגת כדי שהסכום יהיה שלם.</li>
              </ul>
            </HowToRead>
            <BarList
              rows={programs.map((p) => ({
                id: p.code,
                label: (
                  <>
                    {p.name} <span className="tiny muted num">{p.code}</span>
                  </>
                ),
                value: budgetBy === 'gross' ? p.g : p.pos,
                display: budgetBy === 'gross' ? (p.g != null ? `${fmt(p.g)} מ׳ ₪` : undefined) : p.pos != null ? `${fmt(p.pos)} משרות` : undefined,
                color: p.code === '0854' || p.code === '0855' ? '#9fb0bf' : p.unit ? idx.group.get(p.unit.group)?.color : '#64788A',
                href: p.unit ? '/unit/' + p.unit.id : undefined,
                sub: p.code === '0854' || p.code === '0855' ? 'יחידה עצמאית באחריות השר' : undefined,
              }))}
            />
            <SourceNote source="מסמך הידע המרכז, לפי הצעת התקציב [ציבורי]" period="הצעת 2026" />
          </div>
          <div className="card">
            <h3>סעיף 08 בסיכום</h3>
            <table style={{ marginTop: 10 }}>
              <tbody>
                {sum.map((s) => (
                  <tr key={s.item}>
                    <td>{s.item}</td>
                    <td className="n">{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              סכומים במיליוני ₪, משרות במספר משרות. כולל את מערכת בתי המשפט ואת רשות האכיפה והגבייה.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHead title="היעדים האסטרטגיים" sub="שמונה יעדים, ולכל אחד כיווני הפעולה שלו, לפי מסמך הידע המרכז." />
        <div className="grid auto">
          {atlas.ministry.goals.map((g, i) => (
            <div key={g.goal} className="card">
              <div className="kicker">יעד {i + 1}</div>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.2rem', margin: '6px 0 10px' }}>{g.goal}</h3>
              <ul className="small" style={{ margin: 0, paddingInlineStart: 18 }}>
                {g.directions.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <SourceNote source="מסמך הידע המרכז של יחידת ה-CDO" period="2026" />
      </section>
    </div>
  );
}

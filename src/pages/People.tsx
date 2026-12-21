import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { isSelection } from '../lib/hebrew';
import { norm } from '../lib/search';
import type { Manager } from '../lib/types';
import { EmblemMark, RightBadge, UnitEmblem } from '../components/Emblem';
import Art from '../components/Art';
import { VaultImg } from '../components/Vault';
import { Breadcrumbs, NextSteps, RouteProgress, ViewBy } from '../components/Depth';
import { Icon } from '../components/ui';


function PersonCard({ m, featured }: { m: Manager; featured?: boolean }) {
  const idx = useAtlas();
  const u = m.unit ? idx.unit.get(m.unit) : null;
  const glyph = m.orgId === 'cdo' ? 'spark' : 'landmark'; // מי שאין לו יחידה באטלס
  const right = u?.story?.rights[0] ?? 'enablers';
  const color = idx.right.get(right)?.color ?? '#64788A';
  const to = m.hidden ? (u ? `/unit/${u.id}` : '/people') : `/person/${m.n}`;
  return (
    <Link to={to} className={'person reveal' + (featured ? ' featured' : '')} style={{ ['--rc' as string]: color }}>
      <div className="person-pic">
        {m.portrait ? (
          <VaultImg path={m.portrait} alt={m.name ? `דיוקן מצויר של ${m.name}` : ''} />
        ) : (
          <div className="person-ph">
            <Art name="scenes/courtyard-wide" alt="" />
            <span className="person-ph-emblem">
              {u ? <UnitEmblem unit={u} size={78} /> : <EmblemMark glyph={glyph} color={m.orgId === 'cdo' ? '#8C6BB1' : color} size={78} />}
            </span>
          </div>
        )}
        <span className="person-emblem">{u ? <UnitEmblem unit={u} size={40} /> : <EmblemMark glyph={glyph} color={m.orgId === 'cdo' ? '#8C6BB1' : color} accent={m.orgId === 'cdo' ? '#2E9C95' : undefined} size={40} />}</span>
      </div>
      <div className="person-body">
        <div className="person-unit">{m.level === 'district' || m.office ? m.unitName : u?.short ?? m.unitName}</div>
        {m.hidden ? (
          <>
            <h3 className="muted">המינוי טעון אימות</h3>
            <p className="small muted">הזיהוי בגיליון המנהלים הוא ראשוני, ולכן השם לא מוצג כאן.</p>
          </>
        ) : (
          <>
            <h3>{m.name}</h3>
            <p className="person-role">{m.role}</p>
          </>
        )}
        <div className="person-meta">
          {m.since && <span>{isSelection(m) ? 'מועד הבחירה:' : 'מאז'} {m.since}</span>}
          {m.former && <span className="tag warn">פרש לאחרונה</span>}
          {m.verify && !m.hidden && <span className="tag warn">טעון אימות</span>}
          {m.office && <span className="person-guard">{m.office.lead}</span>}
          {u?.story && !m.level && <span className="person-guard">{u.story.guard}</span>}
        </div>
      </div>
    </Link>
  );
}

export default function People() {
  const idx = useAtlas();
  useDocTitle('האנשים');
  const { managers, rights, peopleGroups } = idx.atlas.story;
  const [q, setQ] = useQueryState('q', '');
  const [r, setR] = useQueryState('right', '');
  const ariel = managers.find((m) => m.orgId === 'cdo');

  // הקבוצות לפי סוג היחידה באות מהמבנה הארגוני; החיפוש והסינון פועלים בתוכן
  const groups = useMemo(() => {
    const nq = norm(q);
    const byN = new Map(managers.map((m) => [m.n, m]));
    const fits = (m: Manager) => {
      if (m === ariel) return false; // מופיע בסוף העמוד, כמי שהכין את האתר
      const u = m.unit ? idx.unit.get(m.unit) : null;
      if (r && !u?.story?.rights.includes(r)) return false;
      return !nq || norm(`${m.name ?? ''} ${(m.aka ?? []).join(' ')} ${m.role ?? ''} ${m.unitName} ${u?.name ?? ''}`).includes(nq);
    };
    return peopleGroups
      .map((g) => ({ ...g, parts: g.parts.map((p) => ({ ...p, list: p.people.map((n) => byN.get(n)!).filter(fits) })).filter((p) => p.list.length) }))
      .map((g) => ({ ...g, count: g.parts.reduce((s, p) => s + p.list.length, 0) }))
      .filter((g) => g.count);
  }, [managers, peopleGroups, idx, q, r, ariel]);
  const shown = groups.reduce((s, g) => s + g.count, 0);
  const goTo = (id: string) => {
    const el = document.getElementById('people-' + id);
    el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  };

  const withPortrait = managers.filter((m) => m.portrait).length;

  return (
    <>
      <section className="art-hero short">
        <Art name="scenes/courtyard-wide" alt="" className="art-hero-img" eager />
        <div className="art-hero-shade" />
        <div className="wrap art-hero-inner">
          <div className="kicker light">האנשים</div>
          <h1>מי שומר על הזכויות</h1>
          <p className="lede">
            {managers.length} בעלות ובעלי תפקידים שמובילים את המשרד ואת היחידות. כל דיוקן צויר מחדש על רקע הקמפוס של משרד המשפטים בירושלים, כדי שהאטלס יספר גם על האנשים ולא רק על המספרים.
          </p>
        </div>
      </section>
      <div className="wrap page">
        <div className="page-toolbar">
          <Breadcrumbs items={[{ label: 'מבנה', to: '/#family-structure' }, { label: 'אנשים' }]} />
          <ViewBy current="people" />
        </div>
        <RouteProgress />
        <p className="ai-note-fixed" role="note">
          <Icon name="sparkle" /> הדיוקנאות הם איורים שנוצרו בבינה מלאכותית, על בסיס תמונות ממקורות פומביים או תמונות שנמסרו לעורכי האטלס.
        </p>
        <div className="filters" role="search">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי שם, תפקיד או יחידה" aria-label="חיפוש מנהלים" />
          <div className="chips">
            <button type="button" className="chip" aria-pressed={!r} onClick={() => setR('')}>כל הזכויות</button>
            {rights.map((x) => (
              <button key={x.id} type="button" className="chip" aria-pressed={r === x.id} onClick={() => setR(r === x.id ? '' : x.id)}>
                <RightBadge id={x.id} size={18} /> {x.short}
              </button>
            ))}
          </div>
        </div>
        <p className="small muted" role="status">
          מציגים {shown} מתוך {managers.length - (ariel ? 1 : 0)}. לא לכולם נמצאה תמונה עם זיהוי ודאי ({withPortrait} דיוקנאות), ולמי שאין, מוצג הסמל של היחידה.
        </p>
        {groups.length > 1 && (
          <nav className="people-jump chips" aria-label="מעבר לקבוצה">
            {groups.map((g) => (
              <button key={g.id} type="button" className="chip" onClick={() => goTo(g.id)}>
                {g.name} <span className="muted num">{g.count}</span>
              </button>
            ))}
          </nav>
        )}
        {groups.length === 0 && !(ariel && q && norm(`${ariel.name} ${ariel.role}`).includes(norm(q))) && (
          <div className="empty card pad-l">לא נמצאו אנשים שמתאימים לחיפוש. נסו מילה אחרת או הסירו את סינון הזכות.</div>
        )}
        {groups.map((g) => (
          <section key={g.id} className="people-group" aria-labelledby={'people-' + g.id}>
            <h2 id={'people-' + g.id} tabIndex={-1}>{g.name}</h2>
            <p className="muted">{g.lead}</p>
            {g.parts.map((p) => (
              <div key={p.name} className="people-part">
                {g.parts.length > 1 && <h3>{p.name}</h3>}
                <div className={'people-grid' + (p.list.length === 5 ? ' five' : '')}>
                  {p.list.map((m) => (
                    <PersonCard key={m.n} m={m} />
                  ))}
                </div>
                {p.note && !q && !r && <p className="small muted people-note">{p.note}</p>}
              </div>
            ))}
          </section>
        ))}
        {ariel && !r && (!q || norm(`${ariel.name} ${ariel.role}`).includes(norm(q))) && (
          <section className="people-group" aria-labelledby="people-maker">
            <h2 id="people-maker">מי הכין את האתר</h2>
            <div className="featured-row">
              <PersonCard m={ariel} featured />
              <div className="featured-text card pad-l">
                <p className="maker-line">את האתר הכין {ariel.name}, {ariel.role}.</p>
                <p>{ariel.note}</p>
                <div className="row gap-s flexwrap">
                  <Link to={'/person/' + ariel.n} className="btn primary">לדף האישי</Link>
                  <Link to="/data-ai" className="btn">נתונים ובינה מלאכותית במשרד</Link>
                </div>
              </div>
            </div>
          </section>
        )}
        <NextSteps path="/people" />
        <div className="card pad-l small muted" style={{ marginTop: 28 }}>
          <b>על המידע והדיוקנאות.</b> השמות, התפקידים ומועדי המינוי לקוחים מגיליון "מנהלי יחידות" שבתיקיית הפרויקט (תאריך חתך: 10 בדצמבר 2026), שנאסף ממקורות פומביים, ונבדקו שוב ב-12 בדצמבר 2026 מול האתר הממשלתי. המשנים ופרקליטי המחוז נאספו ב-13 בדצמבר 2026 מעמודי היחידות ומהודעות המינוי. מועד שמסומן הוא מועד הפרסום או הבחירה שאותר, ולא בהכרח מועד הכניסה לתפקיד. הדיוקנאות הם ציורים שנוצרו בבינה מלאכותית (ChatGPT) על בסיס תמונות מקור, והקרדיט לכל תמונה מופיע בדף האישי, בשלב "לחקור".
        </div>
      </div>
    </>
  );
}

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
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
              {u ? <UnitEmblem unit={u} size={78} /> : <EmblemMark glyph="spark" color="#8C6BB1" size={78} />}
            </span>
          </div>
        )}
        <span className="person-emblem">{u ? <UnitEmblem unit={u} size={40} /> : <EmblemMark glyph="spark" color="#8C6BB1" accent="#2E9C95" size={40} />}</span>
      </div>
      <div className="person-body">
        <div className="person-unit">{u?.short ?? m.unitName}</div>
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
          {m.since && <span>מאז {m.since}</span>}
          {m.verify && !m.hidden && <span className="tag warn">טעון אימות</span>}
          {u?.story && <span className="person-guard">{u.story.guard}</span>}
        </div>
      </div>
    </Link>
  );
}

export default function People() {
  const idx = useAtlas();
  useDocTitle('האנשים');
  const { managers, rights } = idx.atlas.story;
  const [q, setQ] = useQueryState('q', '');
  const [r, setR] = useQueryState('right', '');
  const ariel = managers.find((m) => m.orgId === 'cdo');

  const list = useMemo(() => {
    const nq = norm(q);
    return managers
      .filter((m) => m !== ariel)
      .filter((m) => {
        const u = m.unit ? idx.unit.get(m.unit) : null;
        if (r && !u?.story?.rights.includes(r)) return false;
        if (!nq) return true;
        return norm(`${m.name ?? ''} ${m.role ?? ''} ${m.unitName} ${u?.name ?? ''}`).includes(nq);
      })
      .sort((a, b) => Number(!!b.portrait) - Number(!!a.portrait) || (a.unitName > b.unitName ? 1 : -1));
  }, [managers, idx, q, r, ariel]);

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
            {managers.length} מנהלות ומנהלים שמובילים את היחידות. כל דיוקן צויר מחדש על רקע הקמפוס של משרד המשפטים בירושלים, כדי שהאטלס יספר גם על האנשים ולא רק על המספרים.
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
        {ariel && !q && !r && (
          <div className="featured-row">
            <PersonCard m={ariel} featured />
            <div className="featured-text card pad-l">
              <div className="kicker">נתונים ובינה מלאכותית</div>
              <h2>{ariel.name}</h2>
              <p>{ariel.role}. {ariel.note}</p>
              <div className="row gap-s flexwrap">
                <Link to="/data-ai" className="btn primary">לכיווני הפעולה</Link>
                <Link to={'/person/' + ariel.n} className="btn">לדף האישי</Link>
              </div>
            </div>
          </div>
        )}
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
        <p className="small muted">
          מציגים {list.length} מתוך {managers.length - (ariel ? 1 : 0)}. לא לכל המנהלים נמצאה תמונה עם זיהוי ודאי ({withPortrait} דיוקנאות), ולמי שאין, מוצג הסמל של היחידה.
        </p>
        {list.length === 0 ? (
          <div className="empty card pad-l">לא נמצאו מנהלים שמתאימים לחיפוש. נסו מילה אחרת או הסירו את סינון הזכות.</div>
        ) : (
          <div className="people-grid">
            {list.map((m) => (
              <PersonCard key={m.n} m={m} />
            ))}
          </div>
        )}
        <NextSteps path="/people" />
        <div className="card pad-l small muted" style={{ marginTop: 28 }}>
          <b>על המידע והדיוקנאות.</b> השמות, התפקידים ומועדי המינוי לקוחים מגיליון "מנהלי יחידות" שבתיקיית הפרויקט (תאריך חתך: 10 בדצמבר 2026), שנאסף ממקורות פומביים, ונבדקו שוב ב-12 בדצמבר 2026 מול האתר הממשלתי. מועד שמסומן הוא מועד הפרסום או הבחירה שאותר, ולא בהכרח מועד הכניסה לתפקיד. הדיוקנאות הם ציורים שנוצרו בבינה מלאכותית (ChatGPT) על בסיס תמונות מקור, והקרדיט לכל תמונה מופיע בדף האישי, בשלב "לחקור".
        </div>
      </div>
    </>
  );
}

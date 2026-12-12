import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { fmt } from '../lib/format';
import RightsWheel from '../viz/RightsWheel';
import OrgMap from '../viz/OrgMap';
import { RightBadge, UnitEmblem } from '../components/Emblem';
import { HowToRead, SectionHead } from '../components/ui';
import Art from '../components/Art';

export default function Rights() {
  const idx = useAtlas();
  const story = idx.atlas.story;
  useDocTitle('הזכויות שאנחנו שומרים');
  const [sel, setSel] = useQueryState('r', '');
  const loc = useLocation();
  useEffect(() => {
    const id = loc.hash.replace('#', '');
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120);
  }, [loc.hash]);
  const selUnit = sel.startsWith('u:') ? idx.unit.get(sel.slice(2)) : null;
  const selRight = !selUnit && sel ? idx.right.get(sel) : null;

  return (
    <>
      <section className="art-hero">
        <Art name="scenes/courtyard" alt="" className="art-hero-img" />
        <div className="art-hero-shade" />
        <div className="wrap art-hero-inner">
          <div className="kicker light">סיפור המשרד</div>
          <h1>{story.title}</h1>
          <p className="lede">{story.lead}</p>
          <div className="row gap-s flexwrap" style={{ marginTop: 22 }}>
            <a className="btn primary" href="#wheel" onClick={(e) => { e.preventDefault(); document.getElementById('wheel')?.scrollIntoView({ behavior: 'smooth' }); }}>לגלגל הזכויות</a>
            <a className="btn ghost-light" href="#map" onClick={(e) => { e.preventDefault(); document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' }); }}>למפת המשרד בזום</a>
          </div>
        </div>
      </section>

      <div className="wrap page">
        <div className="chapters">
          {story.chapters.map((ch, i) => (
            <article key={ch.title} className="chapter reveal">
              <div className="chapter-n">{String(i + 1).padStart(2, '0')}</div>
              <div className="kicker">{ch.kicker}</div>
              <h2>{ch.title}</h2>
              <p>{ch.text}</p>
            </article>
          ))}
        </div>

        <SectionHead id="wheel" title="גלגל הזכויות" sub={`${idx.atlas.story.rights.length} זכויות. לחצו על זכות כדי לפרוש את היחידות ששומרות עליה, ועל יחידה כדי לפתוח את הדף שלה.`}>
          <HowToRead>
            קו מלא מוביל לזכות העיקרית של היחידה, וקו מקווקו לזכות נוספת שהיא שומרת עליה. גודל הנקודה משקף את מספר העובדים בפועל לפי הכרטיסייה. השיוך לזכויות הוא סיווג עריכתי של Justice Atlas, על בסיס ייעוד היחידה.
          </HowToRead>
        </SectionHead>
        <div className="wheel-layout">
          <div className="card pad-s">
            <RightsWheel selected={sel || null} onSelect={(id) => setSel(id ?? '')} />
          </div>
          <aside className="card pad-l wheel-panel">
            {!selRight && !selUnit && (
              <>
                <div className="kicker">איך לקרוא</div>
                <h3>כל יחידה, זכות אחת לפחות</h3>
                <p className="muted">בחרו זכות או יחידה בגלגל. הנה כמה נקודות פתיחה:</p>
                <div className="col gap-s">
                  {['property', 'will', 'liberty', 'privacy'].map((r) => (
                    <button key={r} type="button" className="right-row" onClick={() => setSel(r)}>
                      <RightBadge id={r} size={34} />
                      <span>
                        <b>{idx.right.get(r)?.name}</b>
                        <span className="small muted"> · {idx.right.get(r)?.promise}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {selRight && (
              <>
                <div className="row gap-s" style={{ alignItems: 'center' }}>
                  <RightBadge id={selRight.id} size={48} />
                  <h3 style={{ margin: 0 }}>{selRight.name}</h3>
                </div>
                <p className="guard">{selRight.promise}</p>
                <p className="small muted">{selRight.how}</p>
                <div className="guardians">
                  {(idx.unitsByRight.get(selRight.id) ?? []).map((u) => (
                    <Link key={u.id} to={`/unit/${u.id}`} className="guardian">
                      <UnitEmblem unit={u} size={34} />
                      <span>
                        <b>{u.short}</b>
                        <span className="small muted">{u.story?.guard}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            )}
            {selUnit && (
              <>
                <div className="row gap-s" style={{ alignItems: 'center' }}>
                  <UnitEmblem unit={selUnit} size={56} />
                  <h3 style={{ margin: 0 }}>{selUnit.name}</h3>
                </div>
                <p className="guard">{selUnit.story?.guard}</p>
                <div className="row gap-s flexwrap">
                  {selUnit.story?.rights.map((r) => (
                    <button key={r} type="button" className="chip-right" onClick={() => setSel(r)}>
                      <RightBadge id={r} size={22} /> {idx.right.get(r)?.short}
                    </button>
                  ))}
                </div>
                <Link className="btn primary small" to={`/unit/${selUnit.id}`} style={{ marginTop: 14 }}>לפרופיל היחידה</Link>
              </>
            )}
          </aside>
        </div>

        <SectionHead title={`${story.rights.length} זכויות, ומי שומר עליהן`} sub="לכל זכות: ההבטחה לציבור, הדרך שבה המשרד מקיים אותה, והיחידות ששומרות עליה. ספירת העובדים כוללת רק יחידות שהזכות היא העיקרית שלהן ושמסרו מצבה בכרטיסייה." />
        <div className="rights-grid">
          {story.rights.map((r) => {
            const all = idx.unitsByRight.get(r.id) ?? [];
            const primary = all.filter((u) => u.story?.rights[0] === r.id);
            const staffUnits = primary.filter((u) => u.staff.actual != null);
            const staff = staffUnits.reduce((s, u) => s + (u.staff.actual ?? 0), 0);
            return (
              <article key={r.id} className="right-card reveal" id={'right-' + r.id} style={{ ['--rc' as string]: r.color }}>
                <div className="right-art">
                  <Art name={`rights/${r.id}`} alt="" />
                  <span className="right-art-badge"><RightBadge id={r.id} size={52} /></span>
                </div>
                <div className="right-body">
                  <h3>{r.name}</h3>
                  <p className="right-promise">{r.promise}</p>
                  <p className="small muted">{r.how}</p>
                  <div className="right-stats">
                    <span><b className="num">{all.length}</b> יחידות שומרות</span>
                    {staffUnits.length > 0 && <span><b className="num">{fmt(staff)}</b> עובדים ב-{staffUnits.length} יחידות עיקריות</span>}
                  </div>
                  <div className="emblem-row">
                    {all.map((u) => (
                      <Link key={u.id} to={`/unit/${u.id}`} title={`${u.short}: ${u.story?.guard ?? ''}`} aria-label={u.short}>
                        <UnitEmblem unit={u} size={36} />
                      </Link>
                    ))}
                  </div>
                  <button type="button" className="link-btn small" onClick={() => { setSel(r.id); document.getElementById('wheel')?.scrollIntoView({ behavior: 'smooth' }); }}>
                    הצגה בגלגל
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <SectionHead id="map" title="מפת המשרד: מהמבט הכולל אל השירות הבודד" sub="המבנה הארגוני כמפה שאפשר להתקרב אליה. בראש נמצא שר המשפטים. מתחתיו המנהל הכללי, שאחראי על כל יחידות המשרד, ולצידו שתי יחידות עצמאיות. היכנסו לאשכולות וליחידות, ומשם לתתי־היחידות ולשירותים שהן נותנות.">
          <HowToRead>
            גלגלו את העכבר או צבטו במסך המגע כדי להתקרב ולהתרחק, וגררו כדי לזוז. לחיצה על עיגול מתמקדת בו ומציגה בצד את הפרטים שלו. ככל שמתקרבים, נחשפים שמות של רמות עמוקות יותר. השירותים ברמה העמוקה ביותר לקוחים מהכרטיסיות.
          </HowToRead>
        </SectionHead>
        <OrgMap height={680} />
      </div>
    </>
  );
}

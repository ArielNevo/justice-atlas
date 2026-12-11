import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Icon, SectionHead, Stat } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import MiniViz from '../viz/MiniViz';
import RightsWheel from '../viz/RightsWheel';
import Art, { AI_ART_NOTE } from '../components/Art';
import { InsightCard, Term } from '../components/Depth';
import { usePerspective, P_ICON } from '../lib/perspective';
import { openOnboarding } from '../lib/onboarding';
import type { PerspectiveId } from '../lib/types';

export default function Home() {
  useDocTitle('');
  const idx = useAtlas();
  const { atlas } = idx;
  const t = atlas.totals;
  const navigate = useNavigate();
  const loc = useLocation();
  const { id: pid, set } = usePerspective();
  // פירורי לחם מובילים ל-/#family-x: גוללים למשפחה
  useEffect(() => {
    const id = loc.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }, [loc.hash]);

  // תובנה אחת, לפי נקודת המבט, מתחלפת בכל יום ובלחיצה
  const pool = useMemo(() => {
    const fit = atlas.insights.filter((i) => !pid || i.audience.includes(pid));
    return fit.length ? fit : atlas.insights;
  }, [atlas, pid]);
  const [n, setN] = useState(() => Math.floor(Date.now() / 86_400_000));
  const insight = pool[n % pool.length];

  const start = (p: PerspectiveId) => {
    set(p);
    navigate(atlas.editorial.perspectives.find((x) => x.id === p)!.route[0].to);
  };

  return (
    <>
      <section className="hero home-hero">
        <div className="home-hero-art" aria-hidden>
          <Art name="scenes/hero-tower" alt="" eager />
        </div>
        <div className="wrap hero-grid">
          <div className="fade-in">
            <div className="kicker">Justice Atlas</div>
            <h1 style={{ marginTop: 12 }}>משרד המשפטים בנתונים</h1>
            <p className="lede">מה משרד המשפטים עושה, ממי הוא בנוי, ואיפה הוא פוגש אתכם. כל מספר כאן מגיע מכרטיסיות היחידות, עם מקור.</p>
            <div className="hero-cta">
              <button type="button" className="btn primary" style={{ padding: '12px 22px', fontSize: '1.02rem' }} onClick={() => openOnboarding('welcome')}>
                <Icon name="compass" /> איך משתמשים באטלס
              </button>
              <a href="#perspectives" className="btn ghost-light" style={{ padding: '12px 22px', fontSize: '1.02rem' }} onClick={(e) => (e.preventDefault(), document.getElementById('perspectives')?.scrollIntoView({ behavior: 'smooth' }))}>
                בחרו מאיפה להתחיל
              </a>
            </div>
            <p className="small desktop-only" style={{ color: 'rgba(255,255,255,0.6)', marginTop: 26 }}>
              טיפ: לחצו <kbd style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 4, padding: '0 6px' }}>/</kbd> כדי לחפש יחידה, אדם, שירות או נושא.
            </p>
          </div>
          <div className="hero-wheel">
            <p className="hw-title">
              {atlas.story.rights.length} זכויות שהמשרד שומר עליהן · <Link to="/rights">לסיפור המלא</Link>
            </p>
            <RightsWheel selected={null} onSelect={(id) => id && navigate('/rights?r=' + id)} />
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="wrap grid stats-grid">
          <Stat value={fmt(t.units, 0)} label="יחידות במשרד" meta={`${t.unitsWithCard} מתוך ${t.units} מילאו כרטיסייה · מיפוי 2026`} />
          <Stat value={fmt(t.staffActual, 0)} label={<Term t="מצבה">עובדים בפועל</Term>} meta={`ב-${t.staffActualUnits} מתוך ${t.units} יחידות שדיווחו · 1.7.2026`} />
          <Stat value={fmt(t.services, 0)} label="שירותים מתועדים" meta={`${t.servicesWithData} מתוך ${t.services} עם נתוני היקף · 2024–2025`} />
        </div>
      </section>

      <div className="wrap">
        <section className="section anchor" id="perspectives">
          <SectionHead title="מאיפה להתחיל?" sub="בחרו נקודת מבט. היא קובעת מה מודגש ובאיזה מסלול כדאי לעבור. כל התוכן זמין תמיד, ואפשר להחליף בכל רגע מהכותרת." />
          <div className="persp-grid">
            {atlas.editorial.perspectives.map((p) => (
              <button key={p.id} type="button" className={'card persp-card' + (pid === p.id ? ' on' : '')} onClick={() => start(p.id)} aria-pressed={pid === p.id}>
                <span className="pc-icon" aria-hidden>
                  <Icon name={P_ICON[p.id]} />
                </span>
                <span className="pc-who">{p.name}</span>
                <b className="pc-q">{p.question}</b>
                <span className="pc-route small muted">
                  {p.route.length} תחנות: {p.route.map((r) => r.label).join(' ← ')}
                </span>
                <span className="pc-go">
                  {pid === p.id ? 'להמשיך במסלול' : 'להתחיל כאן'} <Icon name="arrow" />
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHead title="שלוש דרכים להסתכל על המשרד" sub="כל דרך עונה על שאלה אחרת. כולן נשענות על אותם נתונים, ומקושרות זו לזו." />
          <div className="family-grid">
            {atlas.editorial.families.map((f) => (
              <article key={f.id} id={'family-' + f.id} className="card family-card anchor">
                <div className="kicker">{f.tagline}</div>
                <h3>{f.name}</h3>
                <p className="fc-q">{f.q}</p>
                {f.gate && (
                  <Link to={f.gate.to} className="fc-gate">
                    <b>{f.gate.q}</b>
                    <span>{f.gate.name} · השער למשפחה</span>
                  </Link>
                )}
                <ul className="fc-lenses">
                  {f.lenses.map((l) => (
                    <li key={l.to}>
                      <Link to={l.to}>
                        {l.mini && (
                          <span className="fc-mini" aria-hidden>
                            <MiniViz kind={l.mini} />
                          </span>
                        )}
                        <span className="fc-text">
                          <b>{l.q}</b>
                          <span className="small muted">{l.name}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="family-more">
            <Link to="/space" className="btn small">
              איך הכול מתחבר? מפה אחת של כל השכבות <Icon name="arrow" />
            </Link>
          </p>
        </section>

        {insight && (
          <section className="section">
            <SectionHead title="משהו שלא ידעתם" sub="תובנה אחת מתוך הכרטיסיות. ההסתייגות נמצאת מאחורי ה-ⓘ.">
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {pool.length > 1 && (
                  <button type="button" className="btn small" onClick={() => setN((x) => x + 1)}>
                    תובנה אחרת
                  </button>
                )}
                <Link to="/insights" className="btn small">
                  כל {atlas.insights.length} התובנות
                </Link>
              </div>
            </SectionHead>
            <div className="insight-one" aria-live="polite">
              <InsightCard i={insight} />
            </div>
          </section>
        )}

        <section className="section sources-line">
          <p>
            <Icon name="source" /> כל מספר מגיע מכרטיסיות היחידות, עם מקור. ערך חסר מסומן "לא דווח", ולא אפס. <Link to="/data">מאיפה הנתונים</Link>
          </p>
          <p className="ai-note">{AI_ART_NOTE}</p>
        </section>
      </div>
    </>
  );
}

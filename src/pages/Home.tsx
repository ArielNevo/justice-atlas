import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SectionHead, Stat } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import Network from '../viz/Network';
import { unitTopicNetwork } from '../viz/networks';
import MiniViz from '../viz/MiniViz';
import Art, { AI_ART_NOTE } from '../components/Art';

const LENS_CARDS = [
  { to: '/overview', title: 'מבט־על', q: 'ממה מורכב המשרד?', text: 'קבוצות היחידות, כוח האדם, התקציב והיעדים בתמונה אחת.', mini: 'treemap' },
  { to: '/units', title: 'יחידות', q: 'מי עושה מה, ובאיזה היקף?', text: 'מפת עץ, עיגולים, היררכיה, רשת וטבלה, עם בחירת מדד.', mini: 'pack' },
  { to: '/topics', title: 'נושאים', q: 'באילו תחומים פועל המשרד?', text: 'מרחב של 24 נושאים, וכמה יחידות נוגעות בכל אחד.', mini: 'network' },
  { to: '/journeys', title: 'מסעות חיים', q: 'איפה המשרד פוגש אותי?', text: 'רכישת דירה, פשיטת רגל, אובדן, הליך פלילי ועוד.', mini: 'path' },
  { to: '/populations', title: 'אוכלוסיות', q: 'למי המשרד נותן מענה?', text: 'ילדים, נפגעי עבירה, אנשים עם מוגבלות, יזמים ועוד.', mini: 'dots' },
  { to: '/activity', title: 'פעילות', q: 'כמה תיקים נפתחים ונסגרים?', text: 'היקפי שירות, קצב סגירה, עמידה ביעד ושיעור דיגיטלי.', mini: 'scatter' },
  { to: '/time', title: 'זמן', q: 'מה השתנה ומה מתוכנן?', text: 'שינוי 2024←2025, משימות 2026 ואירועים צפויים ב-2027.', mini: 'slope' },
  { to: '/value', title: 'ערך ציבורי', q: 'איזה ערך נוצר לציבור?', text: 'מהעשייה אל הערכים: זכויות, ודאות, אמון ושירות.', mini: 'sankey' },
  { to: '/space', title: 'מרחב הצדק', q: 'איך הכול מתחבר?', text: 'גרף ידע של יחידות, נושאים, מסעות, אוכלוסיות וערכים.', mini: 'graph' },
];

const DOORS = [
  { to: '/rights', art: 'scenes/courtyard', kicker: 'הסיפור', title: 'הזכויות שאנחנו שומרים', text: '12 זכויות, 46 יחידות, ומפה של המשרד שאפשר להתקרב אליה עד רמת השירות.' },
  { to: '/people', art: 'scenes/bridge-garden', kicker: 'האנשים', title: 'מי מוביל את היחידות', text: 'דיוקנאות מצוירים של מנהלות ומנהלי היחידות, ומה כל אחד מהם שומר.' },
  { to: '/data-ai', art: 'scenes/blue-hour', kicker: 'כיווני פעולה', title: 'נתונים ובינה מלאכותית', text: 'מדידה, דאטה, אנליטיקה ובינה מלאכותית: לאן המשרד הולך, ומה כבר קורה ביחידות.' },
];

export default function Home() {
  useDocTitle('');
  const idx = useAtlas();
  const { atlas } = idx;
  const net = useMemo(() => unitTopicNetwork(idx, 1), [idx]);
  const t = atlas.totals;
  const gross = atlas.ministry.budget.summary.find((s) => s.item === 'תקציב ברוטו')?.value;

  return (
    <>
      <section className="hero">
        <div className="home-hero-art" aria-hidden>
          <Art name="scenes/hero-tower" alt="" eager />
        </div>
        <div className="wrap hero-grid">
          <div className="fade-in">
            <div className="kicker">Justice Atlas</div>
            <h1 style={{ marginTop: 12 }}>משרד המשפטים בנתונים</h1>
            <p className="lede">גלו את העשייה המשפטית בישראל דרך נתונים, אנשים, נושאים ומסעות חיים</p>
            <div className="hero-cta">
              <Link to="/rights" className="btn primary" style={{ padding: '12px 22px', fontSize: '1.02rem' }}>
                התחילו בסיפור הזכויות
              </Link>
              <Link to="/units" className="btn ghost-light" style={{ padding: '12px 22px', fontSize: '1.02rem' }}>
                לכל היחידות
              </Link>
            </div>
            <p className="small" style={{ color: 'rgba(255,255,255,0.6)', marginTop: 26 }}>
              טיפ: לחצו <kbd style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 4, padding: '0 6px' }}>/</kbd> כדי לחפש כל יחידה, שירות או נושא.
            </p>
          </div>
          <div className="hero-viz">
            <Network nodes={net.nodes} links={net.links} height={520} dark labels="big" bigThreshold={12} strength={-70} ariaLabel="רשת היחידות והנושאים של משרד המשפטים" />
            <div className="hero-caption">עיגול מלא הוא יחידה, וגודלו לפי מספר העובדים בפועל. טבעת היא נושא. העבירו את העכבר כדי לראות קשרים, ולחצו כדי לפתוח.</div>
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="wrap grid g3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <Stat value={fmt(t.units, 0)} label="יחידות במפה" meta={`${t.unitsWithCard} מהן מילאו כרטיסייה · מיפוי 2026`} />
          <Stat value={fmt(t.staffActual, 0)} label="עובדים בפועל" meta={`ב-${t.staffActualUnits} יחידות שדיווחו · כרטיסיות 2026`} />
          <Stat value={fmt(t.services, 0)} label="שירותים מתועדים" meta={`${t.servicesWithData} עם נתוני היקף · 2024–2025`} />
          <Stat value={gross ? <>{gross}<span style={{ fontSize: '0.5em' }}> מ׳ ₪</span></> : '—'} label="תקציב ברוטו מוצע" meta="סעיף 08 כולו, כולל בתי המשפט · הצעת 2026" />
          <Stat value={fmt(t.tasks2026, 0)} label="משימות בתכנית 2026" meta="מסמך הידע המרכז" />
          <Stat value={fmt(t.journeys, 0)} label="מסעות חיים" meta={`${t.topics} נושאים · מיפוי עריכתי`} />
        </div>
      </section>

      <div className="wrap">
        <div className="doors">
          {DOORS.map((d) => (
            <Link key={d.to} to={d.to} className="door reveal">
              <Art name={d.art} alt="" />
              <div className="door-body">
                <div className="kicker light">{d.kicker}</div>
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </div>
            </Link>
          ))}
        </div>
        <p className="ai-note">{AI_ART_NOTE}</p>
        <section className="section">
          <SectionHead title="תשע עדשות על אותו משרד" sub="כל עדשה עונה על שאלה אחרת. כולן מבוססות על אותם נתונים ומקושרות זו לזו." />
          <div className="grid auto">
            {LENS_CARDS.map((c) => (
              <Link key={c.to} to={c.to} className="card lens-card">
                <div className="mini">
                  <MiniViz kind={c.mini} />
                </div>
                <div className="q">{c.q}</div>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHead title="גלו משהו שלא ידעתם" sub="תובנות שחושבו אוטומטית מתוך הכרטיסיות. לכל תובנה יש הסתייגות, וקישור לנתון עצמו." />
          <div className="grid auto">
            {atlas.insights.map((i) => (
              <Link key={i.id} to={i.link} className="card insight">
                <div className="kick">{i.kicker}</div>
                <h3>{i.title}</h3>
                <p>{i.text}</p>
                <div className="caveat">{i.caveat}</div>
              </Link>
            ))}
          </div>
        </section>

        <section className="section">
          <SectionHead title="מסעות חיים" sub="המשרד פוגש אנשים ברגעים משמעותיים. בחרו מסע כדי לראות אילו יחידות מלוות אותו, צעד אחר צעד.">
            <Link to="/journeys" className="btn small">
              כל המסעות
            </Link>
          </SectionHead>
          <div className="grid auto-s">
            {atlas.journeys.map((j) => {
              const units = new Set(j.steps.flatMap((s) => s.units));
              return (
                <Link key={j.id} to={'/journey/' + j.id} className="card" style={{ padding: 16 }}>
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.15rem' }}>{j.name}</h3>
                  <p className="small muted" style={{ margin: '6px 0 10px' }}>
                    {j.steps.length} צעדים · {units.size} יחידות
                  </p>
                  <div style={{ display: 'flex', gap: 3 }} aria-hidden>
                    {j.steps.map((s, i) => (
                      <span key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: idx.group.get(idx.unit.get(s.units[0])?.group ?? '')?.color ?? '#ccc' }} />
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="section">
          <div className="card pad-l" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, alignItems: 'center' }}>
            <div>
              <div className="kicker">נתונים ומקורות</div>
              <h2 style={{ marginTop: 8 }}>כל מספר מגיע עם המקור שלו</h2>
            </div>
            <div className="small">
              <p>
                האטלס בנוי מ-{atlas.meta.cardsCount} כרטיסיות "הערכת מצב יחידה" שהיחידות מילאו, וממסמך הידע המרכז של יחידת ה-CDO. מה שמופיע בכרטיסייה מוצג כפי שנמסר. ערך שלא מולא מסומן כ"לא דווח", ולא כאפס.
              </p>
              <p style={{ margin: 0 }}>
                הנושאים, האוכלוסיות, הערכים והמסעות הם שכבה עריכתית שנבנתה לאטלס, והיא מסומנת ככזו. <Link to="/data">פרטים על השיטה, השלמות והפערים</Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

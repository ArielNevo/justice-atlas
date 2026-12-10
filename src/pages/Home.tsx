import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Icon, SectionHead, Stat } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import Network from '../viz/Network';
import { unitTopicNetwork } from '../viz/networks';
import MiniViz from '../viz/MiniViz';
import Art, { AI_ART_NOTE } from '../components/Art';
import { Info, InsightCard, Term } from '../components/Depth';
import { big, millions } from '../lib/hebrew';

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
  const tasksUnits = atlas.units.filter((u) => (u.doc?.tasks.length ?? 0) > 0).length;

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
            <p className="lede">מה משרד המשפטים עושה, ממי הוא בנוי, ואיפה הוא פוגש אתכם</p>
            <div className="hero-cta">
              <Link to="/rights" className="btn primary" style={{ padding: '12px 22px', fontSize: '1.02rem' }}>
                התחילו בסיפור הזכויות
              </Link>
              <Link to="/units" className="btn ghost-light" style={{ padding: '12px 22px', fontSize: '1.02rem' }}>
                לכל היחידות
              </Link>
            </div>
            <p className="small desktop-only" style={{ color: 'rgba(255,255,255,0.6)', marginTop: 26 }}>
              טיפ: לחצו <kbd style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 4, padding: '0 6px' }}>/</kbd> כדי לחפש כל יחידה, שירות או נושא.
            </p>
          </div>
          <div className="hero-viz">
            <Network nodes={net.nodes} links={net.links} height={520} dark labels="big" bigThreshold={12} strength={-70} ariaLabel="רשת היחידות והנושאים של משרד המשפטים" />
            <div className="hero-legend" aria-label="מקרא">
              <span><svg width="14" height="14" aria-hidden><circle cx="7" cy="7" r="6" fill="#7fb3e6" /></svg> יחידה (גודל לפי עובדים)</span>
              <span><svg width="14" height="14" aria-hidden><circle cx="7" cy="7" r="5" fill="none" stroke="#f0b35a" strokeWidth="2" /></svg> נושא</span>
              <span className="desktop-only">מעבר עכבר: קשרים · לחיצה: פתיחה</span>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-band">
        <div className="wrap grid g3 stats-grid">
          <Stat value={fmt(t.units, 0)} label="יחידות במשרד" meta={`${t.unitsWithCard} מתוך ${t.units} מילאו כרטיסייה · מיפוי 2026`} />
          <Stat value={fmt(t.staffActual, 0)} label={<Term t="מצבה">עובדים בפועל</Term>} meta={`ב-${t.staffActualUnits} מתוך ${t.units} יחידות שדיווחו · 1.7.2026`} />
          <Stat value={fmt(t.services, 0)} label="שירותים מתועדים" meta={`${t.servicesWithData} מתוך ${t.services} עם נתוני היקף · 2024–2025`} />
          <Stat value={<span title={gross ? `${gross} מיליון ₪` : undefined}>{big(millions(gross))} ₪</span>} label={<Term t="סעיף 08">תקציב סעיף 08 (כולל בתי המשפט)</Term>} meta="ברוטו, הצעת התקציב ל-2026" />
          <Stat value={fmt(t.tasks2026, 0)} label="משימות בתוכנית העבודה ל-2026" meta={<>ב-{tasksUnits} יחידות <Info>המקור: מסמך הידע המרכז של יחידת ה-CDO, פרק משימות 2026 לכל יחידה.</Info></>} />
          <Stat value={fmt(t.journeys, 0)} label="מסעות חיים" meta={<>מיפוי עריכתי <Info>מסע חיים הוא רצף צעדים שבו אדם פוגש יחידות של המשרד. המיפוי נבנה לאטלס, והוא אינו ייעוץ משפטי.</Info></>} />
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
          <SectionHead title="גלו משהו שלא ידעתם" sub="תובנות שחושבו אוטומטית מתוך הכרטיסיות. ההסתייגות נמצאת מאחורי ה-ⓘ." />
          <div className="insights-grid">
            {atlas.insights.map((i) => (
              <InsightCard key={i.id} i={i} />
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

        <section className="section sources-line">
          <p>
            <Icon name="source" /> כל מספר מגיע מכרטיסיות היחידות, עם מקור. ערך חסר מסומן "לא דווח", ולא אפס. <Link to="/data">איך נבנה האטלס</Link>
          </p>
        </section>
      </div>
    </>
  );
}

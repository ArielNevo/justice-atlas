import { LensHead } from '../components/Depth';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SectionHead, SourceNote } from '../components/ui';
import { useAtlas } from '../lib/data';
import { downloadCSV } from '../lib/exporting';
import { fmtPct } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import { FORMAT_LABEL, METRIC_KEYS, METRIC_LABEL, SECTION_LABEL } from '../lib/labels';
import type { SectionKey } from '../lib/types';
import { Heatmap } from '../viz/Charts';

const DEFINITIONS = [
  ['קצב סגירה (Clearance rate)', 'מספר התיקים שנסגרו בשנה חלקי מספר התיקים שנפתחו באותה שנה, באחוזים. מעל 100% פירושו שהמלאי קטן. מחושב באטלס מתוך שני הנתונים שבכרטיסייה.'],
  ['שינוי 2024←2025', 'השינוי באחוזים במספר התיקים או הפניות שנפתחו. מחושב רק כששתי השנים דווחו כמספר.'],
  ['שיעור תקנים לא מאוישים', '(תקן − מצבה בפועל) ÷ תקן, לפי נתוני 2026 בכרטיסייה. ערך שלילי פירושו יותר עובדים מתקנים.'],
  ['עובדים בפועל', 'מצבת העובדים שהיחידה דיווחה. חלק מהיחידות כוללות סטודנטים, מתמחים ובנות שירות. לכן זה אינו מספר המשרות בתקציב.'],
  ['עמידה ב-SLA', 'כפי שהיחידה הגדירה ומדדה אותה. ההגדרות שונות בין יחידות.'],
  ['פניות בערוץ דיגיטלי', 'אחוז הפניות או הבקשות שהוגשו בערוץ מקוון, לפי דיווח היחידה.'],
  ['שלמות הכרטיסייה', 'חלק מתוך עשרה פרקים בכרטיסייה שמולאו בתוכן כלשהו. זה מדד של מילוי, לא של איכות.'],
  ['"לא דווח"', 'היחידה לא מילאה את הנתון. זה אינו אפס. ערך טקסטואלי (למשל "לא רלוונטי" או "פירוט מטה") מוצג כפי שנכתב.'],
];

const PRINCIPLES = [
  'אין נתונים מומצאים. כל מספר מגיע מכרטיסייה או ממסמך הידע, וליד כל תרשים מופיעים המקור והתקופה.',
  'ערך חסר מסומן "לא דווח", ולא אפס. ערך טקסטואלי מוצג כפי שנכתב.',
  'לא מחברים מדדים שאינם ברי השוואה. כל יחידה סופרת "תיק" בדרכה, ולכן אין סכום ארצי של תיקים.',
  'האטלס מתאר, ואינו קובע סיבתיות. עלייה או ירידה יכולות לנבוע גם משינוי בהגדרה או בספירה.',
  'נושאים, אוכלוסיות, ערכים ומסעות חיים הם שכבה עריכתית שנבנתה לאטלס. היא מסומנת ככזו בכל מקום שמופיעה.',
];

const FIELDS: [string, string, string][] = [
  ['עובדים בפועל', 'מספר העובדים ביחידה בפועל (מצבה)', 'כרטיסייה, פרק כוח אדם'],
  ['תקנים', 'מספר המשרות שאושרו ליחידה', 'כרטיסייה, פרק כוח אדם'],
  ['תקציב ברוטו', 'התקציב המוצע לתכנית שהיחידה משויכת אליה, במיליוני ₪', 'הצעת התקציב, סעיף 08'],
  ['שלמות %', 'כמה מפרקי הכרטיסייה מולאו', 'חישוב של האטלס'],
  ['מדד: נפתחו / נסגרו / מלאי', 'תיקים או בקשות בשנה, וכמה נשארו פתוחים בסופה', 'כרטיסייה, פרק פעילות'],
  ['מדד: עמידה ביעד', 'שיעור הטיפולים שהסתיימו בזמן שנקבע', 'כרטיסייה, פרק פעילות'],
  ['מדד: שיעור דיגיטלי', 'שיעור הפניות שהוגשו או טופלו בערוץ דיגיטלי', 'כרטיסייה, פרק פעילות'],
  ['ערך כפי שדווח', 'הטקסט המקורי מהכרטיסייה, לפני המרה למספר', 'כרטיסייה'],
];

export default function Data() {
  useDocTitle('נתונים ומקורות');
  const idx = useAtlas();
  const { atlas } = idx;
  const loc = useLocation();
  useEffect(() => {
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60);
  }, [loc.hash]);
  const sections = Object.keys(SECTION_LABEL) as SectionKey[];
  const withCard = atlas.units.filter((u) => u.hasCard);
  const avg = withCard.reduce((s, u) => s + u.completeness, 0) / withCard.length;

  const unitsCsv = () => [
    ['id', 'יחידה', 'שם קצר', 'קבוצה', 'עובדים בפועל', 'תקנים', 'תקציב ברוטו (מיליוני ₪)', 'תכנית תקציב', 'שירותים', 'משימות 2026', 'יש כרטיסייה', 'שלמות %'],
    ...atlas.units.map((u) => [u.id, u.name, u.short, idx.group.get(u.group)!.name, u.staff.actual ?? '', u.staff.standard ?? '', u.budget?.gross ?? '', u.budget?.code ?? '', u.services.length, u.doc?.tasks.length ?? '', u.hasCard ? 'כן' : 'לא', u.hasCard ? u.completeness : '']),
  ];
  const servicesCsv = () => {
    const rows: (string | number)[][] = [['יחידה', 'שירות', 'שם בכרטיסייה', 'סוג', 'מדד', 'שנה', 'ערך', 'ערך כפי שדווח']];
    for (const u of atlas.units)
      for (const sv of u.services)
        for (const k of METRIC_KEYS)
          for (const [y, v] of Object.entries(sv.metrics[k] ?? {})) rows.push([u.short, sv.name, sv.nameOrig ?? sv.name, sv.kind === 'activity' ? 'פעילות' : 'מדד', METRIC_LABEL[k], y, v.v ?? '', v.raw]);
    return rows;
  };
  const csv = () => [['יחידה', 'קבוצה', 'קובץ כרטיסייה', 'סוג', 'עודכן', 'שלמות %', ...sections.map((k) => SECTION_LABEL[k])], ...atlas.units.map((u) => [u.name, idx.group.get(u.group)!.name, u.source?.file ?? 'אין', u.source ? FORMAT_LABEL[u.source.format] : '', u.source?.modified ?? '', u.hasCard ? u.completeness : '', ...sections.map((k) => (u.sections[k] ? 'כן' : 'לא'))])];

  return (
    <div className="wrap page">
      <LensHead path="/data" lede="האטלס הוא שכבת תצוגה מעל מקורות קיימים. כאן מפורטים המקורות, השיטה, ההגדרות, השלמות והפערים." />

      <div className="grid g3">
        <div className="card">
          <div className="kicker">מקור 1</div>
          <h2 className="h3" style={{ margin: '6px 0' }}>כרטיסיות "הערכת מצב יחידה"</h2>
          <p className="small">
            {atlas.meta.cardsCount} קבצים שהיחידות מילאו. מהם נבנו {atlas.meta.unitsWithCard} פרופילים של יחידות. כל מה שכתוב בכרטיסייה זמין בפרופיל היחידה: ייעוד, שירותים ונתוניהם, מדדים, כוח אדם, אירועים צפויים וניתוח.
          </p>
        </div>
        <div className="card">
          <div className="kicker">מקור 2</div>
          <h2 className="h3" style={{ margin: '6px 0' }}>מסמך הידע המרכז</h2>
          <p className="small">
            "{atlas.meta.docFile}" של יחידת ה-CDO: שיוך היחידות לקבוצות, הצעת התקציב 2026, היעדים האסטרטגיים, משימות 2026 וסטטוס האישור שלהן, וציר הזמן.
          </p>
        </div>
        <div className="card">
          <div className="kicker">שכבה עריכתית</div>
          <h2 className="h3" style={{ margin: '6px 0' }}>טקסונומיית Justice Atlas</h2>
          <p className="small">שיוך כל יחידה לנושאים, אוכלוסיות וערכים, {atlas.journeys.length} מסעות חיים וקשרי עבודה בין יחידות. נבנתה מתוך תיאורי הכרטיסיות, ואינה נתון רשמי של המשרד.</p>
        </div>
      </div>

      <section className="section">
        <SectionHead title="עקרונות" />
        <div className="card">
          <ol style={{ margin: 0, paddingInlineStart: 22, display: 'grid', gap: 6 }}>
            {PRINCIPLES.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <SectionHead title="הגדרות המדדים" />
        <div className="table-wrap">
          <table>
            <tbody>
              {DEFINITIONS.map(([k, v]) => (
                <tr key={k}>
                  <th style={{ position: 'static', width: 230, whiteSpace: 'normal' }}>{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section">
        <SectionHead title="שלמות הכרטיסיות" sub={`בממוצע מולאו ${fmtPct(avg, 0)} מהפרקים. ריבוע מלא פירושו שהפרק מולא.`}>
          <button type="button" className="btn small" onClick={() => downloadCSV(csv(), 'justice-atlas-sources')}>
            הורדת טבלת המקורות (CSV)
          </button>
        </SectionHead>
        <Heatmap
          rows={atlas.units.map((u) => ({ id: u.id, label: u.short + (u.hasCard ? '' : ' (אין כרטיסייה)'), color: idx.group.get(u.group)!.color }))}
          cols={sections.map((k) => ({ id: k, label: SECTION_LABEL[k] }))}
          value={(r, c) => (idx.unit.get(r)!.sections[c as SectionKey] ? 1 : 0)}
          rowHref={(id) => '/unit/' + id + '#sources'}
          color="#319C9B"
          corner="יחידה / פרק"
        />
        <p className="small muted" style={{ marginTop: 10 }}>
          פרק התקציב לא מולא באף כרטיסייה. לכן נתוני התקציב באטלס מגיעים ממסמך הידע (הצעת התקציב 2026).
        </p>
      </section>

      <section className="section">
        <SectionHead title="קבצי המקור" sub="איזה קובץ שימש לכל יחידה" />
        <div className="table-wrap" style={{ maxHeight: 520 }}>
          <table>
            <thead>
              <tr>
                <th>יחידה</th>
                <th>קובץ</th>
                <th>סוג</th>
                <th className="n">עודכן</th>
                <th className="n">שלמות</th>
              </tr>
            </thead>
            <tbody>
              {atlas.units.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link to={'/unit/' + u.id}>{u.short}</Link>
                  </td>
                  <td className="small">
                    {u.source?.file ?? <span className="muted">אין כרטיסייה{u.outsideRound ? ' (מחוץ לסבב)' : ''}</span>}
                    {u.source && u.source.alternates.length > 0 && <span className="sub">גם: {u.source.alternates.join(', ')}</span>}
                  </td>
                  <td className="small">{u.source ? FORMAT_LABEL[u.source.format] : ''}</td>
                  <td className="n">{u.source?.modified ?? ''}</td>
                  <td className="n">{u.hasCard ? fmtPct(u.completeness, 0) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {atlas.meta.duplicates.length > 0 && (
          <p className="small" style={{ marginTop: 10 }}>
            <b>כפילויות שטופלו:</b> {atlas.meta.duplicates.map((d) => `${idx.unit.get(d.unit)?.short}: נבחר "${d.used}"`).join(' · ')}.
          </p>
        )}
      </section>

      <section className="section">
        <SectionHead title="פערים ידועים" sub="מתוך מסמך הידע המרכז, ומה האטלס עושה איתם" />
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>נושא</th>
                <th>הפער</th>
                <th>הטיפול</th>
              </tr>
            </thead>
            <tbody>
              {atlas.ministry.gaps.map((g) => (
                <tr key={g.topic}>
                  <td style={{ fontWeight: 600 }}>{g.topic}</td>
                  <td className="small">{g.detail}</td>
                  <td className="small">{g.handling}</td>
                </tr>
              ))}
              <tr>
                <td style={{ fontWeight: 600 }}>מיקום גאוגרפי</td>
                <td className="small">הכרטיסיות אינן כוללות פילוח של פעילות לפי מחוז או יישוב.</td>
                <td className="small">לכן אין באטלס מפה גאוגרפית. היא תתווסף כשיהיו נתונים גאוגרפיים.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section anchor" id="download">
        <SectionHead title="הורדת הנתונים" sub="שלושה קבצי CSV בקידוד UTF-8, כפי שהם מוצגים באטלס. ערך ריק פירושו &quot;לא דווח&quot;, ולא אפס." />
        <div className="download-grid">
          <button type="button" className="card download-card" onClick={() => downloadCSV(unitsCsv(), 'justice-atlas-units')}>
            <b>יחידות</b>
            <span className="small muted">{atlas.units.length} שורות: קבוצה, עובדים, תקנים, תקציב, שירותים ושלמות הכרטיסייה</span>
          </button>
          <button type="button" className="card download-card" onClick={() => downloadCSV(servicesCsv(), 'justice-atlas-services')}>
            <b>שירותים ומדדים</b>
            <span className="small muted">שורה לכל שירות, מדד ושנה ({atlas.units.reduce((n, u) => n + u.services.length, 0)} שירותים)</span>
          </button>
          <button type="button" className="card download-card" onClick={() => downloadCSV(csv(), 'justice-atlas-sources')}>
            <b>מקורות</b>
            <span className="small muted">קובץ הכרטיסייה של כל יחידה, תאריך העדכון והפרקים שמולאו</span>
          </button>
        </div>
        <h3 className="dict-title">מילון שדות</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>שדה</th>
                <th>משמעות</th>
                <th>מקור</th>
              </tr>
            </thead>
            <tbody>
              {FIELDS.map((f) => (
                <tr key={f[0]}>
                  <td>
                    <code>{f[0]}</code>
                  </td>
                  <td>{f[1]}</td>
                  <td className="small muted">{f[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card cite">
          <b>איך לצטט</b>
          <p>
            Justice Atlas: משרד המשפטים בנתונים. יחידת ה-CDO, משרד המשפטים, {new Date(atlas.meta.builtAt).getFullYear()}. מבוסס על כרטיסיות היחידות (חילוץ {atlas.meta.extractedAt}).
          </p>
          <p className="small muted">שמות קצרים של שירותים וסיכומים בשפה פשוטה הם ניסוח עריכתי. השם המקורי מופיע בקובץ השירותים בעמודה "שם בכרטיסייה".</p>
        </div>
      </section>

      <section className="section anchor" id="glossary">
        <SectionHead title="מילון מונחים" sub="המונחים שחוזרים באטלס, במילים פשוטות." />
        <div className="grid auto">
          {atlas.editorial.glossary.map((g) => (
            <div key={g.term} className="card" style={{ padding: 14 }} id={'term-' + g.term}>
              <b>{g.term}</b>
              {g.plain && g.plain !== g.term && <span className="small muted"> · בפשטות: {g.plain}</span>}
              <div className="small muted">{g.definition}</div>
            </div>
          ))}
          {atlas.ministry.glossary
            .filter((g) => !atlas.editorial.glossary.some((e) => e.term === g.term))
            .map((g) => (
              <div key={g.term} className="card" style={{ padding: 14 }}>
                <b>{g.term}</b>
                <div className="small muted">{g.definition}</div>
              </div>
            ))}
        </div>
      </section>

      <section className="section">
        <SectionHead title="איך מעדכנים את האטלס" />
        <div className="card">
          <ol style={{ margin: 0, paddingInlineStart: 22, display: 'grid', gap: 6 }}>
            <li>מעדכנים או מוסיפים כרטיסיות בתיקיית "כרטיסיות היחידות", ואת מסמך הידע בתיקיית "מידע ונתונים".</li>
            <li>
              מריצים <code>npm run refresh</code>. הפקודה מחלצת את הנתונים, בונה אותם מחדש ומצפינה אותם.
            </li>
            <li>יחידה חדשה, או שינוי בנושאים ובמסעות, מתעדכנים בקובץ הטקסונומיה (data/taxonomy/taxonomy.mjs).</li>
            <li>בודקים את האזהרות שהסקריפט מדפיס, ומפרסמים.</li>
          </ol>
        </div>
        <SourceNote source={`נבנה ב-${new Date(atlas.meta.builtAt).toLocaleString('he-IL')}`} period={`חילוץ הכרטיסיות: ${atlas.meta.extractedAt}`} />
      </section>
    </div>
  );
}

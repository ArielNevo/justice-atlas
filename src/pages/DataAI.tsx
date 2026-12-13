import { ink } from '../lib/ink';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { fmt, fmtPct } from '../lib/format';
import type { MetricKey } from '../lib/types';
import { EmblemMark, Glyph, GLYPHS, UnitEmblem } from '../components/Emblem';
import { HowToRead, SectionHead, SourceNote } from '../components/ui';
import Art from '../components/Art';
import { VaultImg } from '../components/Vault';

const TAG_LABEL: Record<string, string> = { 'נמסר': 'נמסר ליחידת ה-CDO', 'מסמך פנימי': 'מסמך פנימי', 'ציבורי': 'מקור ציבורי' };

const MEASURES: { key: MetricKey; label: string }[] = [
  { key: 'opened', label: 'היקף (נפתחו)' },
  { key: 'closed', label: 'תפוקה (נסגרו)' },
  { key: 'inventory', label: 'מלאי פתוח' },
  { key: 'sla', label: 'עמידה ב-SLA' },
  { key: 'digital', label: 'שיעור דיגיטלי' },
  { key: 'satisfaction', label: 'שביעות רצון' },
];

/** גלגל התנופה: ארבעת הכיוונים סביב הערך לאזרח */
function Flywheel({ active, onPick }: { active: string; onPick: (id: string) => void }) {
  const idx = useAtlas();
  const pillars = idx.atlas.story.cdo.pillars;
  const S = 420, c = S / 2, R = 140;
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="flywheel" role="group" aria-label="ארבעת כיווני הפעולה סובבים סביב הערך לאזרח">
      <defs>
        <marker id="fw-arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" fill="#F4BF36" />
        </marker>
        <radialGradient id="fw-core" cx=".5" cy=".4" r=".7">
          <stop offset="0" stopColor="#FFE39A" />
          <stop offset="1" stopColor="#F4BF36" />
        </radialGradient>
      </defs>
      <circle cx={c} cy={c} r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="26" />
      {pillars.map((_, i) => {
        const a0 = -Math.PI / 2 + (i * Math.PI) / 2 + 0.42;
        const a1 = a0 + Math.PI / 2 - 0.84;
        const x0 = c + R * Math.cos(a0), y0 = c + R * Math.sin(a0);
        const x1 = c + R * Math.cos(a1), y1 = c + R * Math.sin(a1);
        return <path key={i} d={`M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}`} fill="none" stroke="#F4BF36" strokeWidth="2.5" className="fw-flow" markerEnd="url(#fw-arrow)" />;
      })}
      <circle cx={c} cy={c} r={70} fill="url(#fw-core)" />
      <text x={c} y={c - 6} textAnchor="middle" className="fw-core-t">ערך</text>
      <text x={c} y={c + 20} textAnchor="middle" className="fw-core-t">לאזרח</text>
      {pillars.map((p, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 2;
        const x = c + R * Math.cos(a), y = c + R * Math.sin(a);
        const on = active === p.id;
        return (
          <g key={p.id} transform={`translate(${x},${y})`} onClick={() => onPick(on ? '' : p.id)} style={{ cursor: 'pointer' }} role="button" tabIndex={0} aria-label={p.name} onKeyDown={(e) => e.key === 'Enter' && onPick(p.id)}>
            <circle r={on ? 44 : 40} fill={p.color} stroke="#fff" strokeWidth={on ? 4 : 2.5} className="fw-node" />
            <g transform="translate(-14,-20) scale(1.15)">
              <path d={GL(p.glyph)} fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <text y={24} textAnchor="middle" className="fw-node-t" style={{ fontSize: p.name.length > 8 ? 10.5 : 12 }}>{p.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
const GL = (g: string) => GLYPHS[g] ?? GLYPHS.spark;

export default function DataAI() {
  const idx = useAtlas();
  useDocTitle('נתונים ובינה מלאכותית');
  const cdo = idx.atlas.story.cdo;
  const ariel = idx.atlas.story.managers.find((m) => m.orgId === 'cdo');
  const [p, setP] = useQueryState('p', '');

  const byPillar = useMemo(() => {
    const m = new Map<string, number>();
    cdo.entries.forEach((e) => e.pillars.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1)));
    return m;
  }, [cdo]);
  const units = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    cdo.entries.forEach((e) => {
      const r = m.get(e.unit) ?? {};
      e.pillars.forEach((x) => (r[x] = (r[x] ?? 0) + 1));
      m.set(e.unit, r);
    });
    return [...m.entries()]
      .map(([id, r]) => ({ u: idx.unit.get(id)!, r, total: cdo.entries.filter((e) => e.unit === id).length }))
      .sort((a, b) => b.total - a.total);
  }, [cdo, idx]);
  const shown = cdo.entries.filter((e) => !p || e.pillars.includes(p));

  const coverage = useMemo(() => {
    const services = idx.services.filter((s) => s.kind === 'activity');
    return MEASURES.map((m) => {
      const n = services.filter((s) => s.metrics[m.key]?.['2025']?.status === 'num').length;
      return { ...m, n, total: services.length, pct: services.length ? (n / services.length) * 100 : 0 };
    });
  }, [idx]);
  // completeness נשמר כאחוז (0–100)
  const avgCompleteness = Math.round(idx.unitsWithCard.reduce((s, u) => s + u.completeness, 0) / Math.max(1, idx.unitsWithCard.length));
  const maxCell = Math.max(1, ...units.flatMap((x) => Object.values(x.r)));

  const featured = ['תנופה AI', 'יחידת הייחוס של מתודולוגיית', 'פרויקט פיקוח על אפוטרופוסים', 'תכנון מרכז חדשנות']
    .map((k) => cdo.entries.find((e) => e.text.includes(k)))
    .filter(Boolean) as typeof cdo.entries;

  return (
    <>
      <section className="ai-hero">
        <Art name="scenes/blue-hour" alt="" className="art-hero-img" eager />
        <div className="ai-hero-shade" />
        <div className="wrap ai-hero-inner">
          <div>
            <div className="kicker light">כיווני פעולה</div>
            <h1>{cdo.title}</h1>
            <p className="lede">{cdo.lead}</p>
            {ariel && (
              <div className="ai-byline">
                {ariel.portrait && <VaultImg path={ariel.portrait} alt={`דיוקן מצויר של ${ariel.name}`} />}
                <div>
                  <b>{ariel.name}</b>
                  <span>{ariel.role}</span>
                </div>
              </div>
            )}
          </div>
          <Flywheel active={p} onPick={setP} />
        </div>
      </section>

      <div className="wrap page">
        <div className="pillars">
          {cdo.pillars.map((x, i) => (
            <article key={x.id} className={'pillar reveal' + (p === x.id ? ' on' : '')} style={{ ['--pc' as string]: x.color }} onClick={() => setP(p === x.id ? '' : x.id)}>
              <div className="pillar-top">
                <EmblemMark glyph={x.glyph} color={x.color} size={58} />
                <div className="pillar-n">0{i + 1}</div>
              </div>
              <h3>{x.name}</h3>
              <p className="pillar-lead">{x.lead}</p>
              <ul>
                {x.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <div className="pillar-stat">
                <b className="num">{byPillar.get(x.id) ?? 0}</b> פעולות ופרויקטים ביחידות
              </div>
            </article>
          ))}
        </div>

        <SectionHead title="סיפורים מהשטח" sub="ארבע דוגמאות מתוך העבודה המשותפת עם היחידות, כפי שהן מתועדות במסמך הידע המרכז." />
        <div className="stories">
          {featured.map((e) => {
            const u = idx.unit.get(e.unit)!;
            const pil = cdo.pillars.find((x) => x.id === e.primary)!;
            return (
              <Link key={e.text} to={`/unit/${u.id}`} className="story-card reveal" style={{ ['--pc' as string]: pil.color }}>
                <div className="row gap-s" style={{ alignItems: 'center' }}>
                  <UnitEmblem unit={u} size={40} />
                  <div>
                    <b>{u.short}</b>
                    <div className="tiny" style={{ color: ink(pil.color) }}>{pil.name}</div>
                  </div>
                </div>
                <p>{e.text}</p>
                {e.tag && <span className="tiny muted">{TAG_LABEL[e.tag] ?? e.tag}</span>}
              </Link>
            );
          })}
        </div>

        <SectionHead title="חתירה למדידה: מה כבר נמדד" sub="מתוך שירותי הפעילות שדווחו בכרטיסיות, כמה מסרו מספר לשנת 2025 בכל אחד מששת המדדים. זו נקודת המוצא לפרויקט המדידה.">
          <HowToRead>כל טבעת מראה את שיעור השירותים שמסרו מספר במדד. ערך טקסטואלי או "לא נמדד" לא נספרים. המכנה הוא כל שירותי הפעילות בכרטיסיות.</HowToRead>
        </SectionHead>
        <div className="gauges card pad-l">
          {coverage.map((c) => {
            const r = 38, L = 2 * Math.PI * r;
            return (
              <div key={c.key} className="gauge">
                <svg viewBox="0 0 100 100" width="112" height="112" aria-hidden>
                  <circle cx="50" cy="50" r={r} fill="none" stroke="#EFE6D3" strokeWidth="10" />
                  <circle cx="50" cy="50" r={r} fill="none" stroke="url(#gauge-g)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(c.pct / 100) * L} ${L}`} transform="rotate(-90 50 50)" className="gauge-arc" />
                  <defs>
                    <linearGradient id="gauge-g" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#2E9C95" />
                      <stop offset="1" stopColor="#F4BF36" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="gauge-v num">{fmtPct(c.pct)}</div>
                <div className="gauge-l">{c.label}</div>
                <div className="tiny muted num">{c.n} מתוך {c.total}</div>
              </div>
            );
          })}
          <div className="gauge gauge-big">
            <div className="gauge-v num">{avgCompleteness}%</div>
            <div className="gauge-l">שלמות ממוצעת של כרטיסיות</div>
            <div className="tiny muted">{idx.unitsWithCard.length} יחידות עם כרטיסייה</div>
          </div>
        </div>
        <SourceNote source="כרטיסיות היחידות, פרק נתוני שירותים" period="2025" />

        <SectionHead title="מי עובד עם מה" sub={`${cdo.entries.length} פעולות ופרויקטים משותפים ב-${units.length} יחידות, לפי ארבעת הכיוונים. פעולה יכולה להשתייך ליותר מכיוון אחד.`}>
          <HowToRead>השיוך לכיוונים נעשה אוטומטית לפי מילות מפתח בתיאור הפעולה (למשל "הערכת מצב" למדידה, "צ'אטבוט" לבינה מלאכותית), ולכן הוא אינדיקציה ולא סיווג רשמי.</HowToRead>
        </SectionHead>
        <div className="matrix card pad-m">
          <div className="matrix-row head">
            <span />
            {cdo.pillars.map((x) => (
              <button key={x.id} type="button" className={'matrix-h' + (p === x.id ? ' on' : '')} style={{ color: ink(x.color) }} onClick={() => setP(p === x.id ? '' : x.id)}>
                <Glyph name={x.glyph} size={18} /> {x.name}
              </button>
            ))}
          </div>
          {units.map(({ u, r, total }) => (
            <div key={u.id} className="matrix-row">
              <Link to={`/unit/${u.id}`} className="matrix-u">
                <UnitEmblem unit={u} size={24} /> {u.short} <span className="tiny muted num">{total}</span>
              </Link>
              {cdo.pillars.map((x) => {
                const v = r[x.id] ?? 0;
                return (
                  <span key={x.id} className="matrix-c" title={`${u.short} · ${x.name}: ${v}`}>
                    {v > 0 && <i style={{ background: x.color, width: 10 + (v / maxCell) * 22, height: 10 + (v / maxCell) * 22, opacity: !p || p === x.id ? 1 : 0.25 }} />}
                  </span>
                );
              })}
            </div>
          ))}
        </div>

        <SectionHead title={p ? `הפעולות: ${cdo.pillars.find((x) => x.id === p)?.name}` : 'כל הפעולות'} sub={`${fmt(shown.length)} רשומות. לחצו על כיוון בגלגל, בכרטיס או בטבלה כדי לסנן.`}>
          {p && <button type="button" className="btn small" onClick={() => setP('')}>הצגת הכול</button>}
        </SectionHead>
        <div className="entries">
          {shown.map((e) => {
            const u = idx.unit.get(e.unit)!;
            return (
              <div key={e.unit + e.text} className="entry">
                <Link to={`/unit/${u.id}`} className="entry-u">
                  <UnitEmblem unit={u} size={28} />
                  <span>{u.short}</span>
                </Link>
                <p>{e.text}</p>
                <div className="entry-tags">
                  {e.pillars.map((x) => {
                    const pp = cdo.pillars.find((y) => y.id === x)!;
                    return <span key={x} className="tag" style={{ background: pp.color + '22', color: ink(pp.color) }}>{pp.name}</span>;
                  })}
                  {e.tag && <span className="tiny muted">{TAG_LABEL[e.tag] ?? e.tag}</span>}
                </div>
              </div>
            );
          })}
        </div>
        <SourceNote source="מסמך הידע המרכז, סעיף העבודה המשותפת עם יחידת ה-CDO בכל יחידה; כיווני הפעולה: ד״ר אריאל נבו" period="2024–2026" />
      </div>
    </>
  );
}

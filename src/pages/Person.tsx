import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs, EditorialTag, Layered } from '../components/Depth';
import { EmblemMark, RightBadge, UnitEmblem } from '../components/Emblem';
import { TopicChip } from '../components/ui';
import { VaultImg } from '../components/Vault';
import { useAtlas } from '../lib/data';
import { big, isSelection, pct0 } from '../lib/hebrew';
import { useDocTitle } from '../lib/hooks';
import type { Manager } from '../lib/types';
import NotFound from './NotFound';

/** מקור המינוי נשמר כטקסט; כתובות בתוכו הופכות לקישורים */
function Linkify({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s;,]+)/).map((p, i) =>
        /^https?:/.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noreferrer" style={{ overflowWrap: 'anywhere' }}>
            {p.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

/** אגף בתוך יחידה: מה הוא עושה והמספרים שפורסמו עליו */
function Office({ m }: { m: Manager }) {
  const o = m.office!;
  const src = m.source ? (
    <p className="tiny muted" style={{ marginTop: 14 }}>
      המקור: <a href={m.source} target="_blank" rel="noreferrer">{o.sourceLabel}</a>. {o.sourceNote}
    </p>
  ) : null;
  return (
    <div className="grid g2">
      <div className="card pad-l">
        <h3>מה האגף עושה</h3>
        <p>{o.text}</p>
        <ul className="small">
          {o.points.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <div className="card pad-l">
        <h3>האגף במספרים</h3>
        {o.figures.map((f) => (
          <p key={f.label} className="pp-num">
            <b>{f.value}</b>
            <span>{f.label}</span>
          </p>
        ))}
        {src}
      </div>
    </div>
  );
}

/** דף אדם: מי מוביל, מה הוא שומר, ולאן ממשיכים. דלת שנייה לאותו דף יחידה. */
export default function Person() {
  const { n = '' } = useParams();
  const idx = useAtlas();
  const m = idx.atlas.story.managers.find((x) => String(x.n) === n);
  useDocTitle(m?.name ?? 'אדם');
  if (!m || m.hidden) return <NotFound what="אדם" />;
  const u = m.unit ? idx.unit.get(m.unit) : m.orgId === 'cdo' ? idx.unit.get('strategy') : undefined;
  const isCdo = m.orgId === 'cdo';
  const rights = isCdo ? [] : u?.story?.rights ?? [];
  const h = !isCdo ? u?.highlight : null;
  const hs = h?.service ? idx.service.get(h.service) : undefined;
  // תפקיד בלי יחידה באטלס (המשנה למנכ״ל): ההסבר בא ממפת המבנה
  const post = !u ? idx.atlas.story.org.children.flatMap((b) => b.children).find((c) => c.id === m.orgId) : null;
  const guard = isCdo ? 'שומר שהמשרד יקבל החלטות על בסיס נתונים, וישתמש בבינה מלאכותית באחריות ולטובת האזרח.' : m.office?.lead ?? u?.story?.guard ?? post?.note;

  return (
    <div className="wrap page person-page">
      <Breadcrumbs items={[{ label: 'מבנה', to: '/#family-structure' }, { label: 'אנשים', to: '/people' }, { label: m.name ?? '' }]} />
      <div className="person-hero">
        <div className="pp-pic">
          {m.portrait ? (
            <VaultImg path={m.portrait} alt={`דיוקן מצויר של ${m.name}`} />
          ) : (
            <span className="pp-emblem">{u ? <UnitEmblem unit={u} size={120} /> : <EmblemMark glyph={isCdo ? 'spark' : 'landmark'} color="#8C6BB1" size={120} />}</span>
          )}
          {m.portrait && <span className="pp-ai">איור שנוצר בבינה מלאכותית</span>}
        </div>
        <div className="pp-text">
          <div className="kicker">{isCdo ? 'יחידת ה-CDO: נתונים ובינה מלאכותית' : m.level === 'district' || m.office ? m.unitName : u?.short ?? m.unitName}</div>
          <h1>{m.name}</h1>
          <p className="person-role">
            {m.role} {m.former && <span className="tag warn">פרש לאחרונה</span>}
          </p>
          {m.former && m.note && <p className="small muted">{m.note}</p>}
          {guard && (
            <p className="pp-guard">
              {guard} {isCdo && <EditorialTag />}
            </p>
          )}
          <div className="unit-identity">
            {rights.map((r) => (
              <Link key={r} to={`/rights?r=${r}`} className="chip-right">
                <RightBadge id={r} size={22} /> {idx.right.get(r)?.name}
              </Link>
            ))}
            {u && !isCdo && (
              <Link to={`/unit/${u.id}`} className="btn primary">
                לדף היחידה: {u.short} <span aria-hidden>←</span>
              </Link>
            )}
            {isCdo && (
              <Link to="/data-ai" className="btn primary">
                לכיווני הפעולה בנתונים ובבינה מלאכותית <span aria-hidden>←</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <Layered
        label2={post ? 'להעמיק: תפקיד ורקע' : 'להעמיק: תחומי האחריות'}
        label3="לחקור: מקורות"
        level2={m.office ? <Office m={m} /> : (
          <div className="grid g2">
            <div className="card pad-l">
              <h3>{post ? 'תפקיד ורקע' : m.level ? 'תחומי האחריות של היחידה' : 'תחומי האחריות'}</h3>
              {isCdo ? (
                <ul>
                  {idx.atlas.story.cdo.pillars.map((p) => (
                    <li key={p.id}>
                      <b>{p.name}</b>: {p.lead}
                    </li>
                  ))}
                </ul>
              ) : post ? (
                <p>{m.note}</p>
              ) : u ? (
                <>
                  <p>
                    {u.summaryPlain ?? u.doc?.mission} {u.summaryPlain && <EditorialTag />}
                  </p>
                  {u.mainServices.length > 0 && (
                    <ul className="small">
                      {u.mainServices.slice(0, 6).map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="muted">לא נמצא שיוך ליחידה.</p>
              )}
            </div>
            {u && <div className="card pad-l">
              <h3>היחידה במספר אחד</h3>
              {h && h.rule !== 'staff' ? (
                <p className="pp-num">
                  <b>{h.rule === 'volume' ? big(h.value) : h.rule === 'change' ? pct0(h.value) : '100%'}</b>
                  <span>{hs?.name} · {h.year}</span>
                </p>
              ) : h ? (
                <p className="pp-num">
                  <b>{big(h.value)}</b>
                  <span>עובדים בפועל</span>
                </p>
              ) : (
                <p className="muted small">אין ליחידה נתון היקף בכרטיסייה.</p>
              )}
              {u && u.keyTopics.length > 0 && (
                <>
                  <h4 style={{ marginTop: 16 }}>נושאים</h4>
                  <div className="chips">
                    {u.keyTopics.map((t) => (
                      <TopicChip key={t} id={t} />
                    ))}
                  </div>
                </>
              )}
            </div>}
          </div>
        )}
        level3={
          <div className="card pad-l small">
            <dl className="kv">
              {m.since && (
                <>
                  <dt>{isSelection(m) ? 'מועד הבחירה' : 'בתפקיד מאז'}</dt>
                  <dd>
                    {m.since}{m.sinceKind ? ` (${m.sinceKind})` : ''} {m.verify && <span className="tag warn">טעון אימות</span>}
                  </dd>
                </>
              )}
              {m.source && (
                <>
                  <dt>מקור המינוי</dt>
                  <dd><Linkify text={m.source} /></dd>
                </>
              )}
              {m.photoCredit && (
                <>
                  <dt>תמונת המקור</dt>
                  <dd>{m.photoCredit}</dd>
                </>
              )}
              <dt>הדיוקן</dt>
              <dd>{m.portrait ? 'איור שנוצר בבינה מלאכותית (ChatGPT) על בסיס תמונת המקור.' : 'לא נמצאה תמונה עם זיהוי ודאי.'}</dd>
            </dl>
            {u && (
              <p>
                <Link to={`/unit/${u.id}?depth=3`}>לנתונים המלאים של {u.short} ←</Link>
              </p>
            )}
          </div>
        }
      />
    </div>
  );
}

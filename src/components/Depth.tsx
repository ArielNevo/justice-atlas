import { conclusion as concl } from '../lib/conclusions';
// רכיבי "קודם פשוט, אחר כך עמוק": שלוש רמות, ⓘ להסתייגויות, מונחים, פירורי לחם וצעד הבא.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { usePerspective } from '../lib/perspective';
import type { Insight } from '../lib/types';
import { Icon } from './ui';

/* ---------- ⓘ: הסתייגות או מקור שנפתחים בלחיצה ---------- */

export function Info({ children, label = 'הסבר והסתייגות' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <span className="info" ref={ref}>
      <button
        type="button"
        className="info-btn"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        <span aria-hidden>i</span>
      </button>
      {open && (
        <span id={id} role="note" className="info-pop" onClick={(e) => e.stopPropagation()}>
          {children}
        </span>
      )}
    </span>
  );
}

/* ---------- סימון שכבה עריכתית ---------- */

export function EditorialTag({ title = 'ניסוח עריכתי של האטלס, ולא טקסט שהיחידה מסרה' }: { title?: string }) {
  return (
    <span className="tag editorial" title={title}>
      ניסוח עריכתי
    </span>
  );
}

/* ---------- מונח מהמילון: tooltip בהופעה הראשונה ---------- */

export function Term({ t, children }: { t: string; children?: ReactNode }) {
  const { atlas } = useAtlas();
  const { id } = usePerspective();
  const g = atlas.editorial.glossary.find((x) => x.term === t || x.also.includes(t));
  if (!g) return <>{children ?? t}</>;
  const shown = children ?? (id === 'citizen' && g.plain ? g.plain : t);
  return (
    <span className="term" tabIndex={0} aria-describedby={undefined} data-def={g.definition} title={`${g.term}: ${g.definition}`}>
      {shown}
    </span>
  );
}

/* ---------- שלוש רמות ---------- */

export type Depth = 1 | 2 | 3;

/** רמת העומק נשמרת ב-URL (?depth=2) כדי שאפשר יהיה לשתף */
export function useDepth(): [Depth, (d: Depth) => void] {
  const [sp, setSp] = useSearchParams();
  const d = Number(sp.get('depth')) as Depth;
  const depth: Depth = d === 2 || d === 3 ? d : 1;
  const set = (v: Depth) => {
    const n = new URLSearchParams(sp);
    if (v === 1) n.delete('depth');
    else n.set('depth', String(v));
    setSp(n, { replace: true, preventScrollReset: true });
  };
  return [depth, set];
}

const LEVEL_NAMES: Record<Depth, string> = { 1: 'להבין', 2: 'להעמיק', 3: 'לחקור' };

/** שלוש רמות באותו דף: להבין (תמיד גלוי), להעמיק, לחקור. כל הדפים מתנהגים אותו דבר. */
export function Layered({ level1, level2, level3, label2 = 'להעמיק', label3 = 'לנתונים המלאים' }: { level1?: ReactNode; level2?: ReactNode; level3?: ReactNode; label2?: string; label3?: string }) {
  const [depth, setDepth] = useDepth();
  const ref2 = useRef<HTMLDivElement>(null);
  const ref3 = useRef<HTMLDivElement>(null);
  const openTo = (d: Depth) => {
    setDepth(d);
    window.setTimeout(() => (d === 2 ? ref2 : ref3).current?.focus({ preventScroll: false }), 60);
  };
  return (
    <div className="layered">
      <nav className="depth-steps" aria-label="רמת עומק">
        {([1, 2, 3] as Depth[]).filter((d) => d === 1 || (d === 2 ? level2 : level3)).map((d) => (
          <button key={d} type="button" aria-pressed={depth >= d} className={depth >= d ? 'on' : undefined} onClick={() => openTo(d)}>
            <span className="n">{d}</span> {LEVEL_NAMES[d]}
          </button>
        ))}
      </nav>
      {level1 && <div className="level level-1">{level1}</div>}
      {level2 && depth < 2 && (
        <button type="button" className="deeper" onClick={() => openTo(2)}>
          {label2} <span aria-hidden>←</span>
        </button>
      )}
      {level2 && depth >= 2 && (
        <section className="level level-2" ref={ref2} tabIndex={-1} aria-label="להעמיק">
          {level2}
        </section>
      )}
      {level3 && depth === 2 && (
        <button type="button" className="deeper" onClick={() => openTo(3)}>
          {label3} <span aria-hidden>←</span>
        </button>
      )}
      {level3 && depth >= 3 && (
        <section className="level level-3" ref={ref3} tabIndex={-1} aria-label="לחקור">
          {level3}
        </section>
      )}
    </div>
  );
}

/* ---------- פירורי לחם ---------- */

export function Breadcrumbs({ items }: { items: { to?: string; label: string }[] }) {
  return (
    <nav className="crumbs" aria-label="פירורי לחם">
      <ol>
        {items.map((c, i) => (
          <li key={i}>
            {c.to && i < items.length - 1 ? <Link to={c.to}>{c.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** פירורי הלחם של דף, לפי המשפחה שהוא שייך אליה */
export function useFamilyCrumb(path: string): { to?: string; label: string }[] {
  const { atlas } = useAtlas();
  for (const f of atlas.editorial.families) {
    const lens = [f.gate, ...f.lenses].find((l) => l && l.to.split('?')[0] === path);
    if (lens) return [{ label: f.name, to: `/#family-${f.id}` }, { to: lens.to, label: lens.name }];
  }
  if (path === '/data') return [{ to: '/data', label: 'נתונים ומקורות' }];
  if (path === '/space') return [{ to: '/space', label: 'איך הכול מתחבר' }];
  if (path === '/insights') return [{ to: '/insights', label: 'תובנות' }];
  return [];
}

/* ---------- מסלול נקודת המבט: "תחנה 2 מתוך 4" ---------- */

export function RouteProgress() {
  const { perspective } = usePerspective();
  const loc = useLocation();
  if (!perspective) return null;
  const here = loc.pathname + loc.search;
  const i = perspective.route.findIndex((r) => r.to === here || r.to.split('?')[0] === loc.pathname);
  if (i < 0) return null;
  const next = perspective.route[i + 1];
  return (
    <div className="route-progress" role="navigation" aria-label={`המסלול המומלץ: ${perspective.name}`}>
      <span className="rp-name">{perspective.name}</span>
      <span className="rp-dots" aria-hidden>
        {perspective.route.map((r, k) => (
          <span key={r.to} className={k <= i ? 'on' : undefined} />
        ))}
      </span>
      <span>
        תחנה {i + 1} מתוך {perspective.route.length}
      </span>
      {next ? (
        <Link to={next.to} className="rp-next">
          הבאה: {next.label} <span aria-hidden>←</span>
        </Link>
      ) : (
        <span className="rp-next done">סיימתם את המסלול</span>
      )}
    </div>
  );
}

/* ---------- הצעד הבא: 2–3 קישורים בתחתית כל דף ---------- */

const NEXT: Record<string, { to: string; label: string; why: string }[]> = {
  '/overview': [
    { to: '/units', label: 'יחידות', why: 'כל יחידה, במדד שתבחרו' },
    { to: '/activity', label: 'פעילות', why: 'כמה תיקים נפתחים ונסגרים' },
    { to: '/people', label: 'אנשים', why: 'מי מוביל כל יחידה' },
  ],
  '/units': [
    { to: '/people', label: 'אנשים', why: 'אותן יחידות, דרך מי שמוביל אותן' },
    { to: '/space', label: 'איך הכול מתחבר', why: 'קשרים בין יחידות דרך נושאים' },
    { to: '/overview', label: 'מבט־על', why: 'קבוצות, כוח אדם ותקציב' },
  ],
  '/people': [
    { to: '/units', label: 'יחידות', why: 'אותן יחידות, לפי מבנה' },
    { to: '/rights', label: 'הזכויות', why: 'מה כל יחידה שומרת' },
  ],
  '/rights': [
    { to: '/journeys', label: 'מסעות חיים', why: 'איפה פוגשים את הזכויות האלה' },
    { to: '/topics', label: 'נושאים', why: 'באילו תחומים פועל המשרד' },
    { to: '/people', label: 'אנשים', why: 'מי שומר על כל זכות' },
  ],
  '/topics': [
    { to: '/space', label: 'איך הכול מתחבר', why: 'הנושאים והיחידות ברשת אחת' },
    { to: '/journeys', label: 'מסעות חיים', why: 'הנושאים מנקודת המבט של אדם' },
  ],
  '/journeys': [
    { to: '/populations', label: 'אוכלוסיות', why: 'למי יש מענה ייעודי' },
    { to: '/rights', label: 'הזכויות', why: 'מה המשרד שומר בכל מסע' },
  ],
  '/populations': [
    { to: '/journeys', label: 'מסעות חיים', why: 'רגעים בחיים שבהם פוגשים את המשרד' },
    { to: '/value', label: 'ערך ציבורי', why: 'איזה ערך נוצר לציבור' },
  ],
  '/value': [
    { to: '/rights', label: 'הזכויות', why: 'הסיפור שמאחורי הערכים' },
    { to: '/activity', label: 'פעילות', why: 'כמה עבודה עומדת מאחורי הערך' },
  ],
  '/activity': [
    { to: '/time', label: 'זמן', why: 'מה השתנה בין 2024 ל-2025' },
    { to: '/insights', label: 'תובנות', why: 'מה בולט בנתונים' },
    { to: '/data', label: 'נתונים ומקורות', why: 'הגדרות ומגבלות השוואה' },
  ],
  '/time': [
    { to: '/data-ai', label: 'נתונים ו-AI', why: 'כיווני הפעולה הבאים' },
    { to: '/activity', label: 'פעילות', why: 'היקפים וקצב סגירה' },
  ],
  '/data-ai': [
    { to: '/time', label: 'זמן', why: 'משימות 2026' },
    { to: '/data', label: 'נתונים ומקורות', why: 'על מה נשענים המספרים' },
  ],
  '/space': [
    { to: '/topics', label: 'נושאים', why: 'כל נושא לחוד' },
    { to: '/units', label: 'יחידות', why: 'כל יחידה לחוד' },
  ],
  '/data': [
    { to: '/units?view=table', label: 'טבלת יחידות', why: 'כל המדדים, עם הורדה' },
    { to: '/activity', label: 'פעילות', why: 'נתוני ההיקף של כל השירותים' },
  ],
  '/insights': [
    { to: '/activity', label: 'פעילות', why: 'הנתונים שמאחורי התובנות' },
    { to: '/time', label: 'זמן', why: 'שינויים ומגמות' },
  ],
};

export function NextSteps({ path }: { path?: string }) {
  const loc = useLocation();
  const { perspective } = usePerspective();
  const p = path ?? loc.pathname;
  let items = NEXT[p] ?? [];
  // בנקודת מבט: התחנה הבאה במסלול קודמת לכל השאר
  const i = perspective?.route.findIndex((r) => r.to.split('?')[0] === p) ?? -1;
  const routeNext = perspective && i >= 0 ? perspective.route[i + 1] : undefined;
  if (routeNext) items = [{ ...routeNext, why: `התחנה הבאה במסלול: ${routeNext.why}` }, ...items.filter((x) => x.to !== routeNext.to)];
  if (!items.length) return null;
  return (
    <nav className="next-steps" aria-label="הצעד הבא">
      <h2>הצעד הבא</h2>
      <div className="ns-grid">
        {items.slice(0, 3).map((n) => (
          <Link key={n.to} to={n.to} className="ns-card">
            <b>{n.label}</b>
            <span>{n.why}</span>
            <span className="ns-arrow" aria-hidden>
              ←
            </span>
          </Link>
        ))}
      </div>
    </nav>
  );
}

/* ---------- כרטיס תובנה: כותרת, משפט, ⓘ, ופירוט בשכבת "להעמיק" ---------- */

export function InsightCard({ i, compact = false }: { i: Insight; compact?: boolean }) {
  const idx = useAtlas();
  const [open, setOpen] = useState(false);
  return (
    <article className="card insight">
      <div className="kick">
        {i.kicker}
        <Info>{i.caveat}</Info>
      </div>
      <h3 title={`המספר המדויק: ${i.figure.exact}`}>{i.title}</h3>
      <p>{i.text}</p>
      {!compact && i.detail && i.detail.length > 0 && (
        <>
          <button type="button" className="link-btn small" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'פחות' : 'להעמיק'} <span aria-hidden>{open ? '↑' : '←'}</span>
          </button>
          {open && (
            <div className="insight-detail">
              {i.detailLead && <div className="small muted">{i.detailLead}</div>}
              <ul>
                {i.detail.map((d, k) => (
                  <li key={k}>
                    <span>{d.label}</span>
                    {d.unit && <span className="muted"> · {idx.unit.get(d.unit)?.short}</span>}
                    {d.value && <b className="num">{d.value}</b>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <Link to={i.link} className="insight-link small">
        לנתון עצמו <span aria-hidden>←</span>
      </Link>
    </article>
  );
}

/* ---------- בורר תצוגה: יחידות | אנשים ---------- */

export function ViewBy({ current }: { current: 'units' | 'people' }) {
  const loc = useLocation();
  const keep = loc.search;
  return (
    <div className="seg viewby" role="group" aria-label="הצג לפי">
      <span className="small muted">הצג לפי:</span>
      <Link to={'/units' + keep} aria-current={current === 'units' ? 'page' : undefined} className={current === 'units' ? 'on' : undefined}>
        יחידות
      </Link>
      <Link to={'/people' + keep} aria-current={current === 'people' ? 'page' : undefined} className={current === 'people' ? 'on' : undefined}>
        אנשים
      </Link>
    </div>
  );
}

export function SourceIcon({ text }: { text: ReactNode }) {
  return (
    <Info label="מקור הנתון">
      <span className="row gap-s">
        <Icon name="source" /> {text}
      </span>
    </Info>
  );
}

/* ---------- כותרת עדשה: פירורי לחם, השאלה ככותרת, משפט מסקנה ---------- */

export function LensHead({ path, conclusion, lede, children }: { path: string; conclusion?: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  const { atlas } = useAtlas();
  let fam: (typeof atlas.editorial.families)[number] | undefined;
  let lens: { q: string; name: string } | undefined;
  for (const f of atlas.editorial.families) {
    const l = [f.gate, ...f.lenses].find((x) => x && x.to.split('?')[0] === path);
    if (l) {
      fam = f;
      lens = l;
    }
  }
  if (path === '/space') lens = { q: 'איך הכול מתחבר?', name: 'מפה מחברת' };
  if (path === '/data') lens = { q: 'מאיפה הנתונים, ועד כמה אפשר לסמוך עליהם?', name: 'נתונים ומקורות' };
  if (path === '/insights') lens = { q: 'מה בולט בנתונים?', name: 'תובנות' };
  const crumbs = useFamilyCrumb(path);
  const idx = useAtlas();
  const auto = conclusion === undefined ? concl(path, idx) : conclusion;
  return (
    <header className="page-head lens-head">
      <div className="page-toolbar">
        <Breadcrumbs items={crumbs.map((c, i) => (i === crumbs.length - 1 ? { label: c.label } : c))} />
        {children}
      </div>
      <RouteProgress />
      <div className="kicker lens-kicker">{fam ? `${fam.name} · ${lens?.name}` : lens?.name}</div>
      <h1>{lens?.q}</h1>
      {auto && <p className="lens-conclusion">{auto}</p>}
      {lede && <p className="lede">{lede}</p>}
    </header>
  );
}

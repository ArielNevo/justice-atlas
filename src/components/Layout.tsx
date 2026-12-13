import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { buildSearch, type Hit } from '../lib/search';
import { Icon } from './ui';
import Onboarding from './Onboarding';
import { usePerspective, P_ICON } from '../lib/perspective';
import { openOnboarding } from '../lib/onboarding';
import type { Family, Lens } from '../lib/types';
import { groupHits, typePlural } from '../lib/search';

const BASE = import.meta.env.BASE_URL;

/** תפריט נפתח כללי: סגירה בלחיצה בחוץ, ב-Esc ובמעבר דף */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [loc.pathname, loc.search]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      (ref.current?.querySelector('button') as HTMLButtonElement | null)?.focus();
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/** משפחה: מבנה / השפעה / ביצוע. כל עדשה מוצגת קודם עם השאלה שלה, ורק אחר כך עם השם. */
function FamilyMenu({ family }: { family: Family }) {
  const { open, setOpen, ref } = useDropdown();
  const loc = useLocation();
  const items = [family.gate, ...family.lenses].filter(Boolean) as Lens[];
  const active = items.some((l) => {
    const p = l.to.split('?')[0];
    return loc.pathname === p || (p === '/units' && loc.pathname.startsWith('/unit/')) || (p === '/people' && loc.pathname.startsWith('/person/')) || (p === '/topics' && loc.pathname.startsWith('/topic/')) || (p === '/journeys' && loc.pathname.startsWith('/journey/'));
  });
  return (
    <div className="lens-menu" ref={ref}>
      <button type="button" className={active ? 'active' : undefined} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        {family.name} <Icon name="chevron" />
      </button>
      {open && (
        <div className="lens-pop" role="menu" aria-label={family.q}>
          <div className="lp-head">
            <b>{family.tagline}</b>
            <span>{family.q}</span>
          </div>
          {items.map((l) => (
            <NavLink key={l.to} to={l.to} role="menuitem" className={l === family.gate ? 'lp-gate' : undefined}>
              <b>{l.q}</b>
              <span>{l.name}</span>
            </NavLink>
          ))}
          <NavLink to="/space" role="menuitem" className="connect">
            <b>איך הכול מתחבר?</b>
            <span>מפה מחברת של יחידות, נושאים, מסעות ואוכלוסיות</span>
          </NavLink>
        </div>
      )}
    </div>
  );
}


/** בורר נקודת המבט: "אני מסתכל/ת כ:" */
export function PerspectiveSwitcher() {
  const { open, setOpen, ref } = useDropdown();
  const { atlas } = useAtlas();
  const { perspective, set } = usePerspective();
  return (
    <div className="lens-menu persp-menu" ref={ref}>
      <button type="button" className="persp-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)} aria-label={`אני מסתכל/ת כ: ${perspective?.name ?? 'בחרו'}. החלפת נקודת המבט`}>
        <span className="pb-label">אני מסתכל/ת כ:</span> <b>{perspective?.name ?? 'בחרו'}</b> <Icon name="chevron" />
      </button>
      {open && (
        <div className="lens-pop" role="menu" aria-label="נקודת מבט">
          <div className="lp-head">
            <b>מאיפה להתחיל?</b>
            <span>נקודת המבט קובעת מה מודגש. כל התוכן זמין תמיד.</span>
          </div>
          {atlas.editorial.perspectives.map((p) => (
            <button
              key={p.id}
              type="button"
              role="menuitemradio"
              aria-checked={perspective?.id === p.id}
              className={perspective?.id === p.id ? 'on' : undefined}
              onClick={() => {
                set(p.id);
                setOpen(false);
              }}
            >
              <b>
                <Icon name={P_ICON[p.id]} /> {p.name}
              </b>
              <span>{p.question}</span>
            </button>
          ))}
          {perspective && (
            <button type="button" role="menuitem" className="muted-item" onClick={() => (set(null), setOpen(false))}>
              <span>בלי נקודת מבט</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** "איך משתמשים באטלס" */
function HowToMenu({ onAgent }: { onAgent: () => void }) {
  const { open, setOpen, ref } = useDropdown();
  return (
    <div className="lens-menu howto-menu" ref={ref}>
      <button type="button" className="icon-btn wide" aria-expanded={open} aria-haspopup="true" aria-label="איך משתמשים באטלס" onClick={() => setOpen((o) => !o)}>
        <Icon name="compass" /> <span className="hide-s">איך משתמשים</span>
      </button>
      {open && (
        <div className="lens-pop" role="menu" aria-label="איך משתמשים באטלס">
          <HowToItems onAgent={onAgent} close={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

function HowToItems({ onAgent, close }: { onAgent: () => void; close: () => void }) {
  return (
    <>
      <button type="button" role="menuitem" onClick={() => (close(), openOnboarding('film'))}>
        <b>
          <Icon name="film" /> סרט היכרות (כ-90 שניות)
        </b>
        <span>חמישה פרקים קצרים, עם המספרים מהנתונים</span>
      </button>
      <button type="button" role="menuitem" onClick={() => (close(), openOnboarding('tour'))}>
        <b>
          <Icon name="route" /> סיור מודרך באתר (כדקה)
        </b>
        <span>שבע תחנות על המסך עצמו: איפה כל דבר נמצא</span>
      </button>
      <button type="button" role="menuitem" onClick={() => (close(), onAgent())}>
        <b>
          <Icon name="mic" /> סרטון: איך מתמצאים באתר
        </b>
        <span>ד״ר אריאל נבו מציג את האטלס (אווטאר מונפש בבינה מלאכותית)</span>
      </button>
      <button type="button" role="menuitem" onClick={() => (close(), openOnboarding('welcome'))}>
        <b>
          <Icon name="compass" /> מסך הפתיחה
        </b>
        <span>לבחור שוב: סרט, סיור או נקודת מבט</span>
      </button>
    </>
  );
}

function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-mark" aria-hidden />
      <span className="brand-text">
        <span className="brand-en">JUSTICE ATLAS</span>
        <span className="brand-he">משרד המשפטים בנתונים</span>
        <span className="sr-only">, לדף הבית</span>
      </span>
    </Link>
  );
}

export function SearchPalette({ onClose }: { onClose: () => void }) {
  const idx = useAtlas();
  const search = useMemo(() => buildSearch(idx), [idx]);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => groupHits(search(q, 80), 3), [q, search]);
  const hits = useMemo(() => groups.flatMap((g) => g.hits), [groups]);
  useEffect(() => inputRef.current?.focus(), []);
  useEffect(() => setSel(0), [q]);
  const go = (h: Hit) => {
    onClose();
    navigate(h.href);
  };
  return (
    <div className="cmdk-backdrop" onMouseDown={onClose} role="presentation">
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="חיפוש באטלס" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          type="search"
          placeholder="חפשו יחידה, אדם, שירות, נושא או מסע חיים…"
          aria-label="חיפוש באטלס"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSel((s) => Math.min(hits.length - 1, s + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSel((s) => Math.max(0, s - 1));
            }
            if (e.key === 'Enter') {
              if (hits[sel]) go(hits[sel]);
              else if (q.trim()) {
                onClose();
                navigate('/search?q=' + encodeURIComponent(q.trim()));
              }
            }
          }}
          aria-controls="cmdk-list"
        />
        <div className="cmdk-list" id="cmdk-list" role="listbox">
          {q.trim().length < 2 && <div className="result muted small">אפשר לחפש לפי שם, תחום או מילה מהיומיום, למשל "טאבו" או "ירושה". Enter פותח את התוצאה.</div>}
          {q.trim().length >= 2 && hits.length === 0 && <div className="result muted small">לא נמצאו תוצאות. נסו מילה אחרת או חלק ממנה.</div>}
          {groups.map((g) => (
            <div key={g.type} role="group" aria-label={typePlural(g.type)}>
              <div className="cmdk-group">{typePlural(g.type)}</div>
              {g.hits.map((h) => {
                const i = hits.indexOf(h);
                return (
                  <a
                    key={h.type + h.href + h.title}
                    className="result"
                    role="option"
                    aria-selected={i === sel}
                    href={'#' + h.href}
                    onClick={(e) => {
                      e.preventDefault();
                      go(h);
                    }}
                    onMouseEnter={() => setSel(i)}
                  >
                    <b>{h.title}</b>
                    <span className="small muted clamp">{h.snippet ?? h.sub}</span>
                  </a>
                );
              })}
            </div>
          ))}
          {q.trim().length >= 2 && (
            <a
              className="result small"
              href={'#/search?q=' + encodeURIComponent(q.trim())}
              onClick={(e) => {
                e.preventDefault();
                onClose();
                navigate('/search?q=' + encodeURIComponent(q.trim()));
              }}
            >
              לכל התוצאות של "{q.trim()}"
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Layout({ children, onLock }: { children: ReactNode; onLock: () => void }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { atlas } = useAtlas();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!loc.hash) window.scrollTo({ top: 0 });
  }, [loc.pathname, loc.hash]);

  return (
    <>
      <a href="#main" className="skip" onClick={(e) => {
        e.preventDefault();
        document.getElementById('main')?.focus();
      }}>
        דלגו לתוכן
      </a>
      <header className="header">
        <div className="wrap header-row">
          <Brand />
          <nav className="nav" aria-label="הניווט הראשי">
            {atlas.editorial.families.map((f) => (
              <FamilyMenu key={f.id} family={f} />
            ))}
            <NavLink to="/data">נתונים ומקורות</NavLink>
          </nav>
          <div className="header-tools">
            <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="חיפוש" title="חיפוש (Ctrl+K או /)">
              <Icon name="search" />
            </button>
            <PerspectiveSwitcher />
            <HowToMenu onAgent={() => openOnboarding('agent')} />
            <button type="button" className="icon-btn" onClick={onLock} aria-label="יציאה ונעילה: האטלס יבקש את קוד הכניסה שוב" title="יציאה ונעילה: האטלס יבקש את קוד הכניסה שוב">
              <Icon name="lock" />
            </button>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
        {children}
      </main>
      <footer className="footer">
        <div className="wrap footer-row">
          <div className="credit">
            <strong>Justice Atlas · משרד המשפטים בנתונים</strong>
            <div>
              פותח ביחידת ה-CDO, משרד המשפטים. הנתונים מבוססים על {atlas.meta.cardsCount} כרטיסיות "הערכת מצב יחידה" ועל מסמך הידע המרכז. עדכון אחרון של הנתונים: {new Date(atlas.meta.builtAt).toLocaleDateString('he-IL')}.{' '}
              <Link to="/data">על הנתונים והמקורות</Link> · <a href={BASE + 'accessibility.html'}>הצהרת נגישות</a>
            </div>
          </div>
          <div className="footer-logos">
            <img src={BASE + 'brand/cdo.png'} alt="יחידת ה-CDO, משרד המשפטים" height={52} />
            <img src={BASE + 'brand/ariel-nevo-wordmark.png'} alt="Ariel Nevo" height={40} />
          </div>
        </div>
      </footer>
      {open && <SearchPalette onClose={() => setOpen(false)} />}
      <Onboarding />
    </>
  );
}

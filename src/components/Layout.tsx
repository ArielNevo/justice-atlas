import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { buildSearch, type Hit } from '../lib/search';
import { Icon } from './ui';
import AgentWidget from './AgentWidget';

const BASE = import.meta.env.BASE_URL;

/** הלשוניות הראשיות, וכל העדשות האנליטיות בתפריט "עדשות" */
export const PRIMARY = [
  { to: '/rights', label: 'הזכויות' },
  { to: '/overview', label: 'מבט־על' },
  { to: '/units', label: 'יחידות' },
  { to: '/people', label: 'אנשים' },
  { to: '/data-ai', label: 'נתונים ו-AI' },
];

export const LENSES = [
  { to: '/topics', label: 'נושאים', hint: 'מה המשרד עושה, לפי תחום' },
  { to: '/journeys', label: 'מסעות חיים', hint: 'רגעים בחיים שבהם פוגשים את המשרד' },
  { to: '/populations', label: 'אוכלוסיות', hint: 'למי השירותים מיועדים' },
  { to: '/activity', label: 'פעילות', hint: 'היקפים, תפוקות ומלאי' },
  { to: '/time', label: 'זמן', hint: 'מה השתנה ומה מתוכנן' },
  { to: '/value', label: 'ערך ציבורי', hint: 'איכות, נגישות ושירות' },
  { to: '/space', label: 'מרחב הצדק', hint: 'רשת הקשרים בין היחידות' },
  { to: '/data', label: 'נתונים ומקורות', hint: 'מאיפה כל מספר מגיע' },
];

function LensMenu() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const active = LENSES.some((l) => loc.pathname === l.to || (l.to === '/topics' && loc.pathname.startsWith('/topic/')) || (l.to === '/journeys' && loc.pathname.startsWith('/journey/')));
  useEffect(() => setOpen(false), [loc.pathname]);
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
    <div className="lens-menu" ref={ref}>
      <button type="button" className={active ? 'active' : undefined} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        עדשות <Icon name="chevron" />
      </button>
      {open && (
        <div className="lens-pop" role="menu">
          {LENSES.map((l) => (
            <NavLink key={l.to} to={l.to} role="menuitem">
              <b>{l.label}</b>
              <span>{l.hint}</span>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Justice Atlas, לדף הבית">
      <span className="brand-mark" aria-hidden />
      <span className="brand-text">
        <span className="brand-en">JUSTICE ATLAS</span>
        <span className="brand-he">משרד המשפטים בנתונים</span>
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
  const hits = useMemo(() => search(q, 12), [q, search]);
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
          placeholder="חפשו יחידה, שירות, נושא, מסע חיים או מונח…"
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
          {q.trim().length < 2 && <div className="result muted small">אפשר לחפש לפי שם, מילה מתוך תיאור שירות, או מונח. Enter פותח את התוצאה.</div>}
          {q.trim().length >= 2 && hits.length === 0 && <div className="result muted small">לא נמצאו תוצאות. נסו מילה אחרת או חלק ממנה.</div>}
          {hits.map((h, i) => (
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
              <span>
                <span className="tag" style={{ marginInlineEnd: 8 }}>
                  {h.type}
                </span>
                <b>{h.title}</b>
              </span>
              <span className="small muted clamp">{h.snippet ?? h.sub}</span>
            </a>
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
  const [agent, setAgent] = useState(false);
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
          <nav className="nav" aria-label="עדשות האטלס">
            {PRIMARY.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive || (l.to === '/units' && loc.pathname.startsWith('/unit/')) ? 'active' : undefined)}>
                {l.label}
              </NavLink>
            ))}
            <LensMenu />
          </nav>
          <div className="header-tools">
            <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="חיפוש (Ctrl+K)" title="חיפוש (Ctrl+K או /)">
              <Icon name="search" />
            </button>
            <button type="button" className="icon-btn" onClick={() => setAgent(true)} aria-label="הסבר קולי קצר על האטלס" title="הסבר קולי קצר על האטלס">
              <Icon name="mic" />
            </button>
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
              <Link to="/data">על הנתונים והמקורות</Link>
            </div>
          </div>
          <div className="footer-logos">
            <img src={BASE + 'brand/cdo.png'} alt="יחידת ה-CDO, משרד המשפטים" height={52} />
            <img src={BASE + 'brand/ariel-nevo-wordmark.png'} alt="Ariel Nevo" height={40} />
          </div>
        </div>
      </footer>
      {open && <SearchPalette onClose={() => setOpen(false)} />}
      {agent && <AgentWidget onClose={() => setAgent(false)} />}
    </>
  );
}

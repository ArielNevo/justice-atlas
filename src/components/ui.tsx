import DOMPurify from 'dompurify';
import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { downloadCSV, downloadPNG, type Cell } from '../lib/exporting';

/* ---------- אייקונים ---------- */

const PATHS: Record<string, string> = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.3-4.3',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  download: 'M12 4v11m0 0-4-4m4 4 4-4M5 20h14',
  share: 'M15 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5a1.5 1.5 0 1 0 0-.01',
  table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  arrow: 'M19 12H5m6-6-6 6 6 6',
  check: 'M5 12l5 5 9-10',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8.5v.5',
  close: 'M6 6l12 12M18 6 6 18',
  source: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  home: 'M3 11 12 4l9 7M5 10v10h14V10',
  play: 'M7 4.5v15l12.5-7.5z',
  pause: 'M8 5v14M16 5v14',
  volume: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M4 10v4h4l5 4V6L8 10zM17 9l5 5M22 9l-5 5',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
  landmark: 'M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14a6.5 6.5 0 0 1 3 6',
  flask: 'M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z',
  film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4',
  route: 'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  chevron: 'M6 9l6 6 6-6',
};

export function Icon({ name, title }: { name: keyof typeof PATHS | string; title?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}>
      {title && <title>{title}</title>}
      <path d={PATHS[name] ?? PATHS.info} />
    </svg>
  );
}

/* ---------- מבנה עמוד ---------- */

export function PageHead({ kicker, title, lede, children }: { kicker?: string; title: ReactNode; lede?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head fade-in">
      {kicker && <div className="kicker">{kicker}</div>}
      <h1>{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {children}
    </header>
  );
}

export function SectionHead({ id, title, sub, children }: { id?: string; title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="section-head" id={id}>
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ value, label, meta, accent = true }: { value: ReactNode; label: ReactNode; meta?: ReactNode; accent?: boolean }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {meta && <div className="stat-meta">{meta}</div>}
      {accent && <div className="stat-bar" />}
    </div>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SourceNote({ source, period, note }: { source: ReactNode; period?: ReactNode; note?: ReactNode }) {
  return (
    <div className="source-note">
      <strong>מקור:</strong> {source}
      {period && (
        <>
          <span aria-hidden>·</span> <strong>תקופה:</strong> {period}
        </>
      )}
      {note && (
        <>
          <span aria-hidden>·</span> {note}
        </>
      )}
    </div>
  );
}

export function HowToRead({ children, title = 'איך לקרוא את התרשים' }: { children: ReactNode; title?: string }) {
  return (
    <details className="howto">
      <summary>{title}</summary>
      {children}
    </details>
  );
}

export function Legend({ items }: { items: { label: string; color: string; shape?: 'dot' | 'square' | 'line' }[] }) {
  return (
    <div className="legend" aria-label="מקרא">
      {items.map((i) => (
        <span key={i.label}>
          <i style={{ background: i.color, borderRadius: i.shape === 'dot' ? '50%' : i.shape === 'line' ? 0 : 3, height: i.shape === 'line' ? 3 : 11 }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Rich({ html }: { html: string }) {
  const clean = DOMPurify.sanitize(html, { ALLOWED_ATTR: ['colspan', 'rowspan'] });
  return <div className="rich" dangerouslySetInnerHTML={{ __html: clean }} />;
}

/* ---------- שבבים ---------- */

export function UnitChip({ id, showGroup = true }: { id: string; showGroup?: boolean }) {
  const { unit, group } = useAtlas();
  const u = unit.get(id);
  if (!u) return null;
  return (
    <Link className="chip" to={'/unit/' + u.id} title={u.name}>
      {showGroup && <span className="dot" style={{ background: group.get(u.group)?.color }} />}
      {u.short}
    </Link>
  );
}

export function TopicChip({ id }: { id: string }) {
  const { topic, domain } = useAtlas();
  const t = topic.get(id);
  if (!t) return null;
  return (
    <Link className="chip" to={'/topic/' + t.id}>
      <span className="dot" style={{ background: domain.get(t.domain)?.color }} />
      {t.name}
    </Link>
  );
}

export function PopulationChip({ id }: { id: string }) {
  const { population } = useAtlas();
  const p = population.get(id);
  if (!p) return null;
  return (
    <Link className="chip" to={'/populations?p=' + p.id}>
      {p.name}
    </Link>
  );
}

export function ValueChip({ id }: { id: string }) {
  const { value } = useAtlas();
  const v = value.get(id);
  if (!v) return null;
  return (
    <Link className="chip" to={'/value?v=' + v.id}>
      {v.name}
    </Link>
  );
}

export const TASK_STATUS: Record<string, { cls: string; color: string; label: string }> = {
  מאושר: { cls: 'ok', color: '#2f8f5b', label: 'מאושר' },
  מותנה: { cls: 'warn', color: '#e0a526', label: 'מותנה' },
  'טרם נקבע': { cls: 'muted', color: '#a9b4bf', label: 'טרם נקבע' },
  'לא מאושר': { cls: 'bad', color: '#c4523a', label: 'לא מאושר' },
};

export function TaskStatus({ status }: { status: string }) {
  const s = TASK_STATUS[status] ?? { cls: 'muted', label: status || 'לא צוין' };
  return <span className={'tag ' + s.cls}>{s.label}</span>;
}

/* ---------- כלי עבודה לתצוגה ---------- */

export function ShareButton() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn small"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          window.prompt('העתיקו את הקישור:', window.location.href);
        }
      }}
      title="מעתיק קישור לתצוגה הנוכחית, כולל הבחירות שעשיתם"
    >
      <Icon name={done ? 'check' : 'share'} />
      {done ? 'הקישור הועתק' : 'שיתוף'}
    </button>
  );
}

export function VizActions({ target, name, title, source, csv }: { target: () => HTMLElement | null; name: string; title: string; source: string; csv?: () => Cell[][] }) {
  return (
    <div className="chips" style={{ gap: 8 }}>
      <ShareButton />
      <button type="button" className="btn small" onClick={() => downloadPNG(target(), name, title, source)} title="הורדת התרשים כתמונה">
        <Icon name="image" />
        PNG
      </button>
      {csv && (
        <button type="button" className="btn small" onClick={() => downloadCSV(csv(), name)} title="הורדת הנתונים שמאחורי התרשים">
          <Icon name="download" />
          CSV
        </button>
      )}
    </div>
  );
}

/* ---------- טולטיפ ---------- */

export interface TipState {
  x: number;
  y: number;
  content: ReactNode;
}

export function useTooltip() {
  const [tip, setTip] = useState<TipState | null>(null);
  const show = useCallback((e: { clientX: number; clientY: number }, content: ReactNode) => setTip({ x: e.clientX, y: e.clientY, content }), []);
  const hide = useCallback(() => setTip(null), []);
  const node = tip
    ? createPortal(
        <div
          className="tooltip"
          role="status"
          style={{
            left: Math.min(tip.x + 14, window.innerWidth - 310),
            top: tip.y + 16 + 120 > window.innerHeight ? tip.y - 110 : tip.y + 16,
          }}
        >
          {tip.content}
        </div>,
        document.body,
      )
    : null;
  return { show, hide, node };
}

/* ---------- מוני שלמות ---------- */

export function Meter({ value, max = 100, color = 'var(--blue)', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="bar-track" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className="bar-fill" style={{ width: pct + '%', background: color }} />
    </div>
  );
}

/* ---------- טקסט ארוך מקופל ---------- */

export function LongText({ text, limit = 900 }: { text: string; limit?: number }) {
  const [open, setOpen] = useState(false);
  if (text.length <= limit * 1.2) return <div className="prewrap">{text}</div>;
  const cut = text.lastIndexOf('\n', limit) > limit * 0.6 ? text.lastIndexOf('\n', limit) : text.lastIndexOf(' ', limit);
  return (
    <div>
      <div className="prewrap">{open ? text : text.slice(0, cut) + '…'}</div>
      <button type="button" className="btn small" style={{ marginTop: 10 }} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? 'קיצור הטקסט' : `הצגת הטקסט המלא (${Math.round(text.length / 100) / 10} אלף תווים)`}
      </button>
    </div>
  );
}

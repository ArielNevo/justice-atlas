// היכרות עם האטלס: מסך פתיחה בביקור הראשון, סרט קצר בחמישה פרקים, וסיור מודרך על הממשק עצמו.
// נפתח גם מ-?welcome=1, ?film=1, ?tour=1 ומהתפריט "איך משתמשים".
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { prefersReducedMotion } from '../lib/hooks';
import { ONBOARDING_EVENT, type OnboardingKind } from '../lib/onboarding';
import { P_ICON, usePerspective } from '../lib/perspective';
import { getItem, KEYS, setItem } from '../lib/storage';
import type { PerspectiveId } from '../lib/types';
import AgentWidget from './AgentWidget';
import { GLYPHS } from './Emblem';
import { Icon } from './ui';
import { useVault } from './Vault';

/* ---------- טקסט הפרקים: הכתוביות זהות לקריינות, והמספרים החיים מוצגים בתמונה ---------- */

const CHAPTERS = [
  { id: 'ch1', title: 'משרד המשפטים בנתונים', text: 'ברוכים הבאים לאטלס של משרד המשפטים. כאן תראו מה המשרד עושה, ממי הוא בנוי, ואיפה הוא פוגש אתכם. כל מספר באטלס מגיע מכרטיסיות היחידות, עם מקור.' },
  { id: 'ch2', title: 'ממה המשרד בנוי', text: 'המשרד בנוי מעשרות יחידות, שמאורגנות בקבוצות. לכל יחידה יש דף משלה: מה היא עושה, מי מוביל אותה, ובאיזה היקף היא פועלת.' },
  { id: 'ch3', title: 'איפה הוא פוגש אתכם', text: 'רוב האנשים לא יודעים איזו יחידה עוסקת במה. הם יודעים מה קורה להם: קונים דירה, מאבדים אדם קרוב, פותחים עסק. לכן האטלס מסדר את המשרד גם לפי הזכויות שהוא שומר, ולפי אירועי החיים.' },
  { id: 'ch4', title: 'מה הוא עושה', text: 'בצד של הביצוע תמצאו את היקפי השירות: כמה תיקים נפתחים ונסגרים, מה עבר לדיגיטל, ומה השתנה משנה לשנה. וכשנתון לא דווח, כתוב "לא דווח", ולא אפס.' },
  { id: 'ch5', title: 'מאיפה להתחיל', text: 'עכשיו בחרו מאיפה להתחיל: ממשלה והנהלה, עובדי המשרד, אזרחים, או חוקרים. כל נקודת מבט מציעה מסלול קצר של כמה תחנות. ובכל רגע אפשר לחפש, או לחזור לכאן מהתפריט "איך משתמשים".' },
];
// זמן קריאה לפרק כשהקריינות כבויה: כ-14 תווים בשנייה ועוד זמן להסתכל על התמונה
const readSeconds = (t: string) => Math.round(t.length / 14 + 4);
export const FILM_SECONDS = CHAPTERS.reduce((s, c) => s + readSeconds(c.text), 0);
const filmLabel = () => `כ-${Math.round(FILM_SECONDS / 10) * 10} שניות`;

/* ---------- דיאלוג משותף: מוקד, Esc, החזרת מוקד ---------- */

function Dialog({ label, onClose, className, children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll<HTMLElement>('button, a[href], video, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled'));
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) (e.preventDefault(), f[f.length - 1].focus());
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) (e.preventDefault(), f[0].focus());
      }
    };
    document.addEventListener('keydown', key);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', key);
      document.body.classList.remove('modal-open');
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="ob-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={'ob-dialog ' + (className ?? '')} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <button type="button" className="ob-close" onClick={onClose} aria-label="סגירה">
          <Icon name="close" />
        </button>
        {children}
      </div>
    </div>
  );
}

/* ---------- מסך הפתיחה ---------- */

function Welcome({ go, onClose }: { go: (k: OnboardingKind) => void; onClose: () => void }) {
  const { atlas } = useAtlas();
  const t = atlas.totals;
  return (
    <Dialog label="ברוכים הבאים ל-Justice Atlas" onClose={onClose} className="ob-welcome">
      <div className="kicker">ברוכים הבאים</div>
      <h2>משרד המשפטים בנתונים</h2>
      <p className="ob-lead">
        {fmt(t.units, 0)} יחידות, {fmt(t.staffActual, 0)} עובדים בפועל ו-{fmt(t.services, 0)} שירותים, במקום אחד. איך תרצו להתחיל?
      </p>
      <div className="ob-choices">
        <button type="button" className="ob-choice primary" onClick={() => go('film')}>
          <Icon name="film" />
          <span>
            <b>צפו בסרט ({filmLabel()})</b>
            <span>חמישה פרקים קצרים, עם כתוביות ומספרים מהנתונים</span>
          </span>
        </button>
        <button type="button" className="ob-choice" onClick={() => go('tour')}>
          <Icon name="route" />
          <span>
            <b>סיור מודרך באתר (כדקה)</b>
            <span>תחנות קצרות על המסך עצמו: איפה כל דבר נמצא</span>
          </span>
        </button>
        <button type="button" className="ob-choice" onClick={onClose}>
          <Icon name="arrow" />
          <span>
            <b>דלגו ישר לאטלס</b>
            <span>אפשר לחזור לכאן בכל רגע מהתפריט "איך משתמשים"</span>
          </span>
        </button>
      </div>
      <button type="button" className="link-btn ob-agent" onClick={() => go('agent')}>
        <Icon name="mic" /> או: סרטון קצר של ד״ר אריאל נבו, איך מתמצאים באתר (אווטאר מונפש בבינה מלאכותית)
      </button>
    </Dialog>
  );
}

/* ---------- הסרט ---------- */

function useFilmData() {
  const { atlas } = useAtlas();
  return useMemo(() => {
    const t = atlas.totals;
    const groups = atlas.groups.map((g) => {
      const us = atlas.units.filter((u) => u.group === g.id);
      return { g, units: us.length, staff: us.reduce((s, u) => s + (u.staff.actual ?? 0), 0) };
    });
    const services = atlas.units.flatMap((u) => u.services.map((s) => ({ s, u })));
    const top = services
      .map(({ s, u }) => ({ s, u, v: s.metrics.opened?.['2025']?.v ?? null }))
      .filter((x) => x.v != null)
      .sort((a, b) => b.v! - a.v!)
      .slice(0, 3);
    const digital = services.filter(({ s }) => s.metrics.digital?.['2025']?.v === 100).length;
    const notReported = services.filter(({ s }) => !s.hasData).length;
    return { t, groups, top, digital, notReported, rights: atlas.story.rights, journeys: atlas.journeys };
  }, [atlas]);
}

function ChapterVisual({ i, onPick }: { i: number; onPick: (p: PerspectiveId) => void }) {
  const d = useFilmData();
  const { atlas } = useAtlas();
  if (i === 0)
    return (
      <div className="fv-stats">
        <div>
          <b>{fmt(d.t.units, 0)}</b>
          <span>יחידות</span>
        </div>
        <div>
          <b>{fmt(d.t.staffActual, 0)}</b>
          <span>
            עובדים בפועל
            <br />
            <small>
              ב-{d.t.staffActualUnits} מתוך {d.t.units} יחידות
            </small>
          </span>
        </div>
        <div>
          <b>{fmt(d.t.services, 0)}</b>
          <span>שירותים מתועדים</span>
        </div>
      </div>
    );
  if (i === 1) {
    const max = Math.max(...d.groups.map((g) => g.staff));
    return (
      <ul className="fv-groups">
        {d.groups.map(({ g, units, staff }) => (
          <li key={g.id}>
            <span className="fvg-name">{g.name}</span>
            <span className="fvg-bar" style={{ width: `${(staff / max) * 100}%`, background: g.color }} />
            <span className="fvg-n">
              {units} יחידות · {fmt(staff, 0)} עובדים
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (i === 2)
    return (
      <div className="fv-rights">
        <div className="fvr-dots" aria-hidden>
          {d.rights.map((r) => (
            <span key={r.id} style={{ background: r.color }} title={r.name}>
              <svg viewBox="0 0 22 22" width="22" height="22">
                <path d={GLYPHS[r.glyph]} fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          ))}
        </div>
        <p>
          <b>{d.rights.length}</b> זכויות · <b>{d.journeys.length}</b> מסעות חיים
        </p>
        <p className="small">{d.journeys.slice(0, 4).map((j) => j.name).join(' · ')} ועוד</p>
      </div>
    );
  if (i === 3)
    return (
      <div className="fv-activity">
        <ol>
          {d.top.map(({ s, u, v }) => (
            <li key={s.id}>
              <b>{fmt(v!, 0)}</b>
              <span>
                {s.name}
                <small>{u.short} · נפתחו ב-2025</small>
              </span>
            </li>
          ))}
        </ol>
        <p className="small">
          {d.digital} שירותים פועלים במלואם בדיגיטל. ב-{d.notReported} שירותים לא דווחו נתוני היקף, והם מסומנים "לא דווח".
        </p>
      </div>
    );
  return (
    <div className="fv-persp">
      {atlas.editorial.perspectives.map((p) => (
        <button key={p.id} type="button" onClick={() => onPick(p.id)}>
          <Icon name={P_ICON[p.id]} />
          <b>{p.name}</b>
          <span>{p.question}</span>
        </button>
      ))}
    </div>
  );
}

function Film({ onClose, onPick }: { onClose: () => void; onPick: (p: PerspectiveId) => void }) {
  const reduced = prefersReducedMotion();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [voice, setVoice] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const ch = CHAPTERS[i];
  const audio = useVault(voice ? `film/${ch.id}.mp3` : null);
  const last = i === CHAPTERS.length - 1;
  const dur = readSeconds(ch.text);

  const goTo = useCallback((n: number) => {
    setI(Math.max(0, Math.min(CHAPTERS.length - 1, n)));
    setElapsed(0);
  }, []);

  // התקדמות אוטומטית בלי קריינות: לפי זמן הקריאה של הפרק
  useEffect(() => {
    if (!playing || voice || last) return;
    const t = setInterval(() => setElapsed((e) => e + 0.25), 250);
    return () => clearInterval(t);
  }, [playing, voice, last, i]);
  useEffect(() => {
    if (!voice && elapsed >= dur && !last) goTo(i + 1);
  }, [elapsed, dur, voice, last, i, goTo]);

  // עם קריינות: הפרק מתקדם כשהקריינות נגמרת
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !audio) return;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [audio, playing, i]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.key === 'ArrowLeft') goTo(i + 1);
      else if (e.key === 'ArrowRight') goTo(i - 1);
      else if (e.key === ' ') (e.preventDefault(), setPlaying((p) => !p));
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [i, goTo]);

  return (
    <Dialog label="סרט היכרות עם האטלס" onClose={onClose} className={'ob-film' + (reduced ? ' still' : '')}>
      <div className="film-stage" key={i}>
        <div className="film-kicker">
          פרק {i + 1} מתוך {CHAPTERS.length}
        </div>
        <h2>{ch.title}</h2>
        <div className="film-visual">
          <ChapterVisual i={i} onPick={onPick} />
        </div>
      </div>
      <p className="film-caption" aria-live={playing ? 'off' : 'polite'}>
        {ch.text}
      </p>
      {audio && <audio ref={audioRef} src={audio} onEnded={() => (last ? setPlaying(false) : setTimeout(() => goTo(i + 1), 700))} />}
      <div className="film-progress" aria-hidden>
        <span style={{ width: voice || last ? '0%' : `${Math.min(100, (elapsed / dur) * 100)}%` }} />
      </div>
      <div className="film-controls">
        <button type="button" className="btn small" onClick={() => goTo(i - 1)} disabled={i === 0} aria-label="הפרק הקודם">
          הקודם
        </button>
        {!last && (
          <button type="button" className="btn small" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'השהיה' : 'המשך ניגון'}>
            <Icon name={playing ? 'pause' : 'play'} /> {playing ? 'השהיה' : 'ניגון'}
          </button>
        )}
        <div className="film-dots" role="group" aria-label="פרקים">
          {CHAPTERS.map((c, n) => (
            <button key={c.id} type="button" className={n === i ? 'on' : n < i ? 'done' : undefined} onClick={() => goTo(n)} aria-label={`פרק ${n + 1}: ${c.title}`} aria-current={n === i ? 'step' : undefined} />
          ))}
        </div>
        <button type="button" className={'btn small' + (voice ? ' on' : '')} onClick={() => setVoice((v) => !v)} aria-pressed={voice} title="קריינות בקול משובט של ד״ר אריאל נבו, שנוצר בבינה מלאכותית">
          <Icon name={voice ? 'volume' : 'mute'} /> קריינות
        </button>
        {!last ? (
          <button type="button" className="btn small primary" onClick={() => goTo(i + 1)} aria-label="הפרק הבא">
            הבא
          </button>
        ) : (
          <button type="button" className="btn small" onClick={onClose}>
            סיום
          </button>
        )}
      </div>
      {voice && <p className="film-note small muted">הקריינות: קול משובט של ד״ר אריאל נבו, שנוצר בבינה מלאכותית. הכתוביות תמיד מוצגות.</p>}
      {reduced && <p className="film-note small muted">התנועה מצומצמת לפי הגדרות המכשיר. דפדפו בין הפרקים בכפתורים או בחצים.</p>}
    </Dialog>
  );
}

/* ---------- הסיור המודרך ---------- */

interface Step {
  sel: string;
  title: string;
  text: string;
}

function useTourSteps(): Step[] {
  const { atlas } = useAtlas();
  return useMemo(
    () => [
      { sel: '.nav', title: 'שלוש דרכים להסתכל', text: `${atlas.editorial.families.map((f) => f.name).join(', ')}. כל פריט בתפריט מוצג כשאלה, ומתחתיה שם הדף.` },
      { sel: '.nav a[href="#/data"]', title: 'נתונים ומקורות', text: 'מאיפה כל מספר, מה חסר, הורדות CSV ומילון מונחים.' },
      { sel: '.persp-btn', title: 'נקודת מבט', text: 'בחרו מי אתם. האטלס יציע מסלול קצר ויבליט את מה שחשוב לכם. אפשר להחליף בכל רגע.' },
      { sel: '.header-tools [aria-label="חיפוש"]', title: 'חיפוש', text: 'יחידה, אדם, שירות או מילה מהיומיום, כמו "טאבו" או "ירושה". מקלדת: / או Ctrl+K.' },
      { sel: '.hero-rights', title: 'הזכויות', text: `${atlas.story.rights.length} זכויות שהמשרד שומר עליהן. לחצו על ציור כדי לראות מה הזכות מבטיחה ומי שומר עליה.` },
      { sel: '#perspectives', title: 'מסלולים מוכנים', text: 'לכל נקודת מבט יש מסלול של כמה תחנות. בכל דף בדרך יופיע "תחנה X מתוך Y" והתחנה הבאה.' },
      { sel: '.howto-menu', title: 'איך משתמשים', text: 'כאן תמיד אפשר לחזור לסרט, לסיור, להסבר הקולי ולמסך הפתיחה.' },
    ],
    [atlas],
  );
}

function Tour({ onClose }: { onClose: () => void }) {
  const all = useTourSteps();
  const [steps, setSteps] = useState<Step[]>([]);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();

  // רק תחנות שהיעד שלהן קיים ונראה במסך הנוכחי
  useEffect(() => {
    const t = setTimeout(() => setSteps(all.filter((s) => {
      const el = document.querySelector<HTMLElement>(s.sel);
      return el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    })), 350);
    return () => clearTimeout(t);
  }, [all]);

  const step = steps[i];
  const measure = useCallback(() => {
    const el = step && document.querySelector<HTMLElement>(step.sel);
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    if (!step) return;
    const el = document.querySelector<HTMLElement>(step.sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight - 220) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    const t = setTimeout(measure, reduced ? 0 : 420);
    measure();
    return () => clearTimeout(t);
  }, [step, measure, reduced]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  useEffect(() => {
    boxRef.current?.focus();
  }, [i, steps.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') setI((n) => Math.min(n + 1, steps.length - 1));
      else if (e.key === 'ArrowRight') setI((n) => Math.max(n - 1, 0));
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [steps.length, onClose]);

  if (!steps.length) return null;
  const mobile = window.innerWidth < 640;
  const pad = 6;
  const below = rect ? rect.bottom + 230 < window.innerHeight : true;
  const style: React.CSSProperties =
    mobile || !rect
      ? {}
      : {
          top: below ? rect.bottom + 14 : undefined,
          bottom: below ? undefined : window.innerHeight - rect.top + 14,
          left: Math.max(12, Math.min(window.innerWidth - 372, rect.left + rect.width / 2 - 180)),
        };
  const last = i === steps.length - 1;
  return (
    <div className="tour-layer">
      {rect && (
        <div
          className="tour-ring"
          aria-hidden
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: Math.min(rect.height + pad * 2, window.innerHeight * 0.7) }}
        />
      )}
      <div ref={boxRef} className={'tour-box' + (mobile ? ' sheet' : '')} style={style} role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1}>
        <div className="tour-head">
          <span className="small muted">
            תחנה {i + 1} מתוך {steps.length}
          </span>
          <button type="button" className="ob-close inline" onClick={onClose} aria-label="יציאה מהסיור">
            <Icon name="close" />
          </button>
        </div>
        <h3 id="tour-title">{step.title}</h3>
        <p id="tour-text">{step.text}</p>
        <div className="tour-actions">
          <button type="button" className="btn small" onClick={() => setI(i - 1)} disabled={i === 0}>
            הקודם
          </button>
          <button type="button" className="btn small primary" onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? 'סיום' : 'הבא'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- המנהל: מה פתוח עכשיו ---------- */

export default function Onboarding() {
  const [kind, setKind] = useState<OnboardingKind | null>(null);
  const loc = useLocation();
  const navigate = useNavigate();
  const { set } = usePerspective();
  const { atlas } = useAtlas();

  const open = useCallback(
    (k: OnboardingKind) => {
      if (k === 'tour' && loc.pathname !== '/') {
        navigate('/');
        setKind(null);
        setTimeout(() => setKind('tour'), 500);
        return;
      }
      setKind(k);
    },
    [loc.pathname, navigate],
  );

  // ביקור ראשון, או פרמטר בכתובת
  const first = useRef(true);
  useEffect(() => {
    // פרמטר לפני ה-# (?tour=1#/) נקרא רק בטעינה הראשונה, כדי שלא ייפתח שוב בכל מעבר עמוד
    const q = new URLSearchParams(loc.search || (first.current ? window.location.search : ''));
    const asked = (['tour', 'film', 'welcome'] as const).find((k) => q.get(k) === '1');
    if (asked) {
      open(asked);
    } else if (first.current && !getItem(KEYS.tourSeen)) {
      setKind('welcome');
    }
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.search]);

  useEffect(() => {
    const h = (e: Event) => open((e as CustomEvent<OnboardingKind>).detail);
    window.addEventListener(ONBOARDING_EVENT, h);
    return () => window.removeEventListener(ONBOARDING_EVENT, h);
  }, [open]);

  const close = useCallback(() => {
    setItem(KEYS.tourSeen, '1');
    setKind(null);
  }, []);

  if (kind === 'welcome') return <Welcome go={(k) => (setItem(KEYS.tourSeen, '1'), open(k))} onClose={close} />;
  if (kind === 'film')
    return (
      <Film
        onClose={close}
        onPick={(p) => {
          set(p);
          close();
          navigate(atlas.editorial.perspectives.find((x) => x.id === p)!.route[0].to);
        }}
      />
    );
  if (kind === 'tour') return <Tour onClose={close} />;
  if (kind === 'agent') return <AgentWidget onClose={close} />;
  return null;
}

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { rememberCode, storedCode, unlock, WrongCodeError, forgetCode } from '../lib/crypto';
import type { Atlas } from '../lib/types';

const BASE = import.meta.env.BASE_URL;

/** קונסטלציה דקורטיבית (לא נתונים: הנתונים עדיין נעולים בשלב הזה) */
function Constellation() {
  const pts = useMemo(() => {
    let s = 11;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const colors = ['#74B4E8', '#F4BF36', '#319C9B', '#E88D54', '#8C6BB1', '#FFFFFF'];
    return Array.from({ length: 64 }, (_, i) => ({ x: r() * 100, y: r() * 100, r: 0.25 + r() * 0.9, c: colors[i % colors.length], d: r() * 6 }));
  }, []);
  const lines = useMemo(() => {
    const out: [number, number][] = [];
    pts.forEach((p, i) =>
      pts.forEach((q, j) => {
        if (j > i && Math.hypot(p.x - q.x, p.y - q.y) < 15) out.push([i, j]);
      }),
    );
    return out;
  }, [pts]);
  return (
    <svg className="bg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {lines.map(([a, b], i) => (
        <line key={i} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} stroke="rgba(255,255,255,0.13)" strokeWidth={0.12} />
      ))}
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c} opacity={0.75}>
          <animate attributeName="opacity" values="0.35;0.9;0.35" dur={`${5 + p.d}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  );
}

export default function Gate({ onUnlock }: { onUnlock: (a: Atlas) => void }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [checking, setChecking] = useState(!!storedCode());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = storedCode();
    if (!saved) return;
    unlock(saved)
      .then(onUnlock)
      .catch(() => {
        forgetCode();
        setChecking(false);
      });
  }, [onUnlock]);

  useEffect(() => {
    if (!checking) inputRef.current?.focus();
    document.title = 'כניסה | Justice Atlas';
  }, [checking]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) {
      setError('הקלידו את קוד הכניסה');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const atlas = await unlock(code);
      rememberCode(code);
      onUnlock(atlas);
    } catch (err) {
      setError(err instanceof WrongCodeError ? 'הקוד לא נכון. בדקו את האותיות והמספרים ונסו שוב.' : 'לא הצלחנו לטעון את הנתונים. בדקו את החיבור ונסו שוב.');
      setShake(true);
      setTimeout(() => setShake(false), 400);
      setBusy(false);
    }
  }

  if (checking)
    return (
      <div className="loading" aria-live="polite">
        <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
          <div className="spinner" />
          פותחים את האטלס…
        </div>
      </div>
    );

  return (
    <main className="gate">
      <section className="gate-art" aria-hidden>
        <img className="gate-paint" src={`${import.meta.env.BASE_URL}art/scenes/entrance.webp`} srcSet={`${import.meta.env.BASE_URL}art/scenes/entrance-960.webp 960w, ${import.meta.env.BASE_URL}art/scenes/entrance.webp 1672w`} sizes="(max-width: 900px) 100vw, 50vw" fetchPriority="high" alt="" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <Constellation />
        <div className="gate-en">JUSTICE ATLAS</div>
        <div>
          <div className="gate-title">
            משרד המשפטים
            <br />
            בנתונים
          </div>
          <p style={{ maxWidth: 460, color: 'rgba(255,255,255,0.8)', fontSize: '1.1rem', marginTop: 18 }}>יחידות, שירותים, נושאים ומסעות חיים. מפה אחת של העשייה המשפטית בישראל, מתוך כרטיסיות היחידות.</p>
        </div>
        <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.55)' }}>יחידות · נושאים · מסעות חיים · זכויות</div>
      </section>

      <section className="gate-form">
        <div>
          <div className="kicker">כניסה מאובטחת</div>
          <h1 style={{ fontSize: '2rem', marginTop: 8 }}>הזינו קוד כניסה</h1>
          <p className="muted" style={{ marginTop: 10 }}>
            האטלס מיועד לעובדי משרד המשפטים ולשותפים מורשים. הנתונים שמורים באתר בצורה מוצפנת ונפתחים רק עם הקוד.
          </p>
        </div>
        <form onSubmit={submit} className={shake ? 'shake' : undefined} noValidate>
          <label htmlFor="code" className="sr-only">
            קוד כניסה
          </label>
          <input
            id="code"
            ref={inputRef}
            className="gate-input"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="JA-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-invalid={!!error}
            aria-describedby="code-error"
          />
          <button className="btn dark" type="submit" disabled={busy} style={{ justifyContent: 'center', padding: '13px 16px', fontSize: '1.05rem' }}>
            {busy ? 'פותחים…' : 'כניסה לאטלס'}
          </button>
          <div id="code-error" className="gate-error" role="alert">
            {error}
          </div>
        </form>
        <p className="small muted" style={{ margin: 0 }}>
          אין לכם קוד? פנו ליחידת ה-CDO במשרד המשפטים. <a href={BASE + 'accessibility.html'}>הצהרת נגישות</a>
        </p>
        <div className="gate-logos">
          <img src={BASE + 'brand/cdo.png'} alt="יחידת ה-CDO, משרד המשפטים" height={56} />
          <img src={BASE + 'brand/ariel-nevo-wordmark.png'} alt="Ariel Nevo" height={46} />
        </div>
      </section>
    </main>
  );
}

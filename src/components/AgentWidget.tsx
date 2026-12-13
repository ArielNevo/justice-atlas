import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Icon } from './ui';
import { useVault } from './Vault';

const BASE = import.meta.env.BASE_URL;

type Cue = { start: number; end: number; text: string };

const SUGGESTIONS = [
  { to: '/units', label: 'יחידות' },
  { to: '/people', label: 'אנשים' },
  { to: '/journeys', label: 'מסעות חיים' },
  { to: '/rights', label: 'סיפור הזכויות' },
];

/** סרטון ההתמצאות: אריאל מראה את מסכי האתר, עם כתוביות והצעות לאן ללכת.
 *  נפתח מהבוט בדף הפתיחה, מתפריט "איך משתמשים" או ממסך הפתיחה. אין השמעה אוטומטית. */
export default function AgentWidget({ onClose }: { onClose?: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [cues, setCues] = useState<Cue[]>([]);
  const [videoOk, setVideoOk] = useState(true);
  const media = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    fetch(`${BASE}agent/cues.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setCues)
      .catch(() => setCues([]));
    // המוקד נכנס לחלון, ובסגירה חוזר לכפתור שפתח אותו
    const from = document.activeElement as HTMLElement | null;
    main.current?.focus({ preventScroll: true });
    return () => {
      window.dispatchEvent(new Event('atlas:agent-closed'));
      from?.focus?.({ preventScroll: true });
    };
  }, []);

  const toggle = () => {
    const el = media.current;
    if (el) el.paused ? void el.play() : el.pause();
  };
  const close = () => {
    media.current?.pause();
    onClose?.();
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !panel.current) return;
      const els = [...panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), a, input')];
      const edge = e.shiftKey ? els[0] : els[els.length - 1];
      if (document.activeElement !== edge && panel.current.contains(document.activeElement)) return;
      e.preventDefault();
      (e.shiftKey ? els[els.length - 1] : els[0]).focus();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const cue = cues.find((c) => t >= c.start && t < c.end);
  const poster = useVault('agent/poster.webp') ?? undefined;
  const video = useVault(videoOk ? 'agent/ariel-agent.mp4' : null);
  const audio = useVault(!videoOk || video === null ? 'agent/narration.mp3' : null);
  const common = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => setT(e.currentTarget.currentTime),
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => setDur(e.currentTarget.duration),
    muted,
    preload: 'metadata' as const,
  };
  const ended = dur > 0 && t >= dur - 0.2;

  return createPortal(
    <div className="agent-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="agent-panel" ref={panel} role="dialog" aria-modal="true" aria-labelledby="agent-title">
        <div className="agent-head">
          <h2 id="agent-title">איך מתמצאים באתר</h2>
          <span className="agent-label">אווטאר מונפש בבינה מלאכותית</span>
          <button type="button" className="agent-close" onClick={close} aria-label="סגירת הסרטון">
            <Icon name="close" />
          </button>
        </div>
        <div className="agent-stage">
          {videoOk && typeof video === 'string' ? (
            <video
              ref={(el) => {
                media.current = el;
              }}
              src={video}
              poster={poster}
              playsInline
              onError={() => setVideoOk(false)}
              onClick={toggle}
              {...common}
            >
              <track kind="captions" srcLang="he" label="עברית" src={`${BASE}agent/captions.vtt`} />
            </video>
          ) : (
            <>
              {poster && <img src={poster} alt="" />}
              {typeof audio === 'string' && (
                <audio
                  ref={(el) => {
                    media.current = el;
                  }}
                  src={audio}
                  {...common}
                />
              )}
            </>
          )}
        </div>
        <p className="agent-caption">
          {cue ? cue.text : ended ? 'רוצים לראות שוב? לחצו על "השמעה".' : t > 0 ? '' : 'לחצו על "השמעה". הסרטון נמשך פחות מדקה.'}
        </p>
        <div className="agent-body">
          <div className="agent-controls">
            <button type="button" className="main" ref={main} onClick={toggle}>
              <Icon name={playing ? 'pause' : 'play'} /> {playing ? 'השהיה' : t > 0 && !ended ? 'המשך' : 'השמעה'}
            </button>
            <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'הפעלת קול' : 'השתקה'}>
              <Icon name={muted ? 'mute' : 'volume'} />
            </button>
            <input
              type="range"
              className="agent-seek"
              aria-label="מיקום בסרטון"
              min={0}
              max={dur || 1}
              step={0.1}
              value={t}
              aria-valuetext={`${Math.round(t)} שניות מתוך ${Math.round(dur)}`}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (media.current) media.current.currentTime = v;
                setT(v);
              }}
            />
          </div>
          <nav className="agent-chips" aria-label="לאן ממשיכים מכאן">
            {SUGGESTIONS.map((s) => (
              <Link key={s.to} to={s.to} onClick={close}>
                {s.label}
              </Link>
            ))}
          </nav>
          <p className="agent-note">הקול והתנועה נוצרו בבינה מלאכותית מתוך הקלטה ותמונה של ד״ר אריאל נבו, באישורו. התוכן נכתב עבור האטלס.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

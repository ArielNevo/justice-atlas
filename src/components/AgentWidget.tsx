import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import { Icon } from './ui';
import { useVault } from './Vault';

const BASE = import.meta.env.BASE_URL;

type Cue = { start: number; end: number; text: string };

const SUGGESTIONS = [
  { to: '/rights', label: 'סיפור הזכויות' },
  { to: '/rights#map', label: 'מפת המשרד בזום' },
  { to: '/people', label: 'האנשים' },
  { to: '/data-ai', label: 'נתונים ובינה מלאכותית' },
];

/** "סוכן" קולי: אריאל מציג את האטלס בסרטון קצר, עם כתוביות, טבעת שמגיבה לקול והצעות לאן ללכת.
 *  נפתח מתפריט "איך משתמשים" או ממסך הפתיחה. אין כפתור צף, ואין השמעה אוטומטית. */
export default function AgentWidget({ onClose, embedded = false }: { onClose?: () => void; embedded?: boolean }) {
  const idx = useAtlas();
  const ariel = idx.atlas.story.managers.find((m) => m.orgId === 'cdo');
  const open = true;
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [cues, setCues] = useState<Cue[]>([]);
  const [videoOk, setVideoOk] = useState(true);
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const audioCtx = useRef<{ ctx: AudioContext; an: AnalyserNode } | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    if (!open || cues.length) return;
    fetch(`${BASE}agent/cues.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((c: Cue[]) => setCues(c))
      .catch(() => setCues([]));
  }, [open, cues.length]);

  // טבעת שמגיבה לעוצמת הקול
  const startMeter = () => {
    const el = mediaRef.current;
    if (!el) return;
    try {
      if (!audioCtx.current) {
        const ctx = new AudioContext();
        const src = ctx.createMediaElementSource(el);
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        an.connect(ctx.destination);
        audioCtx.current = { ctx, an };
      }
      void audioCtx.current.ctx.resume();
    } catch {
      return;
    }
    const buf = new Uint8Array(audioCtx.current!.an.frequencyBinCount);
    const tick = () => {
      audioCtx.current!.an.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += ((v - 128) / 128) ** 2;
      const lvl = Math.min(1, Math.sqrt(sum / buf.length) * 4);
      ringRef.current?.style.setProperty('--lvl', lvl.toFixed(3));
      raf.current = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(raf.current);
    tick();
  };

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      window.dispatchEvent(new Event('atlas:agent-closed'));
    },
    [],
  );

  const toggle = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      startMeter();
    } else el.pause();
  };

  const close = () => {
    mediaRef.current?.pause();
    onClose?.();
  };
  useEffect(() => {
    if (embedded) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });

  const cue = cues.find((c) => t >= c.start && t < c.end);
  const common = {
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => {
      setPlaying(false);
      ringRef.current?.style.setProperty('--lvl', '0');
    },
    onTimeUpdate: (e: React.SyntheticEvent<HTMLMediaElement>) => setT(e.currentTarget.currentTime),
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLMediaElement>) => setDur(e.currentTarget.duration),
    muted,
    preload: 'metadata' as const,
    crossOrigin: 'anonymous' as const,
  };
  const poster = useVault(ariel?.portrait) ?? undefined;
  const video = useVault(open && videoOk ? 'agent/ariel-agent.mp4' : null);
  const useAudio = open && (!videoOk || video === null);
  const audio = useVault(useAudio ? 'agent/narration.mp3' : null);

  return (
    <div className={embedded ? 'agent-panel embedded' : 'agent-panel'} role={embedded ? 'region' : 'dialog'} aria-label="הסבר קולי על האטלס, בקולו של ד״ר אריאל נבו">
      <div className="agent-stage">
        {videoOk && typeof video === 'string' ? (
          <video
            ref={(el) => {
              mediaRef.current = el;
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
            {poster && <img src={poster} alt="ד״ר אריאל נבו, מנהל נתונים ובינה מלאכותית במשרד המשפטים (דיוקן מצויר)" />}
            {typeof audio === 'string' && <audio
              ref={(el) => {
                mediaRef.current = el;
              }}
              src={audio}
              {...common}
            />}
          </>
        )}
        <div className="agent-ring" ref={ringRef} aria-hidden />
        <span className="agent-label">אווטאר מונפש בבינה מלאכותית</span>
        {onClose && (
          <button type="button" className="agent-close" onClick={close} aria-label="סגירת ההסבר הקולי">
            <Icon name="close" />
          </button>
        )}
        {(cue || !playing) && (
          <div className="agent-caption" aria-live="polite">
            {cue ? cue.text : t > 0 ? 'רוצים לשמוע שוב? לחצו על "השמעה".' : 'שלום! לחצו על "השמעה" ואספר בדקה מה יש כאן ואיך כדאי להתחיל.'}
          </div>
        )}
      </div>
      <div className="agent-body">
        <div className="agent-controls">
          <button type="button" className="main" onClick={toggle}>
            <Icon name={playing ? 'pause' : 'play'} /> {playing ? 'השהיה' : t > 0 && t < dur - 0.2 ? 'המשך' : 'השמעה'}
          </button>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'הפעלת קול' : 'השתקה'}>
            <Icon name={muted ? 'mute' : 'volume'} />
          </button>
          <div className="agent-progress" aria-hidden>
            <i style={{ width: dur ? `${(t / dur) * 100}%` : 0 }} />
          </div>
        </div>
        <div className="agent-chips">
          {SUGGESTIONS.map((s) => (
            <Link key={s.to} to={s.to} onClick={close}>
              {s.label}
            </Link>
          ))}
        </div>
        <div className="agent-note">
          הקול והתנועה נוצרו בבינה מלאכותית מתוך הקלטה ותמונה של ד״ר אריאל נבו, באישורו. התוכן נכתב עבור האטלס.
        </div>
      </div>
    </div>
  );
}

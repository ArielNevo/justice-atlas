import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import Art from './Art';
import { Glyph } from './Emblem';
import { Icon } from './ui';

/** הזכויות כגלריה מצוירת: לחיצה על ציור פותחת את ההבטחה, את הדרך לקיים אותה ואת היחידות ששומרות עליה */
export default function RightsGallery() {
  const idx = useAtlas();
  const rights = idx.atlas.story.rights;
  const [open, setOpen] = useState<string | null>(null);
  const last = useRef<string | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());

  // המוקד עובר לפרטים, ובחזרה לציור שממנו יצאנו
  useEffect(() => {
    if (open && !last.current) back.current?.focus({ preventScroll: true });
    if (!open && last.current) tiles.current.get(last.current)?.focus({ preventScroll: true });
    last.current = open;
  }, [open]);

  const i = rights.findIndex((r) => r.id === open);
  const r = rights[i];
  const step = (d: number) => setOpen(rights[(i + d + rights.length) % rights.length].id);

  return (
    <div className="rg" onKeyDown={(e) => e.key === 'Escape' && open && setOpen(null)}>
      <div className="rg-head">
        <h2>{rights.length} זכויות שהמשרד שומר עליהן</h2>
        <p>{r ? `${r.name} · ${i + 1} מתוך ${rights.length}` : 'לחצו על ציור כדי לראות מה הזכות מבטיחה לכם, ומי שומר עליה.'}</p>
      </div>
      {!r && (
        <ul className="rg-grid">
          {rights.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                className="rg-tile"
                style={{ ['--rc' as string]: x.color }}
                onClick={() => setOpen(x.id)}
                ref={(el) => {
                  if (el) tiles.current.set(x.id, el);
                }}
              >
                <Art name={`rights/thumb/${x.id}`} alt="" eager />
                <span className="rg-name">
                  <span className="rg-dot" aria-hidden><Glyph name={x.glyph} size={15} color="#fff" width={2} /></span>
                  {x.short}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {r && (
        <div className="rg-detail" style={{ ['--rc' as string]: r.color }} key={r.id}>
          <div className="rg-art">
            <Art name={`rights/${r.id}`} alt="" eager />
          </div>
          <div className="rg-text" aria-live="polite">
            <h3>{r.name}</h3>
            <p className="rg-promise">{r.promise}</p>
            <p className="small"><b>איך המשרד שומר עליה:</b> {r.how}</p>
            <p className="small rg-who"><b>מי שומר עליה:</b></p>
            <ul className="rg-units">
              {(idx.unitsByRight.get(r.id) ?? []).map((u) => (
                <li key={u.id}><Link to={'/unit/' + u.id}>{u.short}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <div className="rg-foot">
        {r ? (
          <>
            <button type="button" className="btn small" ref={back} onClick={() => setOpen(null)}>
              <Icon name="table" /> כל הזכויות
            </button>
            <span className="rg-step">
              <button type="button" className="btn small" onClick={() => step(-1)}>הקודמת</button>
              <button type="button" className="btn small" onClick={() => step(1)}>הבאה</button>
            </span>
          </>
        ) : (
          <Link to="/rights">לסיפור המלא ולגלגל הזכויות</Link>
        )}
      </div>
    </div>
  );
}

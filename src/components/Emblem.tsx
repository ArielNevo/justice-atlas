import { useId } from 'react';
import { useAtlas } from '../lib/data';
import type { Unit } from '../lib/types';

/** סמלים בקו אחיד, 24×24, לשפת הלוגואים של היחידות, הזכויות וכיווני הפעולה */
export const GLYPHS: Record<string, string> = {
  key: 'M18.5 9a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z M12.6 11.4 4 20 M6.5 17.5l2 2 M9 15l2 2',
  feather: 'M20 4C13 4 7 8 6 17l-2 3 M6 17c6 0 11-4 14-13 M9 14h6',
  scale: 'M12 3v17 M7 20h10 M4 7h16 M4 7l-2.5 6h5Z M20 7l-2.5 6h5Z',
  door: 'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17 M3 21h18 M14.5 12h.01',
  hands: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M2 20c0-3 3-5 6-5 2 0 3 .7 4 1.5 1-.8 2-1.5 4-1.5 3 0 6 2 6 5',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z M9 12l2 2 4-4',
  landmark: 'M3 21h18 M5 21V10 M19 21V10 M9.5 21V10 M14.5 21V10 M2 10 12 3l10 7Z',
  sunrise: 'M12 3v4 M5 10l1.5 1.5 M19 10l-1.5 1.5 M3 18h18 M7 18a5 5 0 0 1 10 0 M6 21h12',
  briefcase: 'M3 8h18v12H3Z M8 8V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3 M3 13h18',
  home: 'M3 11 12 4l9 7 M5 10v10h14V10 M10 20v-6h4v6',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9 7 7 M17 17l2.1 2.1 M4.9 19.1 7 17 M17 7l2.1-2.1',
  gavel: 'M13 3l7 7 M10 6l7 7 M11.5 4.5 7 9l7 7 4.5-4.5 M10.5 12.5 3 20 M14 21h7',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z M4 21a2 2 0 0 1 2-2h13 M9 7h6 M9 10.5h4',
  hand: 'M7 12V5.5a1.5 1.5 0 0 1 3 0V11 M10 10V4a1.5 1.5 0 0 1 3 0v7 M13 10.5V5.5a1.5 1.5 0 0 1 3 0V12 M16 11a1.5 1.5 0 0 1 3 0v3a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.5L7 14',
  dove: 'M3 17c4 0 7-2 9-6l2-5c1-2 4-2 5 0l2 1-2 1c0 7-5 11-12 11l-4-1Z M12 11C9 10 7 7 7 4c3 1 5 3 6 5',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z M21 21l-5-5',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3Z M9 3v15 M15 6v15',
  badge: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z M8.5 14 7 22l5-3 5 3-1.5-8 M9.5 9l1.8 1.8L14.5 7.6',
  building: 'M4 21V5l8-3v19 M12 8l8 3v10 M2 21h20 M7 8h2 M7 12h2 M7 16h2 M15 13h2 M15 17h2',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3Z',
  coins: 'M9 9c3.3 0 6-1.1 6-2.5S12.3 4 9 4 3 5.1 3 6.5 5.7 9 9 9Z M3 6.5v4C3 11.9 5.7 13 9 13 M3 10.5v4C3 15.9 5.7 17 9 17 M15 18c3.3 0 6-1.1 6-2.5S18.3 13 15 13s-6 1.1-6 2.5 2.7 2.5 6 2.5Z M9 15.5v3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-3',
  access: 'M12 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M5 8h14 M12 8v6 M9 22l3-8 3 8',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M2 21a7 7 0 0 1 14 0 M16 3.5a4 4 0 0 1 0 7.5 M22 21a7 7 0 0 0-4-6.3',
  doc: 'M6 3h9l4 4v14H6Z M14 3v5h5 M9 13h6 M9 17h4',
  mail: 'M3 6h18v12H3Z M3 7l9 6 9-6',
  clipboard: 'M9 4h6v3H9Z M7 5H5v16h14V5h-2 M9 13l2 2 4-4',
  rings: 'M9 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M15 20a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z M10 6l2-2.5L14 6',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M15.5 8.5l-2 5-5 2 2-5Z',
  road: 'M8 3 4 21 M16 3l4 18 M12 4v3 M12 10.5v3 M12 17v3',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18 M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3Z',
  chat: 'M4 5h16v11H9l-5 4Z M8 9h8 M8 12h5',
  megaphone: 'M3 10v4h4l8 5V5L7 10Z M18 9a4 4 0 0 1 0 6 M7 14l1 6h3l-1-5',
  chart: 'M4 20V4 M4 20h16 M8 17v-4 M12 17V8 M16 17v-6 M20 17V6',
  lock: 'M5 11h14v10H5Z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2',
  cpu: 'M7 7h10v10H7Z M10 10h4v4h-4Z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 12h.01',
  database: 'M12 8c4.4 0 8-1.3 8-3s-3.6-3-8-3-8 1.3-8 3 3.6 3 8 3Z M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
};

export function Glyph({ name, size = 24, color = 'currentColor', width = 1.8 }: { name: string; size?: number; color?: string; width?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={GLYPHS[name] ?? GLYPHS.spark} />
    </svg>
  );
}

const SHIELD = 'M32 3 56 11.5V30c0 16-10.5 26-24 31C18.5 56 8 46 8 30V11.5Z';

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

/** לוגו בצורת מגן: צבע הזכות העיקרית, טבעת בצבע הזכות המשנית, וסמל היחידה */
export function EmblemMark({ glyph, color, accent, size = 56, label }: { glyph: string; color: string; accent?: string; size?: number; label?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="emblem" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={shade(color, 0.28)} />
          <stop offset="1" stopColor={shade(color, -0.28)} />
        </linearGradient>
        <radialGradient id={`h${id}`} cx="0.3" cy="0.15" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={SHIELD} fill={`url(#g${id})`} />
      <path d={SHIELD} fill={`url(#h${id})`} />
      <path d="M32 7.5 52 14.6V30c0 13.6-8.8 22.3-20 26.8C20.8 52.3 12 43.6 12 30V14.6Z" fill="none" stroke="#fff" strokeOpacity="0.38" strokeWidth="1.1" />
      {accent && <path d="M14.5 44.5C18.5 51 24.5 55.4 32 58.4c7.5-3 13.5-7.4 17.5-13.9" fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />}
      <circle cx="32" cy="11.5" r="1.6" fill="#F4BF36" />
      <g transform="translate(18 16) scale(1.17)">
        <path d={GLYPHS[glyph] ?? GLYPHS.spark} fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function UnitEmblem({ unit, size = 56 }: { unit: Unit; size?: number }) {
  const idx = useAtlas();
  const [r1, r2] = unit.story?.rights ?? [];
  const c1 = idx.right.get(r1)?.color ?? '#64788A';
  const c2 = r2 ? idx.right.get(r2)?.color : undefined;
  return <EmblemMark glyph={unit.story?.glyph ?? 'spark'} color={c1} accent={c2} size={size} label={`הסמל של ${unit.short}`} />;
}

/** סמל עגול לזכות */
export function RightBadge({ id, size = 44 }: { id: string; size?: number }) {
  const idx = useAtlas();
  const r = idx.right.get(id);
  if (!r) return null;
  return (
    <span className="right-badge" style={{ width: size, height: size, background: `radial-gradient(circle at 30% 25%, ${shade(r.color, 0.25)}, ${shade(r.color, -0.2)})` }} aria-hidden>
      <Glyph name={r.glyph} size={size * 0.52} color="#fff" width={1.9} />
    </span>
  );
}

export { shade };

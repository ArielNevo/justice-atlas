import { useMemo, useState } from 'react';
import { useAtlas } from '../lib/data';
import { useWidth } from '../lib/hooks';
import { GLYPHS } from '../components/Emblem';
import type { Unit } from '../lib/types';

/** גלגל הזכויות: הזכויות במעגל הפנימי, היחידות במעגל החיצוני, וקו מכל יחידה לכל זכות שהיא שומרת עליה */
export default function RightsWheel({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null, kind: 'right' | 'unit') => void }) {
  const idx = useAtlas();
  const rights = idx.atlas.story.rights;
  const [ref, width] = useWidth<HTMLDivElement>(720);
  const [hover, setHover] = useState<{ id: string; kind: 'right' | 'unit' } | null>(null);
  const S = Math.min(Math.max(width, 320), 880);
  const c = S / 2;
  const labels = S >= 620;
  const R2 = labels ? c - 128 : c - 24;
  const R1 = R2 * 0.56;
  const core = R1 * 0.5;

  const layout = useMemo(() => {
    const units = idx.atlas.units.filter((u) => u.story);
    const byRight = new Map<string, Unit[]>();
    rights.forEach((r) => byRight.set(r.id, []));
    units.forEach((u) => byRight.get(u.story!.rights[0])?.push(u));
    const total = units.length + rights.length * 0.6;
    let a = -Math.PI / 2;
    const rPos = new Map<string, { x: number; y: number; a: number }>();
    const uPos = new Map<string, { x: number; y: number; a: number; u: Unit }>();
    for (const r of rights) {
      const list = (byRight.get(r.id) ?? []).sort((x, y) => (y.staff.actual ?? 0) - (x.staff.actual ?? 0));
      const span = ((list.length + 0.6) / total) * Math.PI * 2;
      const mid = a + span / 2;
      rPos.set(r.id, { x: c + R1 * Math.cos(mid), y: c + R1 * Math.sin(mid), a: mid });
      list.forEach((u, i) => {
        const ua = a + (span * (i + 0.8)) / (list.length + 0.6);
        uPos.set(u.id, { x: c + R2 * Math.cos(ua), y: c + R2 * Math.sin(ua), a: ua, u });
      });
      a += span;
    }
    return { rPos, uPos };
  }, [idx, rights, c, R1, R2]);

  const active = hover ?? (selected ? { id: selected, kind: selected.startsWith('u:') ? 'unit' : 'right' } : null);
  const activeId = active ? active.id.replace(/^u:/, '') : null;
  const isLit = (unitId: string, rightId: string) => {
    if (!active) return true;
    if (active.kind === 'right') return rightId === activeId;
    return unitId === activeId;
  };
  const unitLit = (u: Unit) => !active || (active.kind === 'right' ? u.story!.rights.includes(activeId!) : u.id === activeId);
  const rightLit = (r: string) => !active || (active.kind === 'right' ? r === activeId : idx.unit.get(activeId!)?.story?.rights.includes(r));

  return (
    <div ref={ref} className="wheel-wrap">
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} role="img" aria-label="גלגל הזכויות: אילו יחידות שומרות על כל זכות" className="wheel">
        <defs>
          <radialGradient id="wheel-core" cx="0.5" cy="0.45" r="0.6">
            <stop offset="0" stopColor="#1B3A5C" />
            <stop offset="1" stopColor="#0B1F35" />
          </radialGradient>
        </defs>
        <circle cx={c} cy={c} r={R2 + 22} fill="none" stroke="#E9DFC9" strokeDasharray="2 6" />
        <circle cx={c} cy={c} r={core} fill="url(#wheel-core)" />
        <circle cx={c} cy={c} r={core} fill="none" stroke="#F4BF36" strokeOpacity=".5" strokeWidth="1.5" />
        <text x={c} y={c - 6} textAnchor="middle" className="wheel-core-t" style={{ fontSize: Math.max(12, core / 3.6) }}>משרד</text>
        <text x={c} y={c + core / 3.2} textAnchor="middle" className="wheel-core-t" style={{ fontSize: Math.max(12, core / 3.6) }}>המשפטים</text>
        {[...layout.uPos.values()].map(({ x, y, u }) =>
          u.story!.rights.map((r, i) => {
            const rp = layout.rPos.get(r)!;
            const lit = isLit(u.id, r);
            const col = idx.right.get(r)!.color;
            const mx = (x + rp.x) / 2 + (c - (x + rp.x) / 2) * 0.35;
            const my = (y + rp.y) / 2 + (c - (y + rp.y) / 2) * 0.35;
            return (
              <path
                key={u.id + r}
                d={`M${x},${y} Q${mx},${my} ${rp.x},${rp.y}`}
                fill="none"
                stroke={col}
                strokeWidth={i === 0 ? 1.6 : 1}
                strokeDasharray={i === 0 ? undefined : '3 3'}
                opacity={lit ? (active ? 0.9 : 0.35) : 0.05}
              />
            );
          }),
        )}
        {rights.map((r) => {
          const p = layout.rPos.get(r.id)!;
          const lit = rightLit(r.id);
          const sel = selected === r.id;
          return (
            <g
              key={r.id}
              transform={`translate(${p.x},${p.y})`}
              style={{ cursor: 'pointer' }}
              opacity={lit ? 1 : 0.3}
              onMouseEnter={() => setHover({ id: r.id, kind: 'right' })}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect(sel ? null : r.id, 'right')}
              tabIndex={0}
              role="button"
              aria-label={r.name}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(r.id, 'right')}
            >
              <circle r={sel ? 25 : 22} fill={r.color} stroke="#fff" strokeWidth={sel ? 3 : 2} />
              <g transform="translate(-11,-11) scale(0.92)">
                <path d={GLYPHS[r.glyph]} fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
              </g>
              {labels && (
                <text y={(p.y > c ? 1 : -1) * 36} textAnchor="middle" dominantBaseline="middle" className="wheel-right-t" fill={r.color}>
                  {r.short}
                </text>
              )}
            </g>
          );
        })}
        {[...layout.uPos.values()].map(({ x, y, a, u }) => {
          const col = idx.right.get(u.story!.rights[0])!.color;
          const rr = 4 + Math.sqrt(u.staff.actual ?? 4) * 0.32;
          const lit = unitLit(u);
          const deg = (a * 180) / Math.PI;
          const flip = Math.cos(a) < 0;
          const lx = c + (R2 + rr + 8) * Math.cos(a);
          const ly = c + (R2 + rr + 8) * Math.sin(a);
          return (
            <g
              key={u.id}
              style={{ cursor: 'pointer' }}
              opacity={lit ? 1 : 0.25}
              onMouseEnter={() => setHover({ id: 'u:' + u.id, kind: 'unit' })}
              onMouseLeave={() => setHover(null)}
              onClick={() => onSelect('u:' + u.id, 'unit')}
            >
              <circle cx={x} cy={y} r={Math.min(rr, 16)} fill={col} stroke="#fff" strokeWidth={1.5}>
                <title>{u.name}</title>
              </circle>
              {labels && (
                <text
                  x={lx}
                  y={ly}
                  transform={`rotate(${flip ? deg + 180 : deg},${lx},${ly})`}
                  textAnchor={flip ? 'end' : 'start'}
                  direction="ltr"
                  dominantBaseline="middle"
                  className="wheel-unit-t"
                >
                  {u.short}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

import * as d3 from 'd3';
import { useMemo, type ReactNode } from 'react';
import { useTooltip } from '../components/ui';
import { useWidth } from '../lib/hooks';

export interface HLeaf {
  id: string;
  label: string;
  group: string;
  value: number;
  color: string;
  tip?: ReactNode;
  dim?: boolean;
}

export interface HGroup {
  id: string;
  label: string;
  color: string;
}

interface Props {
  mode: 'treemap' | 'pack' | 'tree';
  leaves: HLeaf[];
  groups: HGroup[];
  rootLabel: string;
  height?: number;
  selected?: string | null;
  onSelect?: (id: string) => void;
  ariaLabel: string;
}

type Datum = { id: string; label: string; color?: string; value?: number; leaf?: HLeaf; children?: Datum[] };

const fit = (s: string, px: number, size: number) => {
  const max = Math.floor(px / (size * 0.56));
  if (max < 3) return '';
  return s.length <= max ? s : s.slice(0, Math.max(1, max - 1)) + '…';
};

export default function Hierarchy({ mode, leaves, groups, rootLabel, height = 560, selected, onSelect, ariaLabel }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const tip = useTooltip();
  const W = Math.max(320, width);
  const H = mode === 'tree' ? Math.max(height, Math.min(W, 820)) : height;

  const root = useMemo(() => {
    const data: Datum = {
      id: 'root',
      label: rootLabel,
      children: groups
        .map((g) => ({ id: g.id, label: g.label, color: g.color, children: leaves.filter((l) => l.group === g.id).map((l) => ({ id: l.id, label: l.label, value: l.value, leaf: l })) }))
        .filter((g) => g.children.length),
    };
    return d3
      .hierarchy<Datum>(data)
      .sum((d) => (d.children ? 0 : Math.max(0, d.value ?? 0)))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  }, [leaves, groups, rootLabel]);

  const handlers = (l: HLeaf) => ({
    onMouseEnter: (e: React.MouseEvent) => tip.show(e, l.tip ?? <b>{l.label}</b>),
    onMouseMove: (e: React.MouseEvent) => tip.show(e, l.tip ?? <b>{l.label}</b>),
    onMouseLeave: tip.hide,
    onClick: () => {
      tip.hide();
      onSelect?.(l.id);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelect?.(l.id);
      }
    },
    tabIndex: 0,
    role: 'button',
    'aria-label': l.label,
    style: { cursor: 'pointer' },
  });

  let body: ReactNode = null;

  if (mode === 'treemap') {
    const t = d3.treemap<Datum>().size([W, H]).paddingOuter(4).paddingTop(24).paddingInner(2).round(true).tile(d3.treemapSquarify.ratio(1.25))(root.copy());
    body = (
      <>
        {(t.children ?? []).map((g) => (
          <g key={g.data.id}>
            <rect x={g.x0} y={g.y0} width={g.x1 - g.x0} height={g.y1 - g.y0} fill={g.data.color} opacity={0.1} rx={6} />
            <text x={g.x1 - 8} y={g.y0 + 16} fontSize={12.5} fontWeight={800} fill={g.data.color} style={{ pointerEvents: 'none' }}>
              {fit(g.data.label, g.x1 - g.x0 - 12, 12.5)}
            </text>
          </g>
        ))}
        {t.leaves().map((n) => {
          const l = n.data.leaf!;
          const w = n.x1 - n.x0;
          const h = n.y1 - n.y0;
          const sel = l.id === selected;
          const fs = Math.max(10, Math.min(15, Math.sqrt(w * h) / 9));
          return (
            <g key={l.id} {...handlers(l)} opacity={l.dim ? 0.28 : 1}>
              <rect x={n.x0} y={n.y0} width={w} height={h} rx={4} fill={l.color} stroke={sel ? '#F4BF36' : '#FFFDF8'} strokeWidth={sel ? 4 : 1} />
              {w > 46 && h > 22 && (
                <text x={n.x1 - 6} y={n.y0 + fs + 4} fontSize={fs} fontWeight={700} fill="#fff" style={{ pointerEvents: 'none' }}>
                  {fit(l.label, w - 10, fs)}
                </text>
              )}
            </g>
          );
        })}
      </>
    );
  }

  if (mode === 'pack') {
    const size = Math.min(W, H);
    const p = d3.pack<Datum>().size([size, size]).padding((d) => (d.depth === 0 ? 14 : 4))(root.copy());
    const ox = (W - size) / 2;
    body = (
      <g transform={`translate(${ox},0)`}>
        {p.descendants().map((n) => {
          if (n.depth === 0) return <circle key="root" cx={n.x} cy={n.y} r={n.r} fill="#f3efe3" />;
          if (n.depth === 1)
            return (
              <g key={n.data.id}>
                <circle cx={n.x} cy={n.y} r={n.r} fill={n.data.color} fillOpacity={0.1} stroke={n.data.color} strokeOpacity={0.5} strokeWidth={1.5} />
              </g>
            );
          const l = n.data.leaf!;
          const sel = l.id === selected;
          return (
            <g key={l.id} {...handlers(l)} opacity={l.dim ? 0.28 : 1}>
              <circle cx={n.x} cy={n.y} r={n.r} fill={l.color} stroke={sel ? '#F4BF36' : '#FFFDF8'} strokeWidth={sel ? 4 : 1} />
              {n.r > 22 && (
                <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize={Math.min(13, n.r / 3.2)} fontWeight={700} fill="#fff" style={{ pointerEvents: 'none' }}>
                  {fit(l.label, n.r * 1.8, Math.min(13, n.r / 3.2))}
                </text>
              )}
            </g>
          );
        })}
        {(p.children ?? []).map((g) => (
          <text key={'l' + g.data.id} x={g.x} y={g.y - g.r - 6} textAnchor="middle" fontSize={12.5} fontWeight={800} fill={g.data.color} stroke="#FFFDF8" strokeWidth={4} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
            {g.data.label}
          </text>
        ))}
      </g>
    );
  }

  if (mode === 'tree') {
    const radius = Math.min(W, H) / 2 - 120;
    const tr = d3
      .cluster<Datum>()
      .size([2 * Math.PI, Math.max(80, radius)])
      .separation((a, b) => (a.parent === b.parent ? 1 : 2.2))(root.copy());
    const pt = (a: number, r: number) => [Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r];
    const link = d3
      .linkRadial<d3.HierarchyPointLink<Datum>, d3.HierarchyPointNode<Datum>>()
      .angle((d) => d.x)
      .radius((d) => d.y);
    body = (
      <g transform={`translate(${W / 2},${H / 2})`}>
        {tr.links().map((l, i) => (
          <path key={i} d={link(l) ?? ''} fill="none" stroke={l.target.depth === 1 ? l.target.data.color : l.target.parent?.data.color} strokeOpacity={0.45} strokeWidth={l.target.depth === 1 ? 2.5 : 1.2} />
        ))}
        {tr.descendants().map((n) => {
          const [x, y] = pt(n.x, n.y);
          if (n.depth === 0)
            return (
              <g key="root">
                <circle r={34} fill="#102A43" />
                <text textAnchor="middle" y={4} fontSize={11} fontWeight={800} fill="#fff">
                  {rootLabel}
                </text>
              </g>
            );
          if (n.depth === 1)
            return (
              <g key={n.data.id} transform={`translate(${x},${y})`}>
                <circle r={9} fill={n.data.color} stroke="#FFFDF8" strokeWidth={2} />
                <text y={-14} textAnchor="middle" fontSize={12} fontWeight={800} fill={n.data.color} stroke="#FFFDF8" strokeWidth={4} paintOrder="stroke">
                  {n.data.label}
                </text>
              </g>
            );
          const l = n.data.leaf!;
          const deg = (n.x * 180) / Math.PI - 90;
          const flip = n.x > Math.PI;
          const r = 3 + Math.sqrt(Math.max(0, l.value)) * (6 / Math.sqrt(Math.max(1, d3.max(leaves, (d) => d.value) ?? 1)));
          return (
            <g key={l.id} transform={`rotate(${deg}) translate(${n.y},0)`} {...handlers(l)} opacity={l.dim ? 0.28 : 1}>
              <circle r={Math.max(3.5, r)} fill={l.color} stroke={l.id === selected ? '#F4BF36' : '#FFFDF8'} strokeWidth={l.id === selected ? 3 : 1} />
              <text
                transform={flip ? 'rotate(180)' : undefined}
                x={flip ? -(Math.max(3.5, r) + 5) : Math.max(3.5, r) + 5}
                dy="0.32em"
                textAnchor={flip ? 'start' : 'end'}
                fontSize={11}
                fontWeight={l.id === selected ? 800 : 500}
                fill="#102A43"
                style={{ direction: 'rtl' }}
              >
                {l.label}
              </text>
            </g>
          );
        })}
      </g>
    );
  }

  return (
    <div className="viz" ref={ref}>
      <svg width={W} height={H} role="group" aria-label={ariaLabel}>
        {body}
      </svg>
      {tip.node}
    </div>
  );
}

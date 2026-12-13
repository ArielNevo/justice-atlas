import * as d3 from 'd3';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTooltip } from '../components/ui';
import { useWidth } from '../lib/hooks';

export interface NetNode {
  id: string;
  label: string;
  kind: string;
  r: number;
  color: string;
  href?: string;
  tip?: ReactNode;
  /** מקבץ אופציונלי למשיכה לנקודה */
  cluster?: string;
  ring?: boolean;
}

export interface NetLink {
  source: string;
  target: string;
  w?: number;
  kind?: string;
  label?: string;
}

interface SimNode extends NetNode, d3.SimulationNodeDatum {}
interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  w: number;
  kind?: string;
  label?: string;
}

export interface NetworkProps {
  nodes: NetNode[];
  links: NetLink[];
  height?: number;
  dark?: boolean;
  /** אילו תוויות להציג: הכול, רק צמתים גדולים, או רק בריחוף */
  labels?: 'all' | 'big' | 'none';
  bigThreshold?: number;
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  linkStyle?: (kind?: string) => { stroke: string; dash?: string };
  strength?: number;
  clusterPos?: Record<string, [number, number]>;
  ariaLabel: string;
  seed?: number;
}

export default function Network({
  nodes,
  links,
  height = 600,
  dark = false,
  labels = 'big',
  bigThreshold = 10,
  selected = null,
  onSelect,
  linkStyle,
  strength = -120,
  clusterPos,
  ariaLabel,
}: NetworkProps) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const [hover, setHover] = useState<string | null>(null);
  const tip = useTooltip();
  const navigate = useNavigate();

  const layout = useMemo(() => {
    const W = Math.max(320, width);
    const H = height;
    // זריעה דטרמיניסטית כדי שהפריסה תהיה יציבה בין טעינות
    let s = 7;
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const sn: SimNode[] = nodes.map((n, i) => {
      const c = n.cluster && clusterPos?.[n.cluster];
      const a = (i / nodes.length) * Math.PI * 2;
      return { ...n, x: c ? c[0] * W + (rand() - 0.5) * 40 : W / 2 + Math.cos(a) * W * 0.3, y: c ? c[1] * H + (rand() - 0.5) * 40 : H / 2 + Math.sin(a) * H * 0.3 };
    });
    const ids = new Set(sn.map((n) => n.id));
    const sl: SimLink[] = links.filter((l) => ids.has(l.source) && ids.has(l.target)).map((l) => ({ source: l.source, target: l.target, w: l.w ?? 1, kind: l.kind, label: l.label }));
    const sim = d3
      .forceSimulation(sn)
      .randomSource(rand)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimLink>(sl)
          .id((d) => d.id)
          .distance((l) => 30 + (l.source as SimNode).r + (l.target as SimNode).r)
          .strength((l) => Math.min(0.9, 0.12 + l.w * 0.06)),
      )
      .force('charge', d3.forceManyBody<SimNode>().strength((d) => strength - d.r * 4))
      .force('collide', d3.forceCollide<SimNode>().radius((d) => d.r + (labels === 'all' ? 9 : 4)).iterations(2))
      .force('x', d3.forceX<SimNode>((d) => (d.cluster && clusterPos?.[d.cluster] ? clusterPos[d.cluster][0] * W : W / 2)).strength(clusterPos ? 0.12 : 0.05))
      .force('y', d3.forceY<SimNode>((d) => (d.cluster && clusterPos?.[d.cluster] ? clusterPos[d.cluster][1] * H : H / 2)).strength(clusterPos ? 0.12 : 0.07))
      .stop();
    for (let i = 0; i < 320; i++) sim.tick();
    // התאמה למסגרת
    const pad = 26;
    const xs = d3.extent(sn, (d) => d.x!) as [number, number];
    const ys = d3.extent(sn, (d) => d.y!) as [number, number];
    const k = Math.min((W - pad * 2) / Math.max(1, xs[1] - xs[0]), (H - pad * 2) / Math.max(1, ys[1] - ys[0]), 2.6);
    const cx = (xs[0] + xs[1]) / 2;
    const cy = (ys[0] + ys[1]) / 2;
    sn.forEach((d) => {
      d.x = W / 2 + (d.x! - cx) * k;
      d.y = H / 2 + (d.y! - cy) * k;
    });
    const adj = new Map<string, Set<string>>();
    sl.forEach((l) => {
      const a = (l.source as SimNode).id;
      const b = (l.target as SimNode).id;
      if (!adj.has(a)) adj.set(a, new Set());
      if (!adj.has(b)) adj.set(b, new Set());
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    });
    return { W, H, sn, sl, adj };
  }, [nodes, links, width, height, strength, clusterPos, labels]);

  const focus = hover ?? selected;
  const near = focus ? layout.adj.get(focus) ?? new Set<string>() : null;
  const isOn = (id: string) => !focus || id === focus || near!.has(id);

  const ink = dark ? '#fff' : '#102A43';
  const halo = dark ? '#102A43' : '#FFFDF8';

  return (
    <div className="viz" ref={ref}>
      <svg width={layout.W} height={layout.H} role="group" aria-label={ariaLabel} onClick={() => onSelect?.(null)}>
        <g>
          {layout.sl.map((l, i) => {
            const a = l.source as SimNode;
            const b = l.target as SimNode;
            const on = !focus || a.id === focus || b.id === focus;
            const st = linkStyle?.(l.kind) ?? { stroke: dark ? 'rgba(255,255,255,0.35)' : '#9fb0bf' };
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={on && focus ? (dark ? '#F4BF36' : st.stroke) : st.stroke}
                strokeDasharray={st.dash}
                strokeWidth={Math.min(4, 0.6 + l.w * 0.5) * (on && focus ? 1.6 : 1)}
                opacity={focus ? (on ? 0.9 : 0.06) : dark ? 0.5 : 0.45}
              />
            );
          })}
        </g>
        <g>
          {layout.sn.map((n) => {
            const on = isOn(n.id);
            return (
              <g
                key={n.id}
                transform={`translate(${n.x},${n.y})`}
                style={{ cursor: n.href || onSelect ? 'pointer' : 'default', transition: 'opacity .2s' }}
                opacity={on ? 1 : 0.18}
                tabIndex={0}
                role="button"
                aria-label={n.label}
                onMouseEnter={(e) => {
                  setHover(n.id);
                  tip.show(e, n.tip ?? <b>{n.label}</b>);
                }}
                onMouseMove={(e) => tip.show(e, n.tip ?? <b>{n.label}</b>)}
                onMouseLeave={() => {
                  setHover(null);
                  tip.hide();
                }}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  tip.hide();
                  if (onSelect) onSelect(n.id === selected ? null : n.id);
                  else if (n.href) navigate(n.href);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (onSelect) onSelect(n.id);
                    else if (n.href) navigate(n.href);
                  }
                }}
              >
                {n.ring ? (
                  <circle r={n.r} fill={halo} stroke={n.color} strokeWidth={2.5} />
                ) : (
                  <circle r={n.r} fill={n.color} stroke={n.id === selected ? '#F4BF36' : halo} strokeWidth={n.id === selected ? 3.5 : 1.5} />
                )}
              </g>
            );
          })}
        </g>
        <g style={{ pointerEvents: 'none' }}>
          {layout.sn.map((n) => {
            const on = isOn(n.id);
            const showLabel = labels === 'all' || (labels === 'big' && n.r >= bigThreshold) || n.id === focus || (!!focus && near!.has(n.id) && labels !== 'none');
            if (!showLabel || !on) return null;
            return (
              <text
                key={n.id}
                x={n.x}
                y={n.y! + n.r + 13}
                textAnchor="middle"
                fontSize={n.r >= bigThreshold * 1.6 ? 13 : 11.5}
                fontWeight={n.r >= bigThreshold * 1.6 || n.id === focus ? 700 : 500}
                fill={ink}
                stroke={halo}
                strokeWidth={3.5}
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {n.label}
              </text>
            );
          })}
        </g>
      </svg>
      {tip.node}
    </div>
  );
}

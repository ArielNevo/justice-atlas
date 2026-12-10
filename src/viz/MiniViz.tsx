import * as d3 from 'd3';
import { useMemo } from 'react';
import { useAtlas } from '../lib/data';

// תמונות ממוזערות לכרטיסי העדשות, מצוירות מהנתונים עצמם
const W = 300;
const H = 92;

export default function MiniViz({ kind }: { kind: string }) {
  const idx = useAtlas();
  const content = useMemo(() => {
    const units = idx.atlas.units;
    const gColor = (id: string) => idx.group.get(id)?.color ?? '#999';
    if (kind === 'treemap' || kind === 'pack') {
      const root = d3
        .hierarchy<{ children?: unknown[]; v?: number; c?: string }>({
          children: idx.atlas.groups.map((g) => ({ c: g.color, children: units.filter((u) => u.group === g.id).map((u) => ({ v: u.staff.actual ?? 8, c: g.color })) })),
        })
        .sum((d) => d.v ?? 0);
      if (kind === 'treemap') {
        const t = d3.treemap<{ v?: number; c?: string }>().size([W, H]).padding(1.5)(root as never);
        return t.leaves().map((n, i) => <rect key={i} x={n.x0} y={n.y0} width={n.x1 - n.x0} height={n.y1 - n.y0} fill={n.data.c} rx={2} opacity={0.9} />);
      }
      const p = d3.pack<{ v?: number; c?: string }>().size([H * 3.2, H]).padding(1.5)(root as never);
      return p.leaves().map((n, i) => <circle key={i} cx={n.x + (W - H * 3.2) / 2} cy={n.y} r={n.r} fill={n.data.c} opacity={0.9} />);
    }
    if (kind === 'network' || kind === 'graph') {
      let s = kind === 'graph' ? 5 : 3;
      const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      const cols = kind === 'graph' ? ['#2459A6', '#319C9B', '#E88D54', '#8C6BB1', '#F4BF36'] : idx.atlas.domains.map((d) => d.color);
      const pts = Array.from({ length: kind === 'graph' ? 34 : 22 }, (_, i) => ({ x: 14 + r() * (W - 28), y: 10 + r() * (H - 20), c: cols[i % cols.length], r: 2.5 + r() * 5 }));
      const lines: [number, number][] = [];
      pts.forEach((a, i) => pts.forEach((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 62 && lines.push([i, j])));
      return (
        <>
          {lines.map(([a, b], i) => (
            <line key={i} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} stroke="#9fb0bf" strokeWidth={0.8} opacity={0.6} />
          ))}
          {pts.map((p, i) => (kind === 'network' ? <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#FFFDF8" stroke={p.c} strokeWidth={2} /> : <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.c} />))}
        </>
      );
    }
    if (kind === 'path') {
      const steps = idx.atlas.journeys[0].steps;
      const gap = (W - 40) / (steps.length - 1);
      return (
        <>
          <path d={`M ${W - 20} ${H / 2} ` + steps.map((_, i) => `L ${W - 20 - i * gap} ${H / 2 + (i % 2 ? -14 : 14)}`).join(' ')} fill="none" stroke="#9fb0bf" strokeWidth={2} strokeDasharray="4 4" />
          {steps.map((s, i) => (
            <circle key={i} cx={W - 20 - i * gap} cy={H / 2 + (i % 2 ? -14 : 14)} r={9} fill={gColor(idx.unit.get(s.units[0])?.group ?? '')} stroke="#FFFDF8" strokeWidth={2} />
          ))}
        </>
      );
    }
    if (kind === 'dots') {
      const pops = idx.atlas.populations;
      const max = d3.max(pops, (p) => idx.unitsByPopulation.get(p.id)?.length ?? 0) ?? 1;
      const bw = (W - 20) / pops.length;
      return pops.map((p, i) => {
        const n = idx.unitsByPopulation.get(p.id)?.length ?? 0;
        const h = (n / max) * (H - 18);
        return <rect key={p.id} x={W - 10 - (i + 1) * bw + 2} y={H - 8 - h} width={bw - 4} height={h} rx={3} fill={i % 3 === 0 ? '#E88D54' : i % 3 === 1 ? '#319C9B' : '#2459A6'} />;
      });
    }
    if (kind === 'scatter') {
      const svc = idx.services.filter((s) => s.kind === 'activity' && s.metrics.opened?.['2025']?.v && s.cr['2025'] != null);
      const x = d3.scaleLog().domain([10, 3e6]).range([W - 10, 10]).clamp(true);
      const y = d3.scaleLinear().domain([0, 200]).range([H - 8, 8]).clamp(true);
      return (
        <>
          <line x1={10} x2={W - 10} y1={y(100)} y2={y(100)} stroke="#102A43" strokeDasharray="3 3" opacity={0.5} />
          {svc.map((s) => (
            <circle key={s.id} cx={x(s.metrics.opened!['2025'].v!)} cy={y(s.cr['2025'])} r={3.5} fill={gColor(idx.unit.get(s.unit)!.group)} opacity={0.75} />
          ))}
        </>
      );
    }
    if (kind === 'slope') {
      const svc = idx.services.filter((s) => s.kind === 'activity' && s.change != null && Math.abs(s.change) < 150).slice(0, 40);
      const y = d3.scaleLinear().domain([-60, 80]).range([H - 6, 6]).clamp(true);
      return svc.map((s) => <line key={s.id} x1={W - 40} x2={40} y1={y(0)} y2={y(s.change!)} stroke={s.change! >= 0 ? '#2459A6' : '#E88D54'} strokeWidth={1.4} opacity={0.6} />);
    }
    if (kind === 'sankey') {
      const cols = ['#2459A6', '#319C9B', '#E88D54', '#8C6BB1', '#64788A'];
      return Array.from({ length: 12 }, (_, i) => {
        const y1 = 8 + (i % 5) * 17;
        const y2 = 8 + ((i * 3) % 6) * 14;
        return <path key={i} d={`M ${W - 30} ${y1 + 6} C ${W / 2} ${y1 + 6}, ${W / 2} ${y2 + 6}, 30 ${y2 + 6}`} fill="none" stroke={cols[i % 5]} strokeWidth={6} opacity={0.35} />;
      });
    }
    return null;
  }, [idx, kind]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      {content}
    </svg>
  );
}

import * as d3 from 'd3';
import { sankey as d3sankey, sankeyLinkHorizontal, type SankeyNode, type SankeyLink } from 'd3-sankey';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTooltip } from '../components/ui';
import { useWidth } from '../lib/hooks';
import { fmt } from '../lib/format';

/* ---------- עמודות אופקיות (HTML, נגיש) ---------- */

export interface BarRow {
  id: string;
  label: ReactNode;
  value: number | null;
  display?: ReactNode;
  color?: string;
  href?: string;
  sub?: ReactNode;
  dim?: boolean;
}

/** תקרת הציר בתרשים השינוי (2024=100): ערכים גבוהים יותר נחתכים בקצה */
export const SLOPE_CLIP = 260;

export function BarList({ rows, max, unit = '', emptyText = 'לא דווח', onPick, selected }: { rows: BarRow[]; max?: number; unit?: string; emptyText?: string; onPick?: (id: string) => void; selected?: string | null }) {
  const m = max ?? d3.max(rows, (r) => Math.abs(r.value ?? 0)) ?? 1;
  return (
    <div style={{ display: 'grid', gap: 7 }} role="list">
      {rows.map((r) => {
        const pct = r.value == null ? 0 : (Math.abs(r.value) / (m || 1)) * 100;
        const inner = (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.9rem', alignItems: 'baseline' }}>
              <span style={{ fontWeight: r.id === selected ? 800 : 600, color: 'var(--ink)' }}>{r.label}</span>
              <span className="num" style={{ fontWeight: 700, color: r.value == null ? 'var(--muted)' : 'var(--ink)' }}>
                {r.value == null ? emptyText : r.display ?? fmt(r.value) + unit}
              </span>
            </div>
            <div className="bar-track" style={{ height: 9 }}>
              <div className="bar-fill" style={{ width: pct + '%', background: r.value != null && r.value < 0 ? 'var(--bad)' : r.color ?? 'var(--blue)', transition: 'width .5s ease' }} />
            </div>
            {r.sub && <div className="tiny muted">{r.sub}</div>}
          </>
        );
        const style = { display: 'grid', gap: 3, opacity: r.dim ? 0.4 : 1, color: 'inherit', padding: '4px 6px', borderRadius: 8, background: r.id === selected ? '#fff6d8' : undefined } as const;
        if (r.href)
          return (
            <Link key={r.id} to={r.href} role="listitem" style={{ ...style, textDecoration: 'none' }}>
              {inner}
            </Link>
          );
        if (onPick)
          return (
            <button key={r.id} type="button" role="listitem" onClick={() => onPick(r.id)} style={{ ...style, border: 0, textAlign: 'inherit', cursor: 'pointer', background: style.background ?? 'transparent' }}>
              {inner}
            </button>
          );
        return (
          <div key={r.id} role="listitem" style={style}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- פיזור ---------- */

export interface ScatterPoint {
  id: string;
  x: number;
  y: number;
  r?: number;
  color: string;
  label: string;
  tip?: ReactNode;
  href?: string;
  dim?: boolean;
}

export function Scatter({ points, xLabel, yLabel, logX = false, height = 460, refY, yFmt = (v: number) => fmt(v), xFmt = (v: number) => fmt(v), onPick, selected, ariaLabel }: { points: ScatterPoint[]; xLabel: string; yLabel: string; logX?: boolean; height?: number; refY?: number; yFmt?: (v: number) => string; xFmt?: (v: number) => string; onPick?: (id: string) => void; selected?: string | null; ariaLabel: string }) {
  const [ref, width] = useWidth<HTMLDivElement>(800);
  const tip = useTooltip();
  const W = Math.max(320, width);
  const H = height;
  const m = { t: 18, r: 56, b: 46, l: 24 };
  const xs = d3.extent(points, (p) => p.x) as [number, number];
  const ys = d3.extent(points, (p) => p.y) as [number, number];
  // ציר X הפוך: בקריאה מימין לשמאל הערך הקטן מימין
  const x = (logX ? d3.scaleLog().domain([Math.max(1, xs[0] * 0.8), xs[1] * 1.2]) : d3.scaleLinear().domain([0, xs[1] * 1.05]).nice()).range([W - m.r, m.l]);
  const y = d3
    .scaleLinear()
    .domain([Math.min(0, ys[0]), Math.max(refY ?? 0, ys[1]) * 1.06])
    .nice()
    .range([H - m.b, m.t]);
  const xt = logX ? (x as d3.ScaleLogarithmic<number, number>).ticks(5).filter((t) => [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7].includes(t)) : x.ticks(6);
  return (
    <div className="viz" ref={ref}>
      <svg width={W} height={H} role="group" aria-label={ariaLabel}>
        {y.ticks(6).map((t) => (
          <g key={'y' + t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="#e6dfcf" />
            <text x={W - m.r + 8} y={y(t) + 4} fontSize={11} fill="#64788A" textAnchor="start">
              {yFmt(t)}
            </text>
          </g>
        ))}
        {xt.map((t) => (
          <text key={'x' + t} x={x(t)} y={H - m.b + 18} fontSize={11} fill="#64788A" textAnchor="middle">
            {xFmt(t)}
          </text>
        ))}
        {refY != null && <line x1={m.l} x2={W - m.r} y1={y(refY)} y2={y(refY)} stroke="#102A43" strokeDasharray="5 4" strokeWidth={1.4} />}
        <text x={W / 2} y={H - 6} fontSize={12} fontWeight={600} fill="#243B53" textAnchor="middle">
          {xLabel}
        </text>
        <text transform={`translate(${W - 10},${H / 2}) rotate(90)`} fontSize={12} fontWeight={600} fill="#243B53" textAnchor="middle">
          {yLabel}
        </text>
        {points.map((p) => (
          <circle
            key={p.id}
            cx={x(Math.max(logX ? 1 : 0, p.x))}
            cy={y(p.y)}
            r={p.r ?? 6}
            fill={p.color}
            fillOpacity={p.dim ? 0.12 : 0.78}
            stroke={p.id === selected ? '#F4BF36' : '#fff'}
            strokeWidth={p.id === selected ? 3.5 : 1.2}
            style={{ cursor: 'pointer' }}
            tabIndex={0}
            role="button"
            aria-label={p.label}
            onMouseEnter={(e) => tip.show(e, p.tip ?? <b>{p.label}</b>)}
            onMouseMove={(e) => tip.show(e, p.tip ?? <b>{p.label}</b>)}
            onMouseLeave={tip.hide}
            onClick={() => onPick?.(p.id)}
            onKeyDown={(e) => e.key === 'Enter' && onPick?.(p.id)}
          />
        ))}
      </svg>
      {tip.node}
    </div>
  );
}

/* ---------- שיפוע 2024←2025 ---------- */

export interface SlopeRow {
  id: string;
  label: string;
  a: number;
  b: number;
  color: string;
  tip?: ReactNode;
}

export function Slope({ rows, height = 520, aLabel = '2024', bLabel = '2025', onPick, selected, ariaLabel }: { rows: SlopeRow[]; height?: number; aLabel?: string; bLabel?: string; onPick?: (id: string) => void; selected?: string | null; ariaLabel: string }) {
  const [ref, width] = useWidth<HTMLDivElement>(700);
  const tip = useTooltip();
  const [hover, setHover] = useState<string | null>(null);
  const W = Math.max(320, width);
  const H = height;
  // מדד: 2024 = 100
  const vals = rows.map((r) => (r.b / r.a) * 100);
  const y = d3
    .scaleLinear()
    .domain([Math.min(40, d3.min(vals) ?? 40), Math.min(SLOPE_CLIP, Math.max(160, d3.max(vals) ?? 160))])
    .range([H - 30, 24])
    .clamp(true);
  const xa = W - 90;
  const xb = 90;
  const focus = hover ?? selected;
  return (
    <div className="viz" ref={ref}>
      <svg width={W} height={H} role="group" aria-label={ariaLabel}>
        {y.ticks(6).map((t) => (
          <g key={t}>
            <line x1={xb} x2={xa} y1={y(t)} y2={y(t)} stroke={t === 100 ? '#102A43' : '#e6dfcf'} strokeDasharray={t === 100 ? '4 4' : undefined} />
            <text x={xa + 10} y={y(t) + 4} fontSize={11} fill="#64788A" textAnchor="start">
              {t}
            </text>
          </g>
        ))}
        <text x={xa} y={14} fontSize={13} fontWeight={800} textAnchor="middle" fill="#102A43">
          {aLabel}
        </text>
        <text x={xb} y={14} fontSize={13} fontWeight={800} textAnchor="middle" fill="#102A43">
          {bLabel}
        </text>
        {rows.map((r, i) => {
          const on = !focus || focus === r.id;
          const v = vals[i];
          return (
            <g
              key={r.id}
              opacity={on ? 1 : 0.12}
              style={{ cursor: 'pointer' }}
              onMouseEnter={(e) => {
                setHover(r.id);
                tip.show(e, r.tip ?? <b>{r.label}</b>);
              }}
              onMouseMove={(e) => tip.show(e, r.tip ?? <b>{r.label}</b>)}
              onMouseLeave={() => {
                setHover(null);
                tip.hide();
              }}
              onClick={() => onPick?.(r.id)}
            >
              <line x1={xa} x2={xb} y1={y(100)} y2={y(v)} stroke={r.color} strokeWidth={focus === r.id ? 3.5 : 1.8} />
              <line x1={xa} x2={xb} y1={y(100)} y2={y(v)} stroke="transparent" strokeWidth={10} />
              <circle cx={xb} cy={y(v)} r={4} fill={r.color} />
              {focus === r.id && (
                <text x={xb - 8} y={y(v) + 4} fontSize={12} fontWeight={700} textAnchor="start" fill="#102A43" stroke="#FFFDF8" strokeWidth={4} paintOrder="stroke">
                  {fmt(v - 100)}%
                </text>
              )}
            </g>
          );
        })}
        <circle cx={xa} cy={y(100)} r={5} fill="#102A43" />
      </svg>
      {tip.node}
    </div>
  );
}

/* ---------- מפת חום (טבלה) ---------- */

export function Heatmap({ rows, cols, value, color = '#2459A6', rowHref, colHref, cellTitle, corner = '' }: { rows: { id: string; label: string; color?: string }[]; cols: { id: string; label: string }[]; value: (r: string, c: string) => number; color?: string; rowHref?: (id: string) => string; colHref?: (id: string) => string; cellTitle?: (r: string, c: string, v: number) => string; corner?: string }) {
  const max = d3.max(rows.flatMap((r) => cols.map((c) => value(r.id, c.id)))) || 1;
  const scale = d3.scaleLinear<string>().domain([0, max]).range(['#f3efe3', color]);
  return (
    <div className="table-wrap" style={{ maxHeight: 620 }}>
      <table style={{ fontSize: '0.8rem' }}>
        <thead>
          <tr>
            <th style={{ position: 'sticky', insetInlineStart: 0, zIndex: 2 }}>{corner}</th>
            {cols.map((c) => (
              <th key={c.id} style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', whiteSpace: 'nowrap', padding: '8px 4px', verticalAlign: 'bottom', height: 150 }}>
                {colHref ? <Link to={colHref(c.id)}>{c.label}</Link> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th style={{ position: 'sticky', insetInlineStart: 0, background: '#f3efe3', fontWeight: 600, whiteSpace: 'nowrap', zIndex: 1 }}>
                {r.color && <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: 4, background: r.color, marginInlineEnd: 6 }} />}
                {rowHref ? <Link to={rowHref(r.id)}>{r.label}</Link> : r.label}
              </th>
              {cols.map((c) => {
                const v = value(r.id, c.id);
                return (
                  <td key={c.id} title={cellTitle?.(r.id, c.id, v)} style={{ background: v ? scale(v) : 'transparent', padding: 0, minWidth: 26, height: 26, textAlign: 'center', color: v > max * 0.55 ? '#fff' : 'var(--ink-2)', fontWeight: 600 }}>
                    {v ? (max > 1 ? v : '●') : ''}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- סנקי ---------- */

export interface FlowNode {
  id: string;
  label: string;
  color: string;
  href?: string;
}

export function Sankey({ left, right, flows, height = 560, ariaLabel }: { left: FlowNode[]; right: FlowNode[]; flows: { a: string; b: string; v: number; tip?: string }[]; height?: number; ariaLabel: string }) {
  const [ref, width] = useWidth<HTMLDivElement>(900);
  const tip = useTooltip();
  const [hover, setHover] = useState<string | null>(null);
  const W = Math.max(360, width);
  const H = height;
  const graph = useMemo(() => {
    type N = { id: string; label: string; color: string; side: 'l' | 'r'; href?: string };
    const nodes: N[] = [...left.map((n) => ({ ...n, side: 'l' as const })), ...right.map((n) => ({ ...n, side: 'r' as const }))];
    const index = new Map(nodes.map((n, i) => [n.id, i]));
    const links = flows.filter((f) => index.has(f.a) && index.has(f.b) && f.v > 0).map((f) => ({ source: index.get(f.a)!, target: index.get(f.b)!, value: f.v, tip: f.tip }));
    const gen = d3sankey<N, { tip?: string }>()
      .nodeWidth(14)
      .nodePadding(10)
      .nodeSort(null)
      .extent([
        [150, 8],
        [W - 150, H - 8],
      ]);
    return gen({ nodes: nodes.map((n) => ({ ...n })), links: links.map((l) => ({ ...l })) });
  }, [left, right, flows, W, H]);
  type GN = SankeyNode<{ id: string; label: string; color: string; side: 'l' | 'r'; href?: string }, { tip?: string }>;
  type GL = SankeyLink<{ id: string; label: string; color: string; side: 'l' | 'r'; href?: string }, { tip?: string }>;
  // מראה: הצד ה"שמאלי" של d3 מוצג מימין, כמקובל בקריאה עברית
  const mx = (x: number) => W - x;
  const path = sankeyLinkHorizontal();
  return (
    <div className="viz" ref={ref}>
      <svg width={W} height={H} role="group" aria-label={ariaLabel}>
        <g transform={`translate(${W},0) scale(-1,1)`}>
          {(graph.links as GL[]).map((l, i) => {
            const s = l.source as GN;
            const t = l.target as GN;
            const on = !hover || hover === s.id || hover === t.id;
            return (
              <path
                key={i}
                d={path(l as never) ?? ''}
                fill="none"
                stroke={s.color}
                strokeOpacity={on ? (hover ? 0.6 : 0.32) : 0.05}
                strokeWidth={Math.max(1, l.width ?? 1)}
                onMouseEnter={(e) => tip.show(e, <><b>{s.label} ← {t.label}</b><span className="t-meta">{l.tip ?? fmt(l.value)}</span></>)}
                onMouseMove={(e) => tip.show(e, <><b>{s.label} ← {t.label}</b><span className="t-meta">{l.tip ?? fmt(l.value)}</span></>)}
                onMouseLeave={tip.hide}
              />
            );
          })}
          {(graph.nodes as GN[]).map((n) => (
            <rect key={n.id} x={n.x0} y={n.y0} width={(n.x1 ?? 0) - (n.x0 ?? 0)} height={Math.max(1, (n.y1 ?? 0) - (n.y0 ?? 0))} fill={n.color} rx={3} onMouseEnter={() => setHover(n.id)} onMouseLeave={() => setHover(null)} />
          ))}
        </g>
        {(graph.nodes as GN[]).map((n) => {
          const isL = n.side === 'l';
          const label = (
            <text
              x={isL ? mx(n.x0 ?? 0) + 6 : mx(n.x1 ?? 0) - 6}
              y={((n.y0 ?? 0) + (n.y1 ?? 0)) / 2 + 4}
              fontSize={12}
              fontWeight={hover === n.id ? 800 : 600}
              fill="#102A43"
              textAnchor={isL ? 'end' : 'start'}
              onMouseEnter={() => setHover(n.id)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: n.href ? 'pointer' : 'default' }}
            >
              {n.label}
            </text>
          );
          return n.href ? (
            <a key={'t' + n.id} href={'#' + n.href}>
              {label}
            </a>
          ) : (
            <g key={'t' + n.id}>{label}</g>
          );
        })}
      </svg>
      {tip.node}
    </div>
  );
}

/* ---------- טבעת (תמהיל) ---------- */

export function Donut({ parts, size = 160, label }: { parts: { id: string; label: string; value: number; color: string }[]; size?: number; label?: ReactNode }) {
  const tip = useTooltip();
  const arcs = d3.pie<(typeof parts)[number]>().value((d) => d.value).sort(null)(parts);
  const arc = d3
    .arc<d3.PieArcDatum<(typeof parts)[number]>>()
    .innerRadius(size * 0.32)
    .outerRadius(size * 0.48)
    .padAngle(0.02)
    .cornerRadius(3);
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} role="img" aria-label="תמהיל">
        <g transform={`translate(${size / 2},${size / 2})`}>
          {arcs.map((a) => (
            <path key={a.data.id} d={arc(a) ?? ''} fill={a.data.color} onMouseEnter={(e) => tip.show(e, <><b>{a.data.label}</b><span className="t-meta">{fmt(a.data.value)}</span></>)} onMouseMove={(e) => tip.show(e, <><b>{a.data.label}</b><span className="t-meta">{fmt(a.data.value)}</span></>)} onMouseLeave={tip.hide} />
          ))}
        </g>
      </svg>
      {label && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: '0.8rem', lineHeight: 1.2, pointerEvents: 'none' }}>{label}</div>}
      {tip.node}
    </div>
  );
}

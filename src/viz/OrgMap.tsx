import { useEffect, useMemo, useRef, useState } from 'react';
import { hierarchy, pack, type HierarchyCircularNode } from 'd3-hierarchy';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import 'd3-transition';
import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import type { OrgNode } from '../lib/types';
import { useWidth, prefersReducedMotion } from '../lib/hooks';
import { fmt } from '../lib/format';
import { EmblemMark, RightBadge, Glyph, GLYPHS } from '../components/Emblem';
import { Icon } from '../components/ui';
import { VaultImg } from '../components/Vault';
import TeamList from '../components/Team';

type N = HierarchyCircularNode<OrgNode>;

const INDEPENDENT_COLOR = '#64788A';

const KIND_LABEL: Record<string, string> = {
  root: 'בראש המשרד', branch: 'הנהלת המשרד', cluster: 'אשכול', unit: 'יחידה', 'unit-like': 'יחידה', role: 'תפקיד', sub: 'תת־יחידה', service: 'שירות', external: 'יחידה עצמאית',
};

function weightOf(n: OrgNode): number {
  // ליחידות העצמאיות אין נתוני מצבה באטלס, ולכן הגודל שלהן קבוע
  if (n.independent) return 90;
  if (n.kind === 'unit') return Math.max(8, n.staff ?? 8) ** 0.72;
  if (n.kind === 'unit-like' || n.kind === 'role' || n.kind === 'external') return 14;
  return 6;
}

/** מפה מתקרבת של מבנה המשרד: גלגלת או צביטה לזום, גרירה להזזה, לחיצה כדי להתמקד */
export default function OrgMap({ height = 640, initial }: { height?: number; initial?: string }) {
  const idx = useAtlas();
  const { org, rights } = idx.atlas.story;
  const [ref, width] = useWidth<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [sel, setSel] = useState<string>(initial ?? org.id);
  const [hover, setHover] = useState<string | null>(null);
  const [colorBy, setColorBy] = useState<'right' | 'branch'>('right');
  const W = Math.max(320, width);
  const H = height;
  const size = Math.min(W, H);

  const root = useMemo(() => {
    const h = hierarchy<OrgNode>(org, (d) => d.children);
    // משקל: כל יחידה לפי מצבתה (בדחיסה); העלים שמתחתיה (תתי־יחידות ושירותים) מתחלקים במשקל שלה
    const leafValue = new Map<string, number>();
    h.each((n) => {
      if (n.data.kind !== 'unit' && n.data.kind !== 'unit-like' && n.data.kind !== 'role' && n.data.kind !== 'external') return;
      const leaves = n.leaves();
      const w = weightOf(n.data);
      leaves.forEach((l) => leafValue.set(l.data.id, w / leaves.length));
    });
    h.sum((d) => (d.children.length ? 0 : leafValue.get(d.id) ?? 6));
    h.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return pack<OrgNode>().size([size, size]).padding((d) => (d.depth === 0 ? 14 : d.depth === 1 ? 10 : 4))(h);
  }, [org, size]);

  const nodes = useMemo(() => root.descendants(), [root]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.data.id, n])), [nodes]);
  const ox = (W - size) / 2;
  const oy = (H - size) / 2;

  // האשכולות שמתחת למנהל הכללי, כולל ייעוץ, חקיקה ופרקליטות
  const clusters = useMemo(() => root.children?.find((b) => b.data.id === 'dg')?.children ?? [], [root]);

  const branchColor = useMemo(() => {
    const pal = ['#2459A6', '#2E9C95', '#E88D54', '#8C6BB1', '#C0504D', '#B8860B', '#4F7F3A', '#3F7C9C', '#7A5C3E'];
    const m = new Map<string, string>();
    root.children?.forEach((b) => b.data.independent && b.each((d) => m.set(d.data.id, INDEPENDENT_COLOR)));
    clusters.forEach((b, i) => b.each((d) => m.set(d.data.id, pal[i % pal.length])));
    return m;
  }, [root, clusters]);

  const colorOf = (n: N) => {
    if (n.data.independent) return INDEPENDENT_COLOR;
    if (colorBy === 'branch') return branchColor.get(n.data.id) ?? '#64788A';
    const r = n.data.rights[0] ?? n.ancestors().find((a) => a.data.rights.length)?.data.rights[0];
    return idx.right.get(r ?? '')?.color ?? '#64788A';
  };

  useEffect(() => {
    if (!svgRef.current) return;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.6, 60])
      .on('zoom', (e) => setT(e.transform));
    zoomRef.current = z;
    select(svgRef.current).call(z).on('dblclick.zoom', null);
  }, []);

  const focusOn = (id: string, animate = true) => {
    const n = byId.get(id);
    if (!n || !svgRef.current || !zoomRef.current) return;
    const k = Math.min(60, (size * 0.92) / (2 * n.r));
    const tr = zoomIdentity.translate(W / 2 - (ox + n.x) * k, H / 2 - (oy + n.y) * k).scale(k);
    const s = select(svgRef.current);
    if (animate && !prefersReducedMotion()) s.transition().duration(750).call(zoomRef.current.transform, tr);
    else s.call(zoomRef.current.transform, tr);
  };

  // התמקדות ראשונית או כשמשנים גודל
  useEffect(() => {
    if (initial && byId.has(initial)) focusOn(initial, false);
    else if (svgRef.current && zoomRef.current) select(svgRef.current).call(zoomRef.current.transform, zoomIdentity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, H]);

  const zoomBy = (f: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, f);
  };

  const k = t.k;
  const selected = byId.get(sel) ?? root;
  const path = selected.ancestors().reverse();
  const hoverNode = hover ? byId.get(hover) : null;
  const unit = selected.data.unit ? idx.unit.get(selected.data.unit) : null;
  const manager = selected.data.kind === 'unit' && unit ? idx.managerByUnit.get(unit.id) : selected.data.kind === 'unit-like' || selected.data.kind === 'role' ? idx.atlas.story.managers.find((m) => m.orgId === selected.data.id) : null;

  const team = selected.data.kind === 'unit' && unit
    ? (idx.teamByUnit.get(unit.id) ?? []).filter((m) => m.level === 'deputy')
    : selected.data.kind === 'sub' ? idx.atlas.story.managers.filter((m) => m.orgId === selected.data.id) : [];

  const choose = (n: N) => {
    setSel(n.data.id);
    focusOn(n.children ? n.data.id : n.parent?.data.id ?? n.data.id);
  };

  return (
    <div className="orgmap">
      <div className="orgmap-bar">
        <nav className="crumbs" aria-label="מיקום במבנה">
          {path.map((p, i) => (
            <span key={p.data.id}>
              {i > 0 && <span className="sep">‹</span>}
              <button type="button" className={p === selected ? 'on' : ''} onClick={() => { setSel(p.data.id); focusOn(p.data.id); }}>
                {p.data.name}
              </button>
            </span>
          ))}
        </nav>
        <div className="row gap-s">
          <div className="seg small" role="group" aria-label="צביעה">
            <button type="button" aria-pressed={colorBy === 'right'} onClick={() => setColorBy('right')}>לפי זכות</button>
            <button type="button" aria-pressed={colorBy === 'branch'} onClick={() => setColorBy('branch')}>לפי אשכול</button>
          </div>
          <button type="button" className="icon-btn light" onClick={() => zoomBy(1.6)} aria-label="התקרבות"><Icon name="plus" /></button>
          <button type="button" className="icon-btn light" onClick={() => zoomBy(1 / 1.6)} aria-label="התרחקות"><Icon name="minus" /></button>
          <button type="button" className="icon-btn light" onClick={() => { setSel(org.id); focusOn(org.id); }} aria-label="חזרה למבט מלא"><Icon name="home" /></button>
        </div>
      </div>
      <div className="orgmap-body">
        <div ref={ref} className="orgmap-canvas" style={{ height: H }}>
          <svg ref={svgRef} width={W} height={H} role="group" aria-label="מפה מתקרבת של מבנה משרד המשפטים" style={{ touchAction: 'none', cursor: 'grab' }}>
            <defs>
              <radialGradient id="om-glow" cx="0.5" cy="0.4" r="0.6">
                <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g transform={`translate(${t.x},${t.y}) scale(${k})`}>
              <g transform={`translate(${ox},${oy})`}>
                {nodes.map((n) => {
                  const c = colorOf(n);
                  const onScreen = n.r * k;
                  if (onScreen < 1.2) return null;
                  const isSel = n.data.id === sel;
                  const isHover = n.data.id === hover;
                  const kind = n.data.kind;
                  const fillOp = kind === 'root' ? 0.05 : kind === 'branch' ? 0.07 : kind === 'cluster' ? 0.1 : n.children ? 0.16 : kind === 'service' || kind === 'sub' ? 0.85 : 0.92;
                  const dim = hoverNode && !hoverNode.ancestors().includes(n) && !n.ancestors().includes(hoverNode);
                  return (
                    <circle
                      key={n.data.id}
                      cx={n.x}
                      cy={n.y}
                      r={n.r}
                      fill={kind === 'root' ? '#FFFDF8' : c}
                      fillOpacity={fillOp * (dim ? 0.45 : 1)}
                      stroke={isSel ? '#F4BF36' : n.children ? c : '#fff'}
                      strokeOpacity={n.children ? 0.55 : 0.9}
                      strokeWidth={(isSel ? 3 : isHover ? 2 : n.children ? 1.2 : 0.8) / k}
                      strokeDasharray={n.data.independent ? `${4 / k} ${3 / k}` : undefined}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHover(n.data.id)}
                      onMouseLeave={() => setHover(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        choose(n);
                      }}
                    >
                      <title>{`${n.data.full}${n.data.staff ? ` · ${fmt(n.data.staff)} עובדים` : ''}`}</title>
                    </circle>
                  );
                })}
                {nodes.map((n) => {
                  const onScreen = n.r * k;
                  const kind = n.data.kind;
                  // מסמלים יחידות בלוגו כשיש מקום
                  if ((kind === 'unit' || kind === 'unit-like' || kind === 'role') && onScreen > 22 && onScreen < (n.children ? 58 : 900)) {
                    const s = Math.min(onScreen * 0.55, 46) / k;
                    const glyph = n.data.glyph ?? 'spark';
                    const col = colorOf(n);
                    return (
                      <g key={'e' + n.data.id} transform={`translate(${n.x - s / 2},${n.y - s / 2 - (onScreen > 60 ? 9 / k : 0)})`} pointerEvents="none" opacity={0.95}>
                        <svg width={s} height={s} viewBox="0 0 24 24" overflow="visible">
                          <path d={GLYPH_PATH(glyph)} fill="none" stroke={n.children ? col : '#fff'} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </g>
                    );
                  }
                  return null;
                })}
                {nodes.map((n) => {
                  const onScreen = n.r * k;
                  const kind = n.data.kind;
                  const parent = !!n.children;
                  let show = false;
                  let y = n.y;
                  if (parent) {
                    show = onScreen > 70 && (n.depth > 0 || onScreen < 2000);
                    y = n.y - n.r + 16 / k;
                  } else show = onScreen > (kind === 'service' || kind === 'sub' ? 30 : 26);
                  if (kind === 'root') show = false;
                  if (n.data.independent && onScreen < 60) return null; // הכיתוב שלהן מצויר בנפרד, ליד העיגול
                  if (!show) return null;
                  const fs = (parent ? (kind === 'branch' ? 15 : 13) : kind === 'service' || kind === 'sub' ? 11 : 12) / k;
                  const max = Math.max(6, Math.floor((onScreen * (parent ? 1.7 : 2.3)) / (fs * k * 0.58)));
                  const label = n.data.name.length > max ? n.data.name.slice(0, max - 1) + '…' : n.data.name;
                  const inside = !parent && kind !== 'service' && kind !== 'sub';
                  const ty = inside && onScreen > 60 ? n.y + n.r * 0.42 : y;
                  return (
                    <text
                      key={'t' + n.data.id}
                      x={n.x}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={fs}
                      fontWeight={parent ? 800 : 600}
                      fill={parent ? '#102A43' : '#fff'}
                      stroke={parent ? '#FFFDF8' : 'rgba(16,42,67,.45)'}
                      strokeWidth={(parent ? 3.5 : 2.2) / k}
                      paintOrder="stroke"
                      pointerEvents="none"
                    >
                      {label}
                    </text>
                  );
                })}
                {/* היחידות העצמאיות קטנות במבט המלא, ולכן השם שלהן מופיע ליד העיגול ונשאר בתוך המסך */}
                {nodes.map((n) => {
                  if (!n.data.independent || n.r * k >= 60) return null;
                  const above = n.y <= size / 2;
                  const sx = Math.min(W - 58, Math.max(58, t.x + (ox + n.x) * k));
                  return (
                    <text
                      key={'i' + n.data.id}
                      x={(sx - t.x) / k - ox}
                      y={n.y + (above ? -1 : 1) * (n.r + 12 / k)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={12.5 / k}
                      fontWeight={700}
                      fill="#102A43"
                      stroke="#FFFDF8"
                      strokeWidth={3.5 / k}
                      paintOrder="stroke"
                      pointerEvents="none"
                    >
                      {n.data.name}
                    </text>
                  );
                })}
              </g>
            </g>
          </svg>
          <div className="orgmap-hint small">גלגלת או צביטה לזום · גרירה להזזה · לחיצה על עיגול כדי להתמקד</div>
        </div>
        <aside className="orgmap-panel card">
          <div className="tiny muted">{selected.data.independent ? 'יחידה עצמאית' : KIND_LABEL[selected.data.kind]}</div>
          <div className="row gap-s" style={{ alignItems: 'center', marginTop: 4 }}>
            {(selected.data.kind === 'unit' || selected.data.kind === 'unit-like' || selected.data.kind === 'role') && (
              <EmblemMark glyph={selected.data.glyph ?? 'spark'} color={idx.right.get(selected.data.rights[0])?.color ?? '#64788A'} accent={idx.right.get(selected.data.rights[1] ?? '')?.color} size={52} />
            )}
            <h3 style={{ margin: 0 }}>{selected.data.full}</h3>
          </div>
          {selected.data.guard && <p className="guard">{selected.data.guard}</p>}
          {selected.data.note && <p className="small muted">{selected.data.note}</p>}
          {selected.data.rights.length > 0 && (
            <div className="row gap-s flexwrap" style={{ marginTop: 8 }}>
              {selected.data.rights.map((r) => (
                <span key={r} className="chip-right">
                  <RightBadge id={r} size={22} /> {idx.right.get(r)?.short}
                </span>
              ))}
            </div>
          )}
          {manager && !manager.hidden && (
            <div className="mini-manager">
              {manager.portrait ? <VaultImg path={manager.portrait} alt="" /> : <span className="mini-manager-ph"><Glyph name="users" size={20} /></span>}
              <div>
                <div className="small"><b>{manager.name}</b></div>
                <div className="tiny muted">{manager.role}</div>
              </div>
            </div>
          )}
          {team.length > 0 && <TeamList people={team} />}
          <dl className="kv small" style={{ marginTop: 10 }}>
            {selected.data.staff != null && (<><dt>עובדים בפועל</dt><dd className="num">{fmt(selected.data.staff)}</dd></>)}
            {selected.data.opened != null && (<><dt>נפתחו ב-2025</dt><dd className="num">{fmt(selected.data.opened)}</dd></>)}
            {selected.children && (<><dt>מתחת לצומת</dt><dd className="num">{selected.children.length}</dd></>)}
          </dl>
          {unit && (
            <Link className="btn primary small" to={`/unit/${unit.id}${selected.data.kind === 'service' ? `#svc-${selected.data.svc}` : ''}`} style={{ marginTop: 10 }}>
              {selected.data.kind === 'service' ? 'לשירות בפרופיל היחידה' : 'לפרופיל היחידה'}
            </Link>
          )}
          {selected.data.id === 'cdo' && (
            <Link className="btn primary small" to="/data-ai" style={{ marginTop: 10 }}>לכיווני הפעולה בנתונים ובבינה מלאכותית</Link>
          )}
          {selected.children && (
            <div className="org-children">
              {selected.children.map((c) => (
                <button key={c.data.id} type="button" onClick={() => choose(c)} onMouseEnter={() => setHover(c.data.id)} onMouseLeave={() => setHover(null)}>
                  <span className="dot" style={{ background: colorOf(c) }} />
                  {c.data.name}
                  {c.children && <span className="tiny muted"> · {c.children.length}</span>}
                </button>
              ))}
            </div>
          )}
          <p className="tiny muted" style={{ marginTop: 12 }}>
            גודל העיגול של יחידה משקף את מספר העובדים בפועל (בדחיסה, כדי שגם יחידות קטנות ייראו). השיוך לזכויות עריכתי. קו מקווקו מסמן יחידה עצמאית באחריות השר; הגודל שלה קבוע ואינו משקף עובדים. המבנה מבוסס על תרשים המבנה של המשרד (2023), מעודכן ליחידות שבכרטיסיות.
          </p>
          <div className="legend-rights">
            {colorBy === 'right'
              ? rights.map((r) => (
                  <span key={r.id}><i style={{ background: r.color }} />{r.short}</span>
                ))
              : clusters.map((b) => (
                  <span key={b.data.id}><i style={{ background: branchColor.get(b.data.id) }} />{b.data.name}</span>
                ))}
            <span><i style={{ background: INDEPENDENT_COLOR }} />יחידות עצמאיות</span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function GLYPH_PATH(name: string) {
  return GLYPHS[name] ?? GLYPHS.spark;
}

import { LensHead } from '../components/Depth';
import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HowToRead, Legend, SourceNote, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import Network, { type NetLink, type NetNode } from '../viz/Network';
import { NODE_KIND_LABEL, unitRadius } from '../viz/networks';

const KIND_COLOR: Record<string, string> = {
  topic: '#2459A6',
  journey: '#E88D54',
  population: '#319C9B',
  value: '#D99A1E',
};

const LINK_STYLE: Record<string, { stroke: string; dash?: string }> = {
  topic: { stroke: '#9fb0bf' },
  journey: { stroke: '#E88D54' },
  population: { stroke: '#7fc1c0' },
  value: { stroke: '#e6c36a' },
  process: { stroke: '#102A43', dash: '5 3' },
};

const LAYERS = ['topic', 'journey', 'population', 'value', 'process'] as const;
const LAYER_LABEL: Record<string, string> = { topic: 'נושאים', journey: 'מסעות חיים', population: 'אוכלוסיות', value: 'ערכים', process: 'קשרי עבודה' };

export default function Space() {
  useDocTitle('איך הכול מתחבר');
  const idx = useAtlas();
  const { atlas } = idx;
  const [layersQ, setLayersQ] = useQueryState('layers', 'topic,journey,process');
  const [sel, setSel] = useQueryState('sel', '');
  const ref = useRef<HTMLDivElement>(null);
  const layers = new Set(layersQ.split(',').filter(Boolean));

  const graph = useMemo(() => {
    const nodes: NetNode[] = [];
    const links: NetLink[] = [];
    for (const u of atlas.units)
      nodes.push({ id: 'unit:' + u.id, label: u.short, kind: 'unit', r: unitRadius(u.staff.actual, 0.8), color: idx.group.get(u.group)!.color, tip: <><b>{u.name}</b><span className="t-meta">יחידה · {idx.group.get(u.group)!.name}</span></> });
    if (layers.has('topic'))
      for (const t of atlas.topics) {
        nodes.push({ id: 'topic:' + t.id, label: t.name, kind: 'topic', r: 7, color: KIND_COLOR.topic, ring: true, tip: <><b>{t.name}</b><span className="t-meta">נושא</span></> });
        for (const u of idx.unitsByTopic.get(t.id) ?? []) links.push({ source: 'unit:' + u.id, target: 'topic:' + t.id, kind: 'topic' });
      }
    if (layers.has('journey'))
      for (const j of atlas.journeys) {
        nodes.push({ id: 'journey:' + j.id, label: j.name, kind: 'journey', r: 9, color: KIND_COLOR.journey, tip: <><b>{j.name}</b><span className="t-meta">מסע חיים · {j.steps.length} צעדים</span></> });
        for (const u of new Set(j.steps.flatMap((s) => s.units))) links.push({ source: 'journey:' + j.id, target: 'unit:' + u, kind: 'journey' });
      }
    if (layers.has('population'))
      for (const p of atlas.populations) {
        nodes.push({ id: 'population:' + p.id, label: p.name, kind: 'population', r: 7, color: KIND_COLOR.population, ring: true, tip: <><b>{p.name}</b><span className="t-meta">אוכלוסייה</span></> });
        for (const u of idx.unitsByPopulation.get(p.id) ?? []) links.push({ source: 'unit:' + u.id, target: 'population:' + p.id, kind: 'population' });
      }
    if (layers.has('value'))
      for (const v of atlas.values) {
        nodes.push({ id: 'value:' + v.id, label: v.name, kind: 'value', r: 8, color: KIND_COLOR.value, tip: <><b>{v.name}</b><span className="t-meta">ערך ציבורי</span></> });
        for (const u of idx.unitsByValue.get(v.id) ?? []) links.push({ source: 'unit:' + u.id, target: 'value:' + v.id, kind: 'value' });
      }
    if (layers.has('process')) for (const l of atlas.links) links.push({ source: 'unit:' + l.a, target: 'unit:' + l.b, kind: 'process', w: 2, label: l.label });
    return { nodes, links };
  }, [atlas, idx, layersQ]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (k: string) => {
    const next = new Set(layers);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    setLayersQ([...LAYERS].filter((x) => next.has(x)).join(','));
  };

  const selNode = graph.nodes.find((n) => n.id === sel);
  const neighbors = sel
    ? graph.links
        .filter((l) => l.source === sel || l.target === sel)
        .map((l) => ({ id: l.source === sel ? l.target : l.source, kind: l.kind, label: l.label }))
        .map((x) => ({ ...x, node: graph.nodes.find((n) => n.id === x.id)! }))
        .filter((x) => x.node)
    : [];
  const hrefOf = (id: string) => {
    const [k, v] = id.split(':');
    return k === 'unit' ? '/unit/' + v : k === 'topic' ? '/topic/' + v : k === 'journey' ? '/journey/' + v : k === 'population' ? '/populations?p=' + v : '/value?v=' + v;
  };

  return (
    <div className="wrap page">
      <LensHead path="/space" lede="גרף ידע אחד של היחידות, הנושאים, מסעות החיים, האוכלוסיות והערכים. הוסיפו והורידו שכבות כדי לראות קשרים שונים." />

      <div className="toolbar">
        <span className="control">שכבות:</span>
        <div className="chips">
          {LAYERS.map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={layers.has(k)} onClick={() => toggle(k)}>
              {LAYER_LABEL[k]}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <VizActions target={() => ref.current} name="justice-atlas-space" title="איך הכול מתחבר: גרף הידע של משרד המשפטים" source="Justice Atlas" csv={() => [['מקור', 'יעד', 'סוג קשר', 'תיאור'], ...graph.links.map((l) => [graph.nodes.find((n) => n.id === l.source)?.label ?? '', graph.nodes.find((n) => n.id === l.target)?.label ?? '', LAYER_LABEL[l.kind ?? ''] ?? '', l.label ?? ''])]} />
      </div>

      <div className="split">
        <div className="viz-frame" ref={ref}>
          <HowToRead>
            <ul>
              <li>עיגולים מלאים בצבעי הקבוצות הם יחידות. שאר הצורות הן נושאים, מסעות, אוכלוסיות וערכים, לפי המקרא.</li>
              <li>לחצו על כל צומת כדי לראות את שכניו. לחיצה על הרקע מבטלת את הבחירה.</li>
              <li>קו כהה ומקווקו הוא קשר עבודה ישיר בין יחידות, כפי שתואר בכרטיסיות.</li>
            </ul>
          </HowToRead>
          <Network nodes={graph.nodes} links={graph.links} height={680} labels="big" bigThreshold={9} selected={sel || null} onSelect={(id) => setSel(id ?? '')} linkStyle={(k) => LINK_STYLE[k ?? "topic"]} strength={-160} ariaLabel="גרף הידע של משרד המשפטים" />
          <Legend items={[{ label: 'יחידה (בצבע הקבוצה)', color: '#2459A6', shape: 'dot' }, ...[...layers].filter((k) => k !== 'process').map((k) => ({ label: NODE_KIND_LABEL[k], color: KIND_COLOR[k], shape: 'dot' as const })), ...(layers.has('process') ? [{ label: 'קשר עבודה', color: '#102A43', shape: 'line' as const }] : [])]} />
          <SourceNote source="כרטיסיות היחידות (קשרי עבודה) ומיפוי עריכתי של Justice Atlas (שאר הקשרים)" />
        </div>
        <aside className="card panel" aria-live="polite">
          {selNode ? (
            <div>
              <span className="tag">{NODE_KIND_LABEL[selNode.kind]}</span>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.35rem', margin: '10px 0' }}>{selNode.label}</h3>
              <Link to={hrefOf(selNode.id)} className="btn primary small">
                לעמוד המלא
              </Link>
              <div className="divider" />
              <h4>מחובר ל-{neighbors.length}</h4>
              {Object.entries(
                neighbors.reduce<Record<string, typeof neighbors>>((acc, n) => {
                  (acc[n.node.kind] ??= []).push(n);
                  return acc;
                }, {}),
              ).map(([k, list]) => (
                <div key={k} style={{ marginTop: 10 }}>
                  <div className="tiny muted" style={{ fontWeight: 700 }}>
                    {NODE_KIND_LABEL[k]}
                  </div>
                  <div className="chips" style={{ marginTop: 4 }}>
                    {list.map((n) => (
                      <button key={n.id} type="button" className="chip" onClick={() => setSel(n.id)} title={n.label}>
                        {n.node.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel-empty">
              <h3 style={{ marginBottom: 8 }}>בחרו צומת</h3>
              <p>הגרף מציג {graph.nodes.length} צמתים ו-{graph.links.length} קשרים. לחצו על כל אחד כדי לראות למה הוא מחובר.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

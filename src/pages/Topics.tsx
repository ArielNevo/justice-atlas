import { ink } from '../lib/ink';
import { LensHead } from '../components/Depth';
import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { HowToRead, Legend, Seg, SourceNote, UnitChip, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { Heatmap } from '../viz/Charts';
import Network from '../viz/Network';
import { DOMAIN_POS, topicSpace } from '../viz/networks';

export default function Topics() {
  useDocTitle('נושאים');
  const idx = useAtlas();
  const { atlas } = idx;
  const [view, setView] = useQueryState('view', 'space');
  const [sel, setSel] = useQueryState('sel', '');
  const ref = useRef<HTMLDivElement>(null);
  const space = useMemo(() => topicSpace(idx), [idx]);
  const t = sel ? idx.topic.get(sel) : undefined;

  const csv = () => [['נושא', 'תחום', 'מספר יחידות', 'יחידות', 'מסעות חיים'], ...atlas.topics.map((x) => [x.name, idx.domain.get(x.domain)!.name, idx.unitsByTopic.get(x.id)?.length ?? 0, (idx.unitsByTopic.get(x.id) ?? []).map((u) => u.short).join('; '), (idx.journeysByTopic.get(x.id) ?? []).map((j) => j.name).join('; ')])];

  const byDomain = atlas.domains.map((d) => ({ d, topics: atlas.topics.filter((x) => x.domain === d.id) }));

  return (
    <div className="wrap page">
      <LensHead path="/topics" lede="נושאים קרובים זה לזה כשאותן יחידות עוסקות בשניהם. כך רואים איפה המשרד פועל כמקשה אחת, ואיפה יש תחום שעומד לבדו." />

      <div className="toolbar">
        <Seg
          label="תצוגה"
          value={view}
          onChange={setView}
          options={[
            { id: 'space', label: 'מרחב' },
            { id: 'list', label: 'לפי תחום' },
            { id: 'matrix', label: 'נושאים × יחידות' },
          ]}
        />
        <span className="spacer" />
        <VizActions target={() => ref.current} name="justice-atlas-topics" title="מרחב הנושאים של משרד המשפטים" source="מיפוי עריכתי של Justice Atlas על בסיס כרטיסיות היחידות" csv={csv} />
      </div>

      {view === 'space' && (
        <div className="split">
          <div className="viz-frame" ref={ref}>
            <HowToRead>
              <ul>
                <li>כל עיגול הוא נושא. גודלו לפי מספר היחידות שעוסקות בו, וצבעו לפי התחום.</li>
                <li>קו מחבר שני נושאים שיש להם יחידות משותפות. ככל שהקו עבה יותר, יש יותר יחידות משותפות.</li>
                <li>לחצו על נושא כדי להדגיש את שכניו ולראות את פרטיו בצד.</li>
              </ul>
            </HowToRead>
            <Network nodes={space.nodes} links={space.links} height={600} labels="all" selected={sel || null} onSelect={(id) => setSel(id ?? '')} clusterPos={DOMAIN_POS} strength={-260} ariaLabel="מרחב הנושאים: נושאים מחוברים לפי יחידות משותפות" />
            <Legend items={atlas.domains.map((d) => ({ label: d.name, color: d.color, shape: 'dot' }))} />
            <SourceNote source="מיפוי עריכתי של Justice Atlas (נושא↔יחידה), על בסיס תיאורי הכרטיסיות ומסמך הידע" note="המיפוי אינו נתון רשמי של המשרד." />
          </div>
          <aside className="card panel" aria-live="polite">
            {t ? (
              <div>
                <span className="tag" style={{ background: idx.domain.get(t.domain)!.color, color: '#fff' }}>
                  {idx.domain.get(t.domain)!.name}
                </span>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.4rem', margin: '10px 0 6px' }}>{t.name}</h3>
                <p className="small">{t.description}</p>
                <h4 style={{ marginTop: 12 }}>יחידות ({idx.unitsByTopic.get(t.id)?.length ?? 0})</h4>
                <div className="chips" style={{ marginTop: 8 }}>
                  {(idx.unitsByTopic.get(t.id) ?? []).map((u) => (
                    <UnitChip key={u.id} id={u.id} />
                  ))}
                </div>
                <Link to={'/topic/' + t.id} className="btn primary" style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}>
                  לפרופיל הנושא
                </Link>
              </div>
            ) : (
              <div className="panel-empty">
                <h3 style={{ marginBottom: 8 }}>בחרו נושא</h3>
                <p>לחצו על נושא במרחב. הנושאים שבמרכז נוגעים בהרבה יחידות, ואלה שבשוליים מתמחים יותר.</p>
                <div className="divider" />
                <h4>הנושאים הרחבים ביותר</h4>
                <ol className="small" style={{ paddingInlineStart: 18, marginTop: 8 }}>
                  {[...atlas.topics]
                    .sort((a, b) => (idx.unitsByTopic.get(b.id)?.length ?? 0) - (idx.unitsByTopic.get(a.id)?.length ?? 0))
                    .slice(0, 6)
                    .map((x) => (
                      <li key={x.id}>
                        <Link to={'/topic/' + x.id}>{x.name}</Link> <span className="muted">· {idx.unitsByTopic.get(x.id)?.length ?? 0} יחידות</span>
                      </li>
                    ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      )}

      {view === 'list' && (
        <div ref={ref} style={{ display: 'grid', gap: 28 }}>
          {byDomain.map(({ d, topics }) => (
            <section key={d.id}>
              <h2 style={{ fontSize: '1.4rem', color: ink(d.color), marginBottom: 12 }}>{d.name}</h2>
              <div className="grid auto">
                {topics.map((x) => {
                  const units = idx.unitsByTopic.get(x.id) ?? [];
                  const staff = units.reduce((s, u) => s + (u.staff.actual ?? 0), 0);
                  return (
                    <Link key={x.id} to={'/topic/' + x.id} className="card" style={{ borderTop: `4px solid ${d.color}` }}>
                      <h3>{x.name}</h3>
                      <p className="small muted clamp" style={{ margin: '6px 0 10px' }}>
                        {x.description}
                      </p>
                      <div className="small">
                        <b className="num">{units.length}</b> יחידות{staff ? <> · <b className="num">{fmt(staff, 0)}</b> עובדים ביחידות אלה</> : null}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
          <SourceNote source="מיפוי עריכתי של Justice Atlas" note="מספר העובדים הוא של היחידות כולן, ולא רק של העוסקים בנושא." />
        </div>
      )}

      {view === 'matrix' && (
        <div ref={ref}>
          <HowToRead>
            <ul>
              <li>כל שורה היא יחידה וכל עמודה היא נושא. נקודה מסמנת שהיחידה עוסקת בנושא.</li>
              <li>זוהי חלופה טבלאית ונגישה למרחב הנושאים.</li>
            </ul>
          </HowToRead>
          <Heatmap
            rows={atlas.units.map((u) => ({ id: u.id, label: u.short, color: idx.group.get(u.group)!.color }))}
            cols={atlas.topics.map((x) => ({ id: x.id, label: x.name }))}
            value={(r, c) => (idx.unit.get(r)!.topics.includes(c) ? 1 : 0)}
            rowHref={(id) => '/unit/' + id}
            colHref={(id) => '/topic/' + id}
            cellTitle={(r, c, v) => (v ? `${idx.unit.get(r)!.short} · ${idx.topic.get(c)!.name}` : '')}
            corner="יחידה / נושא"
          />
          <SourceNote source="מיפוי עריכתי של Justice Atlas" />
        </div>
      )}
    </div>
  );
}

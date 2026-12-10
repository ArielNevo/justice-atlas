import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Empty, Legend, PopulationChip, SectionHead, ShareButton, SourceNote, Stat, TopicChip } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import { BarList, Donut } from '../viz/Charts';
import Network, { type NetLink, type NetNode } from '../viz/Network';
import { unitRadius } from '../viz/networks';
import NotFound from './NotFound';

const ACT_COLORS = ['#2459A6', '#319C9B', '#E88D54', '#8C6BB1', '#F4BF36', '#64788A', '#74B4E8', '#C4523A', '#2F8F5B', '#A36B2B', '#5B7DB1', '#9C4F96', '#3E6B6A'];

export default function TopicProfile() {
  const { id = '' } = useParams();
  const idx = useAtlas();
  const t = idx.topic.get(id);
  useDocTitle(t?.name ?? 'נושא');

  const data = useMemo(() => {
    if (!t) return null;
    const units = idx.unitsByTopic.get(t.id) ?? [];
    const unitIds = new Set(units.map((u) => u.id));
    const staff = units.reduce((s, u) => s + (u.staff.actual ?? 0), 0);
    const reported = units.filter((u) => u.staff.actual != null).length;
    const services = units.flatMap((u) => u.services);
    const actCount = new Map<string, number>();
    services.forEach((s) => actCount.set(s.activity, (actCount.get(s.activity) ?? 0) + 1));
    const acts = [...actCount.entries()].sort((a, b) => b[1] - a[1]).map(([a, n], i) => ({ id: a, label: idx.activity.get(a)?.name ?? a, value: n, color: ACT_COLORS[i % ACT_COLORS.length] }));
    const pops = new Map<string, number>();
    units.forEach((u) => u.populations.forEach((p) => pops.set(p, (pops.get(p) ?? 0) + 1)));
    const related = idx.atlas.topics
      .filter((x) => x.id !== t.id)
      .map((x) => ({ x, n: (idx.unitsByTopic.get(x.id) ?? []).filter((u) => unitIds.has(u.id)).length }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 8);
    const nodes: NetNode[] = [
      { id: 'topic', label: t.name, kind: 'topic', r: 22, color: idx.domain.get(t.domain)!.color, ring: true },
      ...units.map((u) => ({ id: u.id, label: u.short, kind: 'unit', r: unitRadius(u.staff.actual, 0.9), color: idx.group.get(u.group)!.color, href: '/unit/' + u.id, tip: <><b>{u.name}</b><span className="t-meta">{u.staff.actual != null ? fmt(u.staff.actual, 0) + ' עובדים' : 'מספר עובדים לא דווח'}</span></> })),
    ];
    const links: NetLink[] = units.map((u) => ({ source: 'topic', target: u.id, w: 1 }));
    for (const l of idx.atlas.links) if (unitIds.has(l.a) && unitIds.has(l.b)) links.push({ source: l.a, target: l.b, w: 2, kind: 'process' });
    return { units, staff, reported, services, acts, pops: [...pops.entries()].sort((a, b) => b[1] - a[1]), related, nodes, links, journeys: idx.journeysByTopic.get(t.id) ?? [] };
  }, [t, idx]);

  if (!t || !data) return <NotFound what="נושא" />;
  const d = idx.domain.get(t.domain)!;

  return (
    <>
      <section className="profile-hero" style={{ ['--group' as string]: d.color }}>
        <div className="wrap">
          <nav className="crumbs">
            <Link to="/topics">נושאים</Link> <span aria-hidden>‹</span> <span>{d.name}</span>
          </nav>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginTop: 10 }}>
            <div style={{ maxWidth: 820 }}>
              <h1>{t.name}</h1>
              <p className="lede" style={{ marginTop: 10 }}>
                {t.description}
              </p>
            </div>
            <ShareButton />
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', marginTop: 20 }}>
            <Stat value={data.units.length} label="יחידות עוסקות בנושא" meta="מיפוי עריכתי" accent={false} />
            <Stat value={fmt(data.staff, 0)} label="עובדים ביחידות אלה" meta={`${data.reported} יחידות דיווחו · לא כולם עוסקים בנושא`} accent={false} />
            <Stat value={data.services.length} label="שירותים ביחידות אלה" meta="כרטיסיות היחידות" accent={false} />
            <Stat value={data.journeys.length} label="מסעות חיים" meta="שבהם הנושא מופיע" accent={false} />
          </div>
        </div>
      </section>

      <div className="wrap">
        <section className="section">
          <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(260px, 1fr)', gap: 16 }}>
            <div className="viz-frame">
              <h3 style={{ marginBottom: 6 }}>מי עוסק ב{t.name}</h3>
              <Network nodes={data.nodes} links={data.links} height={420} labels="all" strength={-180} linkStyle={(k) => (k === 'process' ? { stroke: '#102A43', dash: '5 3' } : { stroke: '#b9c5cf' })} ariaLabel={`היחידות שעוסקות ב${t.name}`} />
              <Legend items={[...idx.atlas.groups.filter((g) => data.units.some((u) => u.group === g.id)).map((g) => ({ label: g.name, color: g.color, shape: 'dot' as const })), { label: 'קשר עבודה ישיר', color: '#102A43', shape: 'line' as const }]} />
            </div>
            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              <div className="card">
                <h4>חקיקה ומסגרות מרכזיות</h4>
                {t.frameworks.length ? (
                  <ul className="small" style={{ paddingInlineStart: 18, margin: '8px 0 0' }}>
                    {t.frameworks.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="small muted">לא צוינו.</p>
                )}
              </div>
              <div className="card">
                <h4>אוכלוסיות</h4>
                <div className="chips" style={{ marginTop: 8 }}>
                  {data.pops.map(([p]) => (
                    <PopulationChip key={p} id={p} />
                  ))}
                </div>
              </div>
              <div className="card">
                <h4>נושאים קרובים</h4>
                <div className="chips" style={{ marginTop: 8 }}>
                  {data.related.map((r) => (
                    <TopicChip key={r.x.id} id={r.x.id} />
                  ))}
                </div>
                <p className="tiny muted" style={{ marginTop: 8, marginBottom: 0 }}>
                  לפי מספר היחידות המשותפות.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <SectionHead title="היחידות בנושא" sub="לפי מספר העובדים בפועל. זה גודל היחידה כולה, לא רק של מי שעוסק בנושא." />
          <div className="grid g2">
            <div className="card">
              <BarList
                rows={[...data.units]
                  .sort((a, b) => (b.staff.actual ?? -1) - (a.staff.actual ?? -1))
                  .map((u) => ({ id: u.id, label: u.short, value: u.staff.actual, display: u.staff.actual != null ? fmt(u.staff.actual, 0) + ' עובדים' : undefined, color: idx.group.get(u.group)!.color, href: '/unit/' + u.id }))}
              />
              <SourceNote source="כרטיסיות היחידות" period="2026" />
            </div>
            <div className="card">
              <h4>תמהיל הפעילות בשירותי היחידות</h4>
              {data.acts.length ? (
                <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
                  <Donut parts={data.acts} size={170} label={<span><b className="num" style={{ fontSize: '1.4rem' }}>{data.services.length}</b><br />שירותים</span>} />
                  <div style={{ display: 'grid', gap: 4 }}>
                    {data.acts.map((a) => (
                      <Link key={a.id} to={'/activity?a=' + a.id} className="small" style={{ color: 'var(--ink)', display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: a.color }} />
                        {a.label} <span className="muted num">({a.value})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Empty>אין שירותים מפורטים בכרטיסיות של היחידות בנושא.</Empty>
              )}
              <SourceNote source="כרטיסיות היחידות; סיווג הפעילות של האטלס לפי מילות מפתח" note="סופרים שירותים, לא היקפים." />
            </div>
          </div>
        </section>

        {data.journeys.length > 0 && (
          <section className="section">
            <SectionHead title="מסעות חיים בנושא" />
            <div className="grid auto">
              {data.journeys.map((j) => (
                <Link key={j.id} to={'/journey/' + j.id} className="card">
                  <h3 style={{ fontFamily: 'var(--serif)' }}>{j.name}</h3>
                  <p className="small muted" style={{ margin: '6px 0 0' }}>
                    {j.story}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}

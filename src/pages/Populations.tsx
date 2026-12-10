import { Link } from 'react-router-dom';
import { HowToRead, PageHead, SectionHead, ShareButton, SourceNote, TopicChip } from '../components/ui';
import { useAtlas } from '../lib/data';
import { fmt } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { BarList, Heatmap } from '../viz/Charts';

export default function Populations() {
  useDocTitle('אוכלוסיות');
  const idx = useAtlas();
  const { atlas } = idx;
  const [p, setP] = useQueryState('p', atlas.populations[0].id);
  const pop = idx.population.get(p) ?? atlas.populations[0];
  const units = idx.unitsByPopulation.get(pop.id) ?? [];
  const journeys = idx.journeysByPopulation.get(pop.id) ?? [];
  const topics = new Map<string, number>();
  units.forEach((u) => u.topics.forEach((t) => topics.set(t, (topics.get(t) ?? 0) + 1)));

  return (
    <div className="wrap page">
      <PageHead kicker="עדשת האוכלוסיות" title="למי המשרד נותן מענה" lede="15 קבוצות באוכלוסייה, ואילו יחידות, נושאים ומסעות חיים פוגשים כל אחת מהן. בחרו קבוצה מהרשימה." />

      <div className="grid" style={{ gridTemplateColumns: 'minmax(240px, 320px) minmax(0, 1fr)', gap: 20, alignItems: 'start' }}>
        <div className="card" style={{ padding: 14 }}>
          <BarList
            rows={[...atlas.populations]
              .sort((a, b) => (idx.unitsByPopulation.get(b.id)?.length ?? 0) - (idx.unitsByPopulation.get(a.id)?.length ?? 0))
              .map((x) => ({ id: x.id, label: x.name, value: idx.unitsByPopulation.get(x.id)?.length ?? 0, display: `${idx.unitsByPopulation.get(x.id)?.length ?? 0} יחידות`, color: x.id === pop.id ? 'var(--gold)' : '#2459A6' }))}
            onPick={setP}
            selected={pop.id}
          />
          <SourceNote source="מיפוי עריכתי של Justice Atlas" />
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card pad-l fade-in" key={pop.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <h2>{pop.name}</h2>
              <ShareButton />
            </div>
            <p className="lede" style={{ fontSize: '1.02rem', marginTop: 8 }}>
              {pop.description}
            </p>
            <div className="grid g3" style={{ marginTop: 16 }}>
              <div>
                <div className="stat-value">{units.length}</div>
                <div className="stat-label">יחידות</div>
              </div>
              <div>
                <div className="stat-value">{journeys.length}</div>
                <div className="stat-label">מסעות חיים</div>
              </div>
              <div>
                <div className="stat-value">{topics.size}</div>
                <div className="stat-label">נושאים</div>
              </div>
            </div>
          </div>
          <div className="grid g2">
            <div className="card">
              <h4>היחידות שפוגשות את {pop.name}</h4>
              <div style={{ marginTop: 12 }}>
                <BarList rows={[...units].sort((a, b) => (b.staff.actual ?? -1) - (a.staff.actual ?? -1)).map((u) => ({ id: u.id, label: u.short, value: u.staff.actual, display: u.staff.actual != null ? fmt(u.staff.actual, 0) + ' עובדים' : undefined, color: idx.group.get(u.group)!.color, href: '/unit/' + u.id }))} />
              </div>
              <SourceNote source="כרטיסיות היחידות (עובדים); מיפוי עריכתי (שיוך)" period="2026" note="גודל היחידה כולה, לא רק של מי שמשרת את הקבוצה." />
            </div>
            <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
              <div className="card">
                <h4>מסעות חיים</h4>
                {journeys.length ? (
                  <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                    {journeys.map((j) => (
                      <Link key={j.id} to={'/journey/' + j.id}>
                        {j.name}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="small muted">אין מסע חיים שממופה לקבוצה הזו.</p>
                )}
              </div>
              <div className="card">
                <h4>נושאים</h4>
                <div className="chips" style={{ marginTop: 8 }}>
                  {[...topics.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .map(([t]) => (
                      <TopicChip key={t} id={t} />
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="section">
        <SectionHead title="כל האוכלוסיות מול כל היחידות" />
        <HowToRead>
          <ul>
            <li>נקודה מסמנת שהיחידה משרתת את הקבוצה, לפי המיפוי העריכתי. לחצו על שם כדי לעבור.</li>
          </ul>
        </HowToRead>
        <Heatmap
          rows={atlas.units.map((u) => ({ id: u.id, label: u.short, color: idx.group.get(u.group)!.color }))}
          cols={atlas.populations.map((x) => ({ id: x.id, label: x.name }))}
          value={(r, c) => (idx.unit.get(r)!.populations.includes(c) ? 1 : 0)}
          rowHref={(id) => '/unit/' + id}
          colHref={(id) => '/populations?p=' + id}
          color="#E88D54"
          corner="יחידה / אוכלוסייה"
        />
        <SourceNote source="מיפוי עריכתי של Justice Atlas" />
      </section>
    </div>
  );
}

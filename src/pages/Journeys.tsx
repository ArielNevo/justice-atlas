import { Link } from 'react-router-dom';
import { HowToRead, PageHead, PopulationChip, SectionHead, SourceNote } from '../components/ui';
import { useAtlas } from '../lib/data';
import { useDocTitle } from '../lib/hooks';
import { Heatmap } from '../viz/Charts';

export default function Journeys() {
  useDocTitle('מסעות חיים');
  const idx = useAtlas();
  const { atlas } = idx;
  const unitsIn = new Set(atlas.journeys.flatMap((j) => j.steps.flatMap((s) => s.units)));
  const units = atlas.units.filter((u) => unitsIn.has(u.id));

  return (
    <div className="wrap page">
      <PageHead kicker="עדשת מסעות החיים" title="איפה משרד המשפטים פוגש אותי?" lede="רוב האנשים לא יודעים איזו יחידה במשרד עוסקת במה. הם יודעים מה קורה להם: קונים דירה, מאבדים אדם קרוב, נקלעים לחובות. כאן המשרד מסודר לפי אירועי החיים." />

      <div className="grid auto">
        {atlas.journeys.map((j) => {
          const u = new Set(j.steps.flatMap((s) => s.units));
          return (
            <Link key={j.id} to={'/journey/' + j.id} className="card" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
              <h2 style={{ fontSize: '1.45rem' }}>{j.name}</h2>
              <p className="small" style={{ margin: 0, color: 'var(--ink-2)' }}>
                {j.story}
              </p>
              <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 4 }}>
                {j.steps.map((s, i) => (
                  <li key={i} className="small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ width: 20, height: 20, borderRadius: 10, background: idx.group.get(idx.unit.get(s.units[0])?.group ?? '')?.color ?? '#999', color: '#fff', fontSize: '0.7rem', display: 'grid', placeItems: 'center', fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                    {s.title}
                  </li>
                ))}
              </ol>
              <div className="tiny muted">{u.size} יחידות לאורך המסע</div>
            </Link>
          );
        })}
      </div>

      <section className="section">
        <SectionHead title="מי מלווה את המסעות" sub="בכמה צעדים בכל מסע משתתפת כל יחידה. יחידה שמופיעה בהרבה מסעות היא צומת מרכזי בחיי הציבור." />
        <HowToRead>
          <ul>
            <li>כל שורה היא יחידה, וכל עמודה היא מסע. המספר הוא מספר הצעדים במסע שבהם היחידה משתתפת.</li>
          </ul>
        </HowToRead>
        <Heatmap
          rows={units.map((u) => ({ id: u.id, label: u.short, color: idx.group.get(u.group)!.color }))}
          cols={atlas.journeys.map((j) => ({ id: j.id, label: j.name }))}
          value={(r, c) => idx.journey.get(c)!.steps.filter((s) => s.units.includes(r)).length}
          rowHref={(id) => '/unit/' + id}
          colHref={(id) => '/journey/' + id}
          cellTitle={(r, c, v) => (v ? `${idx.unit.get(r)!.short} · ${idx.journey.get(c)!.name}: ${v} צעדים` : '')}
          color="#319C9B"
          corner="יחידה / מסע"
        />
        <SourceNote source="מיפוי עריכתי של Justice Atlas, מקושר לשירותים בכרטיסיות" note="המסעות מתארים מסלול אופייני, ואינם ייעוץ משפטי." />
      </section>

      <section className="section">
        <SectionHead title="למי המסעות מיועדים" />
        <div className="chips">
          {atlas.populations.map((p) => (
            <PopulationChip key={p.id} id={p.id} />
          ))}
        </div>
      </section>
    </div>
  );
}

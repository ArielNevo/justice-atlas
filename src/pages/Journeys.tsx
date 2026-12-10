import { Link } from 'react-router-dom';
import { HowToRead, Icon, PageHead, PopulationChip, SectionHead, SourceNote } from '../components/ui';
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
      <PageHead kicker="השפעה · מסעות חיים" title="איפה משרד המשפטים פוגש אותי?" lede="רוב האנשים לא יודעים איזו יחידה במשרד עוסקת במה. הם יודעים מה קורה להם: קונים דירה, מאבדים אדם קרוב, נקלעים לחובות. כאן המשרד מסודר לפי אירועי החיים." />

      <p className="disclaimer" role="note">
        <Icon name="info" /> {atlas.editorial.journeyDisclaimer}
      </p>
      <div className="journey-legend small muted" aria-label="מקרא">
        <span className="jl-bar" aria-hidden>
          {['legal', 'authorities', 'rights'].map((g) => (
            <i key={g} style={{ background: idx.group.get(g)?.color }} />
          ))}
        </span>
        כל קטע בפס הוא צעד במסע, והצבע שלו הוא הקבוצה הארגונית של היחידה שמובילה את הצעד.
      </div>

      {atlas.editorial.journeyGroups.map((g) => (
        <section key={g.id} className="journey-group" aria-labelledby={'jg-' + g.id}>
          <h2 id={'jg-' + g.id} className="jg-title">{g.name}</h2>
          <div className="jg-grid">
            {g.journeys.map((jid) => {
              const j = idx.journey.get(jid);
              if (!j) return null;
              const u = new Set(j.steps.flatMap((s) => s.units));
              return (
                <Link key={j.id} to={'/journey/' + j.id} className="card journey-card">
                  <h3>{j.name}</h3>
                  <p className="small">{j.story}</p>
                  <div className="jbar" aria-hidden>
                    {j.steps.map((s, i) => {
                      const grp = idx.group.get(idx.unit.get(s.units[0])?.group ?? '');
                      return <span key={i} title={`צעד ${i + 1}: ${s.title} · ${grp?.name ?? ''}`} style={{ background: grp?.color ?? '#ccc' }} />;
                    })}
                  </div>
                  <ol className="jsteps">
                    {j.steps.map((s, i) => (
                      <li key={i} className="small">
                        <span className="n" style={{ background: idx.group.get(idx.unit.get(s.units[0])?.group ?? '')?.color ?? '#999' }}>{i + 1}</span>
                        {s.title}
                      </li>
                    ))}
                  </ol>
                  <div className="tiny muted">
                    {j.steps.length} צעדים · {u.size} יחידות
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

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

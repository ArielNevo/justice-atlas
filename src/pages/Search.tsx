import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/ui';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { buildSearch, groupHits, typePlural } from '../lib/search';

export default function Search() {
  useDocTitle('חיפוש');
  const idx = useAtlas();
  const search = useMemo(() => buildSearch(idx), [idx]);
  const [q, setQ] = useQueryState('q', '');
  const hits = useMemo(() => search(q, 200), [q, search]);
  const groups = useMemo(() => groupHits(hits, 50), [hits]);

  return (
    <div className="wrap page">
      <PageHead kicker="חיפוש" title="מה אתם מחפשים?" lede="בכל היחידות, האנשים, השירותים, הנושאים, מסעות החיים, הזכויות, התובנות והמונחים. התוצאות מקובצות לפי סוג." />
      <div className="search-box" style={{ maxWidth: 760 }}>
        <label htmlFor="q" className="sr-only">
          מה לחפש
        </label>
        <input id="q" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="למשל: ירושה, הלבנת הון, נגישות, אפוסטיל…" />
      </div>
      {q.trim().length >= 2 && (
        <p className="small muted" style={{ marginTop: 12 }}>
          {hits.length} תוצאות{groups.length ? ': ' : ''}
          {groups.map((g, i) => (
            <span key={g.type}>
              {i > 0 && ' · '}
              <a href={'#g-' + i} onClick={(e) => (e.preventDefault(), document.getElementById('g-' + i)?.scrollIntoView({ behavior: 'smooth' }))}>
                {g.hits.length} {typePlural(g.type)}
              </a>
            </span>
          ))}
        </p>
      )}
      {q.trim().length < 2 ? (
        <div className="card result muted" style={{ marginTop: 12, maxWidth: 900 }}>
          הקלידו לפחות שתי אותיות. אפשר גם מילים מהיומיום, כמו "טאבו", "ירושה" או "סניגוריה".
        </div>
      ) : hits.length === 0 ? (
        <div className="card result muted" style={{ marginTop: 12, maxWidth: 900 }}>
          לא נמצאו תוצאות ל"{q}". נסו מילה אחרת, או חלק ממנה.
        </div>
      ) : (
        groups.map((g, gi) => (
          <section key={g.type} id={'g-' + gi} className="anchor" style={{ maxWidth: 900, marginTop: 18 }}>
            <h2 className="search-group-h">{typePlural(g.type)}</h2>
            <div className="card" style={{ padding: 0 }}>
              {g.hits.map((h, i) => (
                <Link key={i} to={h.href} className="result">
                  <b>{h.title}</b>
                  <span className="small muted">{h.snippet ?? h.sub}</span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

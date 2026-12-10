import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/ui';
import { useAtlas } from '../lib/data';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { buildSearch } from '../lib/search';

export default function Search() {
  useDocTitle('חיפוש');
  const idx = useAtlas();
  const search = useMemo(() => buildSearch(idx), [idx]);
  const [q, setQ] = useQueryState('q', '');
  const hits = useMemo(() => search(q, 200), [q, search]);
  const types = [...new Set(hits.map((h) => h.type))];

  return (
    <div className="wrap page">
      <PageHead kicker="חיפוש" title="חיפוש באטלס" lede="בכל היחידות, השירותים, משימות 2026, הנושאים, מסעות החיים, האוכלוסיות, הערכים והמונחים." />
      <div className="search-box" style={{ maxWidth: 760 }}>
        <label htmlFor="q" className="sr-only">
          מה לחפש
        </label>
        <input id="q" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="למשל: ירושה, הלבנת הון, נגישות, אפוסטיל…" />
      </div>
      {q.trim().length >= 2 && (
        <p className="small muted" style={{ marginTop: 12 }}>
          {hits.length} תוצאות{types.length ? ': ' + types.map((t) => `${hits.filter((h) => h.type === t).length} ${t}`).join(' · ') : ''}
        </p>
      )}
      <div className="card" style={{ padding: 0, marginTop: 12, maxWidth: 900 }}>
        {q.trim().length < 2 ? (
          <div className="result muted">הקלידו לפחות שתי אותיות.</div>
        ) : hits.length === 0 ? (
          <div className="result muted">לא נמצאו תוצאות ל"{q}". נסו מילה אחרת, או חלק ממנה.</div>
        ) : (
          hits.map((h, i) => (
            <Link key={i} to={h.href} className="result">
              <span>
                <span className="tag" style={{ marginInlineEnd: 8 }}>
                  {h.type}
                </span>
                <b>{h.title}</b>
              </span>
              <span className="small muted">{h.snippet ?? h.sub}</span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

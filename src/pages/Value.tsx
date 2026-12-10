import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { HowToRead, PageHead, SectionHead, Seg, SourceNote, UnitChip, VizActions } from '../components/ui';
import { useAtlas } from '../lib/data';
import { showValue } from '../lib/format';
import { useDocTitle, useQueryState } from '../lib/hooks';
import { Heatmap, Sankey } from '../viz/Charts';

const VALUE_COLOR = '#F4BF36';

export default function Value() {
  useDocTitle('ערך ציבורי');
  const idx = useAtlas();
  const { atlas } = idx;
  const [v, setV] = useQueryState('v', '');
  const [from, setFrom] = useQueryState('from', 'groups');
  const ref = useRef<HTMLDivElement>(null);
  const val = v ? idx.value.get(v) : undefined;

  const left =
    from === 'groups'
      ? atlas.groups.map((g) => ({ id: 'g:' + g.id, label: g.name, color: g.color }))
      : atlas.domains.map((d) => ({ id: 'd:' + d.id, label: d.name, color: d.color }));
  const right = atlas.values.map((x) => ({ id: 'v:' + x.id, label: x.name, color: VALUE_COLOR, href: '/value?v=' + x.id }));
  const flows: { a: string; b: string; v: number; tip?: string }[] = [];
  if (from === 'groups') {
    for (const g of atlas.groups)
      for (const x of atlas.values) {
        const n = atlas.units.filter((u) => u.group === g.id && u.values.includes(x.id)).length;
        if (n) flows.push({ a: 'g:' + g.id, b: 'v:' + x.id, v: n, tip: `${n} יחידות` });
      }
  } else {
    for (const d of atlas.domains)
      for (const x of atlas.values) {
        const units = atlas.units.filter((u) => u.values.includes(x.id) && u.topics.some((t) => idx.topic.get(t)!.domain === d.id));
        if (units.length) flows.push({ a: 'd:' + d.id, b: 'v:' + x.id, v: units.length, tip: `${units.length} יחידות` });
      }
  }

  const units = val ? idx.unitsByValue.get(val.id) ?? [] : [];
  const svc = units
    .flatMap((u) => u.services.filter((s) => s.kind === 'activity' && s.metrics.opened?.['2025']?.v))
    .sort((a, b) => (b.metrics.opened!['2025'].v ?? 0) - (a.metrics.opened!['2025'].v ?? 0))
    .slice(0, 8);

  return (
    <div className="wrap page">
      <PageHead kicker="עדשת הערך הציבורי" title="איזה ערך נוצר לציבור" lede="מהעשייה של היחידות אל הערכים שהיא משרתת: שלטון החוק, ודאות משפטית, נגישות לצדק, אמון הציבור ועוד. זוהי שכבה פרשנית, והיא מסומנת ככזו." />

      <div className="toolbar">
        <Seg
          label="מקור הזרימה"
          value={from}
          onChange={setFrom}
          options={[
            { id: 'groups', label: 'מקבוצות יחידות' },
            { id: 'domains', label: 'מתחומי נושא' },
          ]}
        />
        <span className="spacer" />
        <VizActions target={() => ref.current} name="justice-atlas-public-value" title="מהעשייה אל הערך הציבורי" source="מיפוי עריכתי של Justice Atlas" csv={() => [['מקור', 'ערך', 'מספר יחידות'], ...flows.map((f) => [[...left].find((l) => l.id === f.a)?.label ?? '', right.find((r) => r.id === f.b)?.label ?? '', f.v])]} />
      </div>

      <div className="viz-frame" ref={ref}>
        <HowToRead>
          <ul>
            <li>מימין: {from === 'groups' ? 'קבוצות היחידות' : 'תחומי הנושאים'}. משמאל: הערכים הציבוריים.</li>
            <li>עובי הזרם הוא מספר היחידות שמשויכות לערך. יחידה יכולה לשרת כמה ערכים, ולכן היא נספרת בכמה זרמים.</li>
            <li>השיוך לערכים הוא פרשנות של האטלס, ולא מדידה של תוצאות או השפעה.</li>
          </ul>
        </HowToRead>
        <Sankey left={left} right={right} flows={flows} height={560} ariaLabel="זרימה מקבוצות היחידות לערכים ציבוריים" />
        <SourceNote source="מיפוי עריכתי של Justice Atlas (יחידה↔ערך)" note="לחצו על ערך כדי לראות אילו יחידות ושירותים מאחוריו." />
      </div>

      <section className="section">
        <SectionHead title="הערכים" sub="בחרו ערך כדי לראות את שרשרת הערך שלו" />
        <div className="chips">
          {atlas.values.map((x) => (
            <button key={x.id} type="button" className="chip" aria-pressed={x.id === v} onClick={() => setV(x.id === v ? '' : x.id)}>
              {x.name} <span className="muted num">({idx.unitsByValue.get(x.id)?.length ?? 0})</span>
            </button>
          ))}
        </div>
        {val ? (
          <div className="grid g3 fade-in" key={val.id} style={{ marginTop: 18 }}>
            <div className="card" style={{ borderTop: `5px solid ${VALUE_COLOR}` }}>
              <div className="kicker">הערך</div>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.4rem', margin: '6px 0' }}>{val.name}</h3>
              <p className="small">{val.description}</p>
            </div>
            <div className="card">
              <div className="kicker">מי יוצר אותו</div>
              <div className="chips" style={{ marginTop: 10 }}>
                {units.map((u) => (
                  <UnitChip key={u.id} id={u.id} />
                ))}
              </div>
            </div>
            <div className="card">
              <div className="kicker">דרך אילו שירותים (הגדולים ב-2025)</div>
              {svc.length ? (
                <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
                  {svc.map((s) => (
                    <Link key={s.id} to={`/unit/${s.unit}#svc-${s.id.split(':')[1]}`} className="small" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: 'var(--ink)' }}>
                      <span>{s.name}</span>
                      <b className="num">{showValue(s.metrics.opened!['2025'])}</b>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="small muted" style={{ marginTop: 10 }}>
                  ליחידות האלה אין נתוני היקף לשירותים ב-2025.
                </p>
              )}
              <p className="tiny muted" style={{ marginTop: 10, marginBottom: 0 }}>
                כל יחידה סופרת אחרת. המספרים מוצגים זה לצד זה, לא לסיכום.
              </p>
            </div>
          </div>
        ) : null}
      </section>

      <section className="section">
        <SectionHead title="ערכים × יחידות" />
        <Heatmap
          rows={atlas.units.map((u) => ({ id: u.id, label: u.short, color: idx.group.get(u.group)!.color }))}
          cols={atlas.values.map((x) => ({ id: x.id, label: x.name }))}
          value={(r, c) => (idx.unit.get(r)!.values.includes(c) ? 1 : 0)}
          rowHref={(id) => '/unit/' + id}
          colHref={(id) => '/value?v=' + id}
          color="#D99A1E"
          corner="יחידה / ערך"
        />
        <SourceNote source="מיפוי עריכתי של Justice Atlas" />
      </section>

      <section className="section">
        <SectionHead title="מהערכים אל היעדים" sub="היעדים האסטרטגיים של המשרד, כפי שהוגדרו במסמך הידע המרכז" />
        <div className="grid auto-s">
          {atlas.ministry.goals.map((g, i) => (
            <div key={g.goal} className="card" style={{ padding: 16 }}>
              <div className="tiny muted">יעד {i + 1}</div>
              <b>{g.goal}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import { Icon, PopulationChip, SectionHead, ShareButton, SourceNote, TopicChip, UnitChip } from '../components/ui';
import { Breadcrumbs } from '../components/Depth';
import { useAtlas } from '../lib/data';
import { fmt, fmtPct, showValue } from '../lib/format';
import { useDocTitle } from '../lib/hooks';
import type { Service } from '../lib/types';
import NotFound from './NotFound';

function latest(s: Service) {
  for (const y of ['2025', '2024', '2026']) {
    const v = s.metrics.opened?.[y];
    if (v) return { y, v };
  }
  return null;
}

export default function JourneyPage() {
  const { id = '' } = useParams();
  const idx = useAtlas();
  const j = idx.journey.get(id);
  useDocTitle(j?.name ?? 'מסע חיים');
  if (!j) return <NotFound what="מסע חיים" />;
  const units = [...new Set(j.steps.flatMap((s) => s.units))];
  const others = idx.atlas.journeys.filter((x) => x.id !== j.id && x.steps.some((s) => s.units.some((u) => units.includes(u))));

  return (
    <div className="wrap page">
      <Breadcrumbs items={[{ label: 'השפעה', to: '/#family-impact' }, { label: 'מסעות חיים', to: '/journeys' }, { label: j.name }]} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start', margin: '10px 0 26px' }}>
        <div style={{ maxWidth: 780 }}>
          <div className="kicker">מסע חיים</div>
          <h1 style={{ marginTop: 8 }}>{j.name}</h1>
          <p className="lede" style={{ marginTop: 10 }}>
            {j.story}
          </p>
          <p className="disclaimer" role="note">
            <Icon name="info" /> {idx.atlas.editorial.journeyDisclaimer}
          </p>
        </div>
        <ShareButton />
      </div>

      <div className="split">
        <div className="journey-path" role="list">
          {j.steps.map((s, i) => {
            const svcs = s.services.map((sid) => idx.service.get(sid)).filter(Boolean) as Service[];
            return (
              <div key={i} className="step fade-in" role="listitem" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="step-n" style={{ background: idx.group.get(idx.unit.get(s.units[0])?.group ?? '')?.color }}>
                  {i + 1}
                </div>
                <div className="card">
                  <h3 style={{ fontFamily: 'var(--serif)', fontSize: '1.25rem' }}>{s.title}</h3>
                  <p style={{ margin: '6px 0 10px', color: 'var(--ink-2)' }}>{s.text}</p>
                  <div className="chips">
                    {s.units.map((u) => (
                      <UnitChip key={u} id={u} />
                    ))}
                  </div>
                  {svcs.length > 0 && (
                    <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                      {svcs.map((sv) => {
                        const l = latest(sv);
                        const cr = sv.cr['2025'] ?? sv.cr['2024'];
                        return (
                          <Link key={sv.id} to={`/unit/${sv.unit}#svc-${sv.id.split(':')[1]}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, background: '#f6f2e7', borderRadius: 8, padding: '8px 12px', color: 'var(--ink)', flexWrap: 'wrap' }}>
                            <span className="small" style={{ fontWeight: 600 }}>
                              {sv.name}
                            </span>
                            <span className="small muted">
                              {l ? (
                                <>
                                  <b className="num" style={{ color: 'var(--ink)' }}>{l.v.status === 'num' ? showValue(l.v) : l.v.raw}</b> נפתחו ב-{l.y}
                                </>
                              ) : (
                                'אין נתון היקף'
                              )}
                              {cr != null && <> · קצב סגירה {fmtPct(cr, 0)}</>}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <SourceNote source="מיפוי עריכתי של Justice Atlas; נתוני השירותים מכרטיסיות היחידות" period="2024–2025" note="המסע מתאר מסלול אופייני, ואינו ייעוץ משפטי. כל יחידה סופרת 'תיק' בדרכה, ולכן אין לחבר את המספרים." />
        </div>

        <aside className="card panel">
          <h3>במבט אחד</h3>
          <dl className="kv">
            <dt>צעדים</dt>
            <dd className="num">{j.steps.length}</dd>
            <dt>יחידות</dt>
            <dd className="num">{units.length}</dd>
            <dt>עובדים ביחידות</dt>
            <dd className="num">{fmt(units.reduce((s, u) => s + (idx.unit.get(u)?.staff.actual ?? 0), 0), 0)}</dd>
          </dl>
          <h4 style={{ marginTop: 14 }}>למי</h4>
          <div className="chips" style={{ marginTop: 6 }}>
            {j.populations.map((p) => (
              <PopulationChip key={p} id={p} />
            ))}
          </div>
          <h4 style={{ marginTop: 14 }}>נושאים</h4>
          <div className="chips" style={{ marginTop: 6 }}>
            {j.topics.map((t) => (
              <TopicChip key={t} id={t} />
            ))}
          </div>
          {others.length > 0 && (
            <>
              <div className="divider" />
              <SectionHead title={<span style={{ fontSize: '1rem', fontFamily: 'var(--sans)' }}>מסעות עם יחידות משותפות</span>} />
              <div style={{ display: 'grid', gap: 6 }}>
                {others.map((o) => (
                  <Link key={o.id} to={'/journey/' + o.id} className="small">
                    {o.name}
                  </Link>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

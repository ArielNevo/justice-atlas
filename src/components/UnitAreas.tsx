import { Link } from 'react-router-dom';
import { useAtlas } from '../lib/data';
import Art from './Art';
import { UnitEmblem } from './Emblem';
import { Icon } from './ui';

/** הכניסה הראשונה ליחידות: תחומים עם ציור ומשפט אחד, ולחיצה פותחת את הפירוט של היחידות שבתחום */
export default function UnitAreas({ open, onOpen }: { open: string; onOpen: (id: string) => void }) {
  const idx = useAtlas();
  const { areas, org } = idx.atlas.story;
  const outside = org.children.filter((n) => n.independent);
  return (
    <>
      <ul className="areas">
        {areas.map((a) => {
          const on = open === a.id;
          const units = a.units.map((id) => idx.unit.get(id)!);
          return [
            <li key={a.id}>
              <button type="button" className={'area-card' + (on ? ' on' : '')} aria-expanded={on} aria-controls={on ? 'area-' + a.id : undefined} onClick={() => onOpen(on ? '' : a.id)}>
                <span className="area-art"><Art name={`domains/${a.art}`} alt="" eager /></span>
                <span className="area-body">
                  <b className="area-name">{a.name}</b>
                  <span className="area-lead">{a.lead}</span>
                  <span className="area-go">
                    {on ? 'לסגור' : `להכיר את ${units.length} היחידות`} <Icon name="chevron" />
                  </span>
                </span>
              </button>
            </li>,
            on && (
              <li key={a.id + '-detail'} className="area-detail card" id={'area-' + a.id}>
                <div className="area-intro">
                  <h2>{a.name}</h2>
                  <p>{a.lead}</p>
                  <p className="area-meet"><b>{a.meetLabel ?? 'מתי פוגשים אותן?'}</b> {a.meet}</p>
                </div>
                <ul className="area-units">
                  {units.map((u) => (
                    <li key={u.id}>
                      <Link to={'/unit/' + u.id} className="area-unit">
                        <UnitEmblem unit={u} size={40} />
                        <span>
                          <b>{u.short}</b>
                          <span className="small">{u.story?.guard}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ),
          ];
        })}
      </ul>
      {outside.length > 0 && (
        <section className="areas-outside card" aria-labelledby="areas-outside">
          <h2 id="areas-outside">לצד המשרד: יחידות עצמאיות באחריות השר</h2>
          <p className="small">הן אינן כפופות למנהל הכללי של המשרד.</p>
          <div className="chips">
            {outside.map((n) => (
              <Link key={n.id} className="chip" to={n.unit ? '/unit/' + n.unit : '/rights#map'}>{n.name}</Link>
            ))}
          </div>
        </section>
      )}
      <p className="small muted">התיאורים הם ניסוח עריכתי של האטלס. החלוקה לתחומים מבוססת על המבנה הארגוני.</p>
    </>
  );
}

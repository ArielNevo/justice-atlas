import { Link } from 'react-router-dom';
import type { Manager } from '../lib/types';
import { Glyph } from './Emblem';
import { VaultImg } from './Vault';

/** רשימה קצרה של בעלי תפקידים, כל אחד עם קישור לדף האישי */
export default function TeamList({ people }: { people: Manager[] }) {
  return (
    <ul className="team-list">
      {people.map((m) => (
        <li key={m.n}>
          <Link to={'/person/' + m.n} className="mini-manager">
            {m.portrait ? <VaultImg path={m.portrait} alt="" /> : <span className="mini-manager-ph"><Glyph name="users" size={20} /></span>}
            <div>
              <div className="small"><b>{m.name}</b></div>
              <div className="tiny muted">{m.role}</div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

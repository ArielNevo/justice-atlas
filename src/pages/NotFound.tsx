import { Link } from 'react-router-dom';

export default function NotFound({ what }: { what?: string }) {
  return (
    <div className="wrap page">
      <div className="card pad-l" style={{ maxWidth: 620 }}>
        <div className="kicker">לא נמצא</div>
        <h1 style={{ fontSize: '2rem', marginTop: 8 }}>{what ? `לא מצאנו את ה${what} שחיפשתם` : 'העמוד לא נמצא'}</h1>
        <p className="muted" style={{ marginTop: 10 }}>
          ייתכן שהקישור ישן או שגוי. אפשר לחזור לדף הבית או לחפש באטלס.
        </p>
        <div className="chips" style={{ gap: 10 }}>
          <Link to="/" className="btn primary">
            לדף הבית
          </Link>
          <Link to="/search" className="btn">
            לחיפוש
          </Link>
        </div>
      </div>
    </div>
  );
}

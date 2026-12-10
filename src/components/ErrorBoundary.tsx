import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** כדי שתקלה בעמוד אחד לא תשאיר מסך ריק */
export default class ErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="wrap page">
        <div className="card pad-l" style={{ maxWidth: 640 }}>
          <div className="kicker">תקלה בתצוגה</div>
          <h2 style={{ marginTop: 8 }}>משהו השתבש בעמוד הזה</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            הנתונים עצמם לא נפגעו. נסו לחזור לדף הבית או לרענן את העמוד. אם התקלה חוזרת, ספרו ליחידת ה-CDO באיזה עמוד היא הופיעה.
          </p>
          <p className="tiny muted">{this.state.error.message}</p>
          <a href="#/" className="btn primary">
            לדף הבית
          </a>
        </div>
      </div>
    );
  }
}

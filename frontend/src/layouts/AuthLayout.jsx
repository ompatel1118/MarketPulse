import { Link } from 'react-router-dom'

export default function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <section className="auth-brand-panel" aria-label="MarketPulse overview">
        <Link className="auth-brand" to="/login" aria-label="MarketPulse home">
          <span className="auth-brand-mark" aria-hidden="true">M</span>
          <span>Market<span>Pulse</span></span>
        </Link>
        <div className="auth-brand-message">
          <span className="auth-eyebrow">Sales intelligence, clearly</span>
          <h1>Make every market signal count.</h1>
          <p>Bring your sales and marketing work into one focused workspace.</p>
        </div>
        <p className="auth-brand-footer">A clearer view of what comes next.</p>
      </section>
      <section className="auth-content">
        <div className="auth-content-inner">
          <Link className="auth-mobile-brand" to="/login" aria-label="MarketPulse home">
            <span className="auth-brand-mark" aria-hidden="true">M</span>
            <span>Market<span>Pulse</span></span>
          </Link>
          {children}
          <p className="auth-privacy-note">Your session is protected with an HTTP-only cookie. Never share your password or reset link.</p>
        </div>
      </section>
    </main>
  )
}

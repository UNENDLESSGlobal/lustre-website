import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import '../styles/landing.css'

export default function NotFound({
  title = 'Shop not found',
  message = 'We could not find a shop at this link. It may have moved or is not published yet.',
  showNavbar = true,
}) {
  return (
    <div className="lustre-landing-shell">
      {showNavbar && <LandingNavbar />}
      <main className="l-section" style={{ paddingTop: showNavbar ? 132 : 56 }}>
        <div className="l-container">
          <div className="l-legal-card" style={{ maxWidth: 540, textAlign: 'center' }}>
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> 404
            </span>
            <h1 className="l-h3">{title}</h1>
            <p className="l-card-body" style={{ marginBottom: 24 }}>
              {message}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <Link className="l-btn l-btn-primary" to="/">
                Go to Lustre Home
              </Link>
              <Link className="l-btn l-btn-outline" to="/download">
                Download App
              </Link>
            </div>
          </div>
        </div>
      </main>
      {showNavbar && <LandingFooter />}
    </div>
  )
}

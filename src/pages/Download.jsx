import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { DownloadExperiencePanel } from '../components/DownloadModal'
import '../styles/landing.css'

export default function Download() {
  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <div style={{ maxWidth: 700, margin: '0 auto 20px' }}>
            <Link
              to="/"
              style={{
                color: '#99a0b0',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              ← Back to Lustre
            </Link>
          </div>
          <div
            className="l-legal-card"
            style={{ maxWidth: 700, padding: '30px' }}
          >
            <DownloadExperiencePanel />
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

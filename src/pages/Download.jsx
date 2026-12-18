import { Link, useSearchParams } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { DownloadExperiencePanel } from '../components/DownloadModal'
import '../styles/landing.css'

export default function Download() {
  const [params] = useSearchParams()
  const arch = params.get('arch') || 'arm64-v8a'
  const mirrorPending = params.get('mirror') === 'pending'

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <div style={{ maxWidth: 740, margin: '0 auto 20px' }}>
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
            style={{ maxWidth: 740, padding: '30px' }}
          >
            <DownloadExperiencePanel
              initialArch={arch}
              mirrorPending={mirrorPending}
            />
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

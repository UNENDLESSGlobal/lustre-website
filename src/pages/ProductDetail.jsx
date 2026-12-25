import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import DownloadModal from '../components/DownloadModal'
import { LUSTRE_CONTACT_EMAIL } from '../lib/downloadConfig'
import '../styles/landing.css'

export default function ProductDetail() {
  const { id = 'customised' } = useParams()
  const [downloadOpen, setDownloadOpen] = useState(false)
  const label = id.replace(/-/g, ' ')

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar onOpenDownload={() => setDownloadOpen(true)} />
      <main className="l-section" style={{ paddingTop: 132 }}>
        <div className="l-container">
          <div className="l-legal-card" style={{ maxWidth: 660, textAlign: 'center' }}>
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> LUSTRE HARDWARE · ₹199
            </span>
            <h1 className="l-h2" style={{ textTransform: 'capitalize', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
              {label} QR Stand
            </h1>
            <p className="l-lead" style={{ marginBottom: 26 }}>
              6 mm precision-cut sunboard QR stand with rounded corners, linked directly to your{' '}
              <code>connectlustre.pages.dev/@username</code> storefront or loyalty join page.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <a
                href={`mailto:${LUSTRE_CONTACT_EMAIL}?subject=${encodeURIComponent(`Order inquiry: ${label} QR Stand`)}`}
                className="l-btn l-btn-primary"
              >
                Order via Email
              </a>
              <Link to="/products" className="l-btn l-btn-outline">
                Back to QR Stands
              </Link>
            </div>
          </div>
        </div>
      </main>
      <LandingFooter onOpenDownload={() => setDownloadOpen(true)} />
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  )
}

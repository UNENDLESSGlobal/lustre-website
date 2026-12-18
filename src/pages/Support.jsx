import { useState } from 'react'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import DownloadModal from '../components/DownloadModal'
import { LUSTRE_CONTACT_EMAIL } from '../lib/downloadConfig'
import '../styles/landing.css'

export default function Support() {
  const [downloadOpen, setDownloadOpen] = useState(false)

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar onOpenDownload={() => setDownloadOpen(true)} />
      <main className="l-section" style={{ paddingTop: 132 }}>
        <div className="l-container">
          <div className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> SUPPORT
            </span>
            <h1 className="l-h2">
              How can we help?
              <span className="l-h2-muted">Direct team support.</span>
            </h1>
            <p className="l-lead">
              Need help connecting Google Drive, claiming your shop @username, setting up loyalty
              rewards, or ordering custom QR stands? Reach out anytime.
            </p>
          </div>

          <div
            className="l-legal-card"
            style={{ maxWidth: 620, textAlign: 'center', padding: '36px 28px' }}
          >
            <h2 style={{ marginTop: 0 }}>Email Lustre Support</h2>
            <p>We typically reply within 24 hours for app setup, Drive verification, and orders.</p>
            <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} className="l-btn l-btn-primary">
                {LUSTRE_CONTACT_EMAIL}
              </a>
              <button
                type="button"
                onClick={() => setDownloadOpen(true)}
                className="l-btn l-btn-outline"
              >
                Download Latest APK (v1.1.1)
              </button>
            </div>
          </div>
        </div>
      </main>
      <LandingFooter onOpenDownload={() => setDownloadOpen(true)} />
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  )
}

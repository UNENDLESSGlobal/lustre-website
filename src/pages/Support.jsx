import LandingNavbar, { DownloadActionButton } from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_INSTAGRAM,
  LUSTRE_CONTACT_INSTAGRAM_URL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../lib/downloadConfig'
import '../styles/landing.css'

export default function Support() {
  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 132 }}>
        <div className="l-container">
          <div className="l-section-head">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> Support
            </span>
            <h1 className="l-h2">
              Need help with Lustre?
            </h1>
            <p className="l-lead">
              Reach out for help setting up your shop website, table QR codes, loyalty points, or
              Google Drive backup.
            </p>
          </div>

          <div
            className="l-legal-card"
            style={{ maxWidth: 620, textAlign: 'center', padding: '36px 28px', margin: '0 auto' }}
          >
            <div style={{ display: 'grid', gap: 12 }}>
              <a
                href={LUSTRE_CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="l-btn l-btn-primary"
              >
                WhatsApp: {LUSTRE_CONTACT_WHATSAPP}
              </a>
              <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} className="l-btn l-btn-outline">
                Email: {LUSTRE_CONTACT_EMAIL}
              </a>
              <a
                href={LUSTRE_CONTACT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="l-btn l-btn-outline"
              >
                Instagram: {LUSTRE_CONTACT_INSTAGRAM}
              </a>
              <div style={{ paddingTop: 8 }}>
                <DownloadActionButton
                  className="l-btn l-btn-outline"
                  style={{ width: '100%' }}
                  label="Download app"
                  comingSoonLabel="Download coming soon"
                />
              </div>
            </div>
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

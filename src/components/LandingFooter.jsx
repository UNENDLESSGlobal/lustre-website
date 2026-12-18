import { Link, useLocation } from 'react-router-dom'
import { LustreBrandMark } from './LandingNavbar'
import { LUSTRE_CONTACT_EMAIL } from '../lib/downloadConfig'

export default function LandingFooter({ onOpenDownload }) {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const sectionHref = (id) => (isHome ? `#${id}` : `/#${id}`)

  return (
    <footer className="l-footer">
      <div className="l-container">
        <div className="l-footer-grid">
          <div>
            <Link to="/" className="l-brand" style={{ marginBottom: 14 }}>
              <LustreBrandMark size={20} />
              <span>Lustre</span>
            </Link>
            <p className="l-card-body" style={{ maxWidth: 280 }}>
              The Android app for local businesses to run mobile-first websites, QR menus, and
              customer loyalty—with zero marketplace commissions.
            </p>
          </div>

          <div>
            <h4 className="l-footer-heading">Navigation</h4>
            <ul className="l-footer-links">
              <li>
                <a href={sectionHref('benefits')}>Why It Matters</a>
              </li>
              <li>
                <a href={sectionHref('features')}>Features</a>
              </li>
              <li>
                <a href={sectionHref('pricing')}>Pricing</a>
              </li>
              <li>
                <a href={sectionHref('faq')}>FAQ</a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="l-footer-heading">Product</h4>
            <ul className="l-footer-links">
              <li>
                <Link
                  to="/download"
                  onClick={(e) => {
                    if (onOpenDownload) {
                      e.preventDefault()
                      onOpenDownload()
                    }
                  }}
                >
                  Download Android APK
                </Link>
              </li>
              <li>
                <Link to="/products">QR Stands</Link>
              </li>
              <li>
                <Link to="/support">Support</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="l-footer-heading">Legal</h4>
            <ul className="l-footer-links">
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms &amp; Conditions</Link>
              </li>
              <li>
                <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="l-footer-bottom">
          <span>© 2026 Lustre · Built for local businesses</span>
          <span>Android App v1.1.1 · Web Platform</span>
        </div>
      </div>
    </footer>
  )
}

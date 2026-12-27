import { Link } from 'react-router-dom'
import { LustreBrandMark } from './LandingNavbar'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_INSTAGRAM,
  LUSTRE_CONTACT_INSTAGRAM_URL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../lib/downloadConfig'

export default function LandingFooter() {
  return (
    <footer className="l-footer">
      <div className="l-container">
        <div className="l-footer-grid">
          <div>
            <Link to="/" className="l-brand" style={{ marginBottom: 14 }}>
              <LustreBrandMark size={30} />
              <span>Lustre</span>
            </Link>
            <p className="l-card-body" style={{ maxWidth: 300 }}>
              An Android app for restaurants and cafés to manage table QR menus, orders, loyalty
              points, and a simple shop website.
            </p>
          </div>

          <div>
            <h4 className="l-footer-heading">Contact</h4>
            <ul className="l-footer-links">
              <li>
                <a
                  href={LUSTRE_CONTACT_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp: {LUSTRE_CONTACT_WHATSAPP}
                </a>
              </li>
              <li>
                <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`}>{LUSTRE_CONTACT_EMAIL}</a>
              </li>
              <li>
                <a
                  href={LUSTRE_CONTACT_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Instagram: {LUSTRE_CONTACT_INSTAGRAM}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="l-footer-heading">Links</h4>
            <ul className="l-footer-links">
              <li>
                <Link to="/guides">Guides</Link>
              </li>
              <li>
                <Link to="/download">Download app</Link>
              </li>
              <li>
                <Link to="/support">Support</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms &amp; Conditions</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="l-footer-bottom">
          <span>
            © 2026 Lustre · A{' '}
            <a
              href="https://unendless.pages.dev"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}
            >
              UNENDLESS Global
            </a>{' '}
            venture
          </span>
          <span>For restaurants and cafés</span>
        </div>
      </div>
    </footer>
  )
}

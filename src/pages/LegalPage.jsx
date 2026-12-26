import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { LUSTRE_CONTACT_EMAIL } from '../lib/downloadConfig'
import '../styles/landing.css'

export default function LegalPage({ doc = 'privacy' }) {
  const isPrivacy = doc === 'privacy'
  const title = isPrivacy ? 'Privacy notice' : 'Terms of use'

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <div style={{ maxWidth: 820, margin: '0 auto 20px' }}>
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

          <article className="l-legal-card">
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> LEGAL
            </span>
            <h1 className="l-h2" style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.5rem)' }}>
              {title}
            </h1>
            <p style={{ marginTop: 8, marginBottom: 24, fontSize: 13.5, color: '#99a0b0' }}>
              Last updated: December 2026 · Contact:{' '}
              <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} style={{ color: '#fff' }}>
                {LUSTRE_CONTACT_EMAIL}
              </a>
            </p>

            {isPrivacy ? (
              <div>
                <h2>1. What Lustre collects</h2>
                <p>
                  Lustre stores owner account details (name, email, avatar if using Continue with
                  Google), shop details (name, phone, WhatsApp number, address, services), and
                  customer loyalty records (name, mobile number in +91 format, optional birthday
                  day/month, visits, points, and consent records). Contact:{' '}
                  <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} style={{ color: '#fff' }}>
                    {LUSTRE_CONTACT_EMAIL}
                  </a>
                  .
                </p>

                <h2>2. Google Sign-In &amp; Google Drive</h2>
                <p>
                  When connecting Google Drive, Lustre requests only the drive.file scope so it can
                  access only the &quot;Lustre - &lt;Shop name&gt;&quot; folder and files it
                  creates. No Google OAuth tokens are stored on our servers. Lustre&apos;s use of
                  Google APIs adheres to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-data-user-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#ffffff', textDecoration: 'underline' }}
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </p>

                <h2>3. Data rights, disconnect &amp; deletion</h2>
                <p>
                  You can disconnect Google Drive anytime in Settings -&gt; Storage &amp; Media
                  Library, and permanently delete your account, shop, and customer data in Settings
                  -&gt; Delete my account and data.
                </p>
              </div>
            ) : (
              <div>
                <h2>1. Service scope</h2>
                <p>
                  Lustre provides loyalty points tracking, WhatsApp link helpers, and a free public
                  shop website. Lustre does not provide GST invoicing, payments, inventory, or
                  accounting.
                </p>

                <h2>2. Shop owner responsibilities</h2>
                <p>
                  Shop owners are responsible for accurate shop information, obtaining customer
                  consent before sending promotional messages, and keeping their Counter Mode PIN
                  private.
                </p>

                <h2>3. Availability</h2>
                <p>
                  Public websites and digital loyalty cards run on a best-effort basis. We strive
                  for high uptime and may perform scheduled maintenance or security updates as
                  needed to keep the platform reliable.
                </p>
              </div>
            )}
          </article>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { LUSTRE_CONTACT_EMAIL } from '../lib/downloadConfig'
import '../styles/landing.css'

export default function LegalPage({ doc = 'privacy' }) {
  const isPrivacy = doc === 'privacy'
  const title = isPrivacy ? 'Privacy Policy' : 'Terms and Conditions'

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
                <h2>1. Information Lustre Collects</h2>
                <p>
                  Lustre collects account credentials for business owners (email address, full
                  name, and profile avatar when using Continue with Google), storefront configuration
                  and shop content (shop name, unique <code>@username</code>, business category,
                  phone/WhatsApp number, street address, opening hours, compliance licence fields
                  where applicable, and menu/service/product items), customer-submitted website
                  enquiries and moderated reviews, and loyalty participation records collected by a
                  shop (customer name, mobile number, optional birthday day and month, visit/stamp/point/wallet
                  ledger entries, and consent logs).
                </p>

                <h2>2. Google Sign-In &amp; Restricted Google Drive (<code>drive.file</code>) Storage</h2>
                <p>
                  When signing in with Google, Lustre requests basic identity scopes (
                  <code>openid</code>, <code>email</code>, <code>profile</code>) solely to verify
                  your identity via Supabase Authentication. When you optionally connect Google
                  Drive, Lustre requests only the non-sensitive{' '}
                  <code>https://www.googleapis.com/auth/drive.file</code> scope to create a
                  dedicated <code>Lustre - &lt;Shop name&gt;</code> folder and upload images,
                  videos, or PDFs you explicitly select.
                </p>
                <p>
                  Lustre can access <strong>only</strong> the files it creates inside your Google
                  Drive and cannot read, list, or modify any other files in your Drive. Google
                  OAuth access and refresh tokens remain strictly on your Android device and are
                  never stored on Lustre servers or in our database. Files only become viewable via
                  anyone-with-link access when you toggle on <em>Show on website</em> or{' '}
                  <em>Allow download</em>, and public websites render them through Cloudflare cached
                  proxy URLs (<code>/media/&lt;id&gt;</code>) without exposing Google tokens.
                </p>

                <h2>3. Google API Services User Data Policy</h2>
                <p>
                  Lustre&apos;s use and transfer to any other app of information received from Google
                  APIs adheres to the{' '}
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

                <h2>4. Infrastructure, Security &amp; WhatsApp Links</h2>
                <p>
                  Shop databases and row-level access controls are hosted on Supabase (Postgres with
                  per-shop Row-Level Security policies), and public shop websites and media proxy
                  routes are delivered through Cloudflare Pages. Order, booking, and enquiry actions
                  that open WhatsApp generate pre-filled <code>wa.me</code> links directly on the
                  user&apos;s device and only send marketing reminders when customer consent is
                  recorded.
                </p>

                <h2>5. Disconnecting Drive &amp; Deleting Your Account</h2>
                <p>
                  You can revoke Google Drive access anytime inside the Android app under{' '}
                  <strong>Settings → Storage &amp; Media Library</strong> or from your Google
                  Account permissions page. You can permanently delete your Lustre owner account,
                  shops, websites, loyalty records, and enquiries anytime via{' '}
                  <strong>Settings → Delete my account and data</strong>, or by emailing{' '}
                  <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} style={{ color: '#fff' }}>
                    {LUSTRE_CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            ) : (
              <div>
                <h2>1. Scope of the Lustre Platform</h2>
                <p>
                  Lustre provides an Android business management application (<code>v1.1.1</code>)
                  and hosted public storefront platform (<code>uselustre.pages.dev</code>) enabling
                  local businesses to publish mobile websites, QR menus/catalogues, customer review
                  workflows, enquiry forms, and loyalty reward programs.
                </p>

                <h2>2. Shop Owner Responsibilities &amp; Industry Compliance</h2>
                <p>
                  Shop owners are solely responsible for the accuracy, legality, pricing (INR), tax
                  numbers, and representations published on their storefront. Pharmacies and regulated
                  merchants must accurately maintain licence and registered-pharmacist disclosures and
                  must not collect medical prescriptions or sensitive health diagnoses through
                  public forms. Coaching and tuition centres must obtain verified parental consent
                  before publishing photos or identifiable details of minors.
                </p>

                <h2>3. Usernames &amp; 90-Day Redirect Aliases</h2>
                <p>
                  Shop owners may claim an available <code>@username</code> subject to reserved-word
                  protections and non-impersonation rules. When you change your username, Lustre
                  retains the previous handle as an automatic 90-day 301 redirect alias so printed QR
                  codes and shared links continue resolving to your active shop.
                </p>

                <h2>4. Connected Google Drive Media &amp; Content Rights</h2>
                <p>
                  Photos, videos, and downloadable files stored in your connected Google Drive remain
                  under your ownership and Google account quota. By turning on{' '}
                  <em>Show on website</em> or <em>Allow download</em>, you confirm that you own or
                  hold full distribution rights for that media.
                </p>

                <h2>5. Account Termination &amp; Contact</h2>
                <p>
                  You may stop using Lustre at any time and permanently remove your account and shop
                  data via <strong>Settings → Delete my account and data</strong> inside the app.
                  For questions or support regarding these Terms, contact{' '}
                  <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} style={{ color: '#fff' }}>
                    {LUSTRE_CONTACT_EMAIL}
                  </a>
                  .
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

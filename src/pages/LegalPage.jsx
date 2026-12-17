import { Link } from 'react-router-dom'

export default function LegalPage({ doc = 'privacy' }) {
  const isPrivacy = doc === 'privacy'
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Use'

  return (
    <div className="lustre-status-shell">
      <main className="lustre-shop-wrap" style={{ maxWidth: 720, width: '100%' }}>
        <div className="lustre-shop-card">
          <div style={{ marginBottom: 14 }}>
            <Link to="/" style={{ color: '#0b6b5d', fontWeight: 600, textDecoration: 'none' }}>
              ← Back to Lustre
            </Link>
          </div>
          <h1 style={{ margin: '0 0 6px', color: '#1b1d1c' }}>{title}</h1>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: '#5c6662' }}>
            Last updated: December 2026 · Contact: [CONTACT_EMAIL]
          </p>

          {isPrivacy ? (
            <div style={{ display: 'grid', gap: 14, color: '#1b1d1c', lineHeight: 1.6 }}>
              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>1. Information we collect</h2>
                <p style={{ margin: 0 }}>
                  Lustre collects account information for shop owners (name, email address, and
                  profile photo when using Continue with Google), business details (shop name,
                  business category, phone/WhatsApp number, address, opening hours, and
                  menu/service items), and customer loyalty information submitted at a shop
                  (customer name, mobile number, optional birthday day and month, visit/points
                  records, and consent records).
                </p>
              </section>

              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>
                  2. Google Sign-In &amp; Google Drive usage
                </h2>
                <p style={{ margin: 0 }}>
                  When signing in with Google, Lustre requests basic identity scopes (
                  <code>openid</code>, <code>email</code>, <code>profile</code>). When you connect
                  Google Drive, Lustre requests only the non-sensitive{' '}
                  <code>https://www.googleapis.com/auth/drive.file</code> scope so the app can
                  create a <code>Lustre - &lt;Shop name&gt;</code> folder and upload photos,
                  videos, or PDFs you choose.
                </p>
                <p style={{ margin: '8px 0 0' }}>
                  Lustre can access <strong>only</strong> files it creates and never accesses other
                  files in your Drive. Lustre never stores Google OAuth access or refresh tokens on
                  our servers. A Drive file is shared with anyone who has the link only when you
                  explicitly turn on <em>Show on website</em> or <em>Allow download</em>.
                </p>
              </section>

              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>
                  3. Google API Services User Data Policy
                </h2>
                <p style={{ margin: 0 }}>
                  Lustre&apos;s use and transfer to any other app of information received from
                  Google APIs adheres to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-data-user-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0b6b5d' }}
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </p>
              </section>

              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>
                  4. Disconnecting Drive &amp; deleting your account
                </h2>
                <p style={{ margin: 0 }}>
                  You can disconnect Google Drive anytime in the Lustre app under{' '}
                  <strong>Settings → Storage &amp; Media Library</strong> (or from your Google
                  Account permissions). You can permanently delete your Lustre account, shop, and
                  stored data anytime under{' '}
                  <strong>Settings → Delete my account and data</strong>, or by emailing{' '}
                  <a href="mailto:[CONTACT_EMAIL]" style={{ color: '#0b6b5d' }}>
                    [CONTACT_EMAIL]
                  </a>
                  .
                </p>
              </section>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14, color: '#1b1d1c', lineHeight: 1.6 }}>
              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>1. Platform role</h2>
                <p style={{ margin: 0 }}>
                  Lustre provides digital loyalty cards, QR menus, and public shop websites for
                  local businesses. Shop owners are responsible for the accuracy of their shop
                  details, pricing, rewards, and uploaded media.
                </p>
              </section>
              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>2. Media in Google Drive</h2>
                <p style={{ margin: 0 }}>
                  Files uploaded through Lustre stay in your own Google Drive. You confirm that you
                  hold the rights to display or distribute any file marked public on your website.
                </p>
              </section>
              <section>
                <h2 style={{ fontSize: 18, margin: '0 0 6px' }}>3. Account deletion &amp; contact</h2>
                <p style={{ margin: 0 }}>
                  You may stop using Lustre and permanently remove your account and shop data
                  anytime via <strong>Settings → Delete my account and data</strong>. For support,
                  email{' '}
                  <a href="mailto:[CONTACT_EMAIL]" style={{ color: '#0b6b5d' }}>
                    [CONTACT_EMAIL]
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

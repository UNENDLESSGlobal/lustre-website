import { Link } from 'react-router-dom'
import LandingNavbar, { DownloadActionButton } from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_INSTAGRAM,
  LUSTRE_CONTACT_INSTAGRAM_URL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../lib/downloadConfig'
import { GUIDES } from '../data/guidesData'
import '../styles/landing.css'

const WORKING_FEATURES = [
  {
    title: 'Table QR codes',
    body: 'Generate one permanent QR link per table, rename or turn tables off anytime, and export a print-ready A4 PDF.',
  },
  {
    title: 'Orders saved & sent on WhatsApp',
    body: 'Orders are saved in Lustre with server-calculated totals before opening WhatsApp. Track and update them live from the Orders tab.',
  },
  {
    title: 'Loyalty points & rewards',
    body: 'Choose slabs or percentage rules. Points are credited once when you tap Confirm paid, and customers can redeem eligible menu items.',
  },
  {
    title: 'Menu photo scan',
    body: 'Take photos of your printed menu to draft items faster with built-in Lustre AI — no API key needed.',
  },
  {
    title: 'Simple shop website',
    body: 'Turn sections like About, Photos, Hours, Address, Google Maps, Phone, and Social links on or off. Only what you turn on and fill in is shown.',
  },
  {
    title: 'Google Drive photo backup',
    body: 'Optionally connect Google Drive using limited drive.file access to keep a backup copy of your shop and menu photos.',
  },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Set up your restaurant or café',
    body: 'Sign in with Google or email, enter your shop details, and choose how many tables you have to generate permanent QR codes.',
  },
  {
    step: '02',
    title: 'Add or scan your menu',
    body: 'Enter items manually or scan photos of your printed menu. Add prices, veg tags, photos, and optional points needed for a free item.',
  },
  {
    step: '03',
    title: 'Share your link and take orders',
    body: 'Print your table QR sheet and share your shop link. Customers browse in any mobile browser with no app download needed.',
  },
]

export default function Home() {
  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />

      {/* 1. HERO */}
      <section id="hero" className="l-hero" style={{ minHeight: '86vh' }}>
        <img
          src="/images/hero-atmosphere.jpg"
          alt=""
          className="l-hero-bg"
          fetchPriority="high"
        />
        <div className="l-hero-vignette" aria-hidden="true" />

        <div className="l-hero-content">
          <h1 className="l-h1">Lustre</h1>
          <p className="l-hero-sub" style={{ maxWidth: 560 }}>
            An Android app for restaurants and cafés to run table QR menus, WhatsApp ordering,
            loyalty points, and a simple shop website.
          </p>
          <div className="l-hero-ctas">
            <Link to="/app" className="l-btn l-btn-primary">
              Open web app
            </Link>
            <DownloadActionButton
              className="l-btn l-btn-outline"
              label="Download Android app"
              comingSoonLabel="Download coming soon"
            />
            <a href="#how-it-works" className="l-btn l-btn-outline">
              How it works
            </a>
          </div>
        </div>
      </section>

      <div className="l-curtain-surface">
        {/* 2. FEATURES THAT WORK NOW */}
        <section id="features" className="l-section">
          <div className="l-container">
            <div className="l-section-head">
              <span className="l-eyebrow">
                <span className="l-eyebrow-plus">+</span> Features
              </span>
              <h2 className="l-h2">
                Simple tools for
                <span className="l-h2-muted">restaurants and cafés.</span>
              </h2>
            </div>

            <div className="l-features-grid">
              {WORKING_FEATURES.map((feat) => (
                <div key={feat.title} className="l-feature-cell">
                  <h3 className="l-card-title" style={{ fontSize: 18 }}>
                    {feat.title}
                  </h3>
                  <p className="l-card-body" style={{ fontSize: 14.5 }}>
                    {feat.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. HOW IT WORKS (3 STEPS) */}
        <section id="how-it-works" className="l-section" style={{ paddingTop: 24 }}>
          <div className="l-container">
            <div className="l-section-head">
              <span className="l-eyebrow">
                <span className="l-eyebrow-plus">+</span> How it works
              </span>
              <h2 className="l-h2">
                Ready in three steps.
              </h2>
            </div>

            <div className="l-shifts-grid">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="l-shift-card">
                  <span className="l-icon-badge" aria-hidden="true" style={{ fontWeight: 600, fontSize: 13 }}>
                    {item.step}
                  </span>
                  <div>
                    <h3 className="l-card-title">{item.title}</h3>
                    <p className="l-card-body">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. GUIDES */}
        <section id="guides" className="l-section" style={{ paddingTop: 24 }}>
          <div className="l-container">
            <div className="l-section-head" style={{ marginBottom: 32 }}>
              <span className="l-eyebrow">
                <span className="l-eyebrow-plus">+</span> Guides
              </span>
              <h2 className="l-h2">
                Learn how Lustre works.
              </h2>
            </div>

            <div className="l-features-grid">
              {GUIDES.map((guide) => (
                <Link
                  key={guide.slug}
                  to={`/guides/${guide.slug}`}
                  className="l-feature-cell"
                  style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                >
                  <span style={{ fontSize: 12, color: '#99a0b0', display: 'block', marginBottom: 6 }}>
                    {guide.category} · {guide.readTime}
                  </span>
                  <h3 className="l-card-title" style={{ fontSize: 17 }}>
                    {guide.title}
                  </h3>
                  <p className="l-card-body" style={{ fontSize: 14 }}>
                    {guide.summary}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. CONTACT */}
        <section id="contact" className="l-section" style={{ paddingTop: 24 }}>
          <div className="l-container">
            <div className="l-section-head" style={{ marginBottom: 36 }}>
              <span className="l-eyebrow">
                <span className="l-eyebrow-plus">+</span> Contact
              </span>
              <h2 className="l-h2">
                Reach out to Lustre.
              </h2>
              <p className="l-lead">
                Questions about setup, table QR codes, or getting the app? Contact us directly.
              </p>
            </div>

            <div className="l-shifts-grid">
              <a
                href={LUSTRE_CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="l-shift-card"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <span className="l-icon-badge" aria-hidden="true">WA</span>
                <div>
                  <h3 className="l-card-title">WhatsApp</h3>
                  <p className="l-card-body">{LUSTRE_CONTACT_WHATSAPP}</p>
                </div>
              </a>

              <a
                href={`mailto:${LUSTRE_CONTACT_EMAIL}`}
                className="l-shift-card"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <span className="l-icon-badge" aria-hidden="true">@</span>
                <div>
                  <h3 className="l-card-title">Email</h3>
                  <p className="l-card-body">{LUSTRE_CONTACT_EMAIL}</p>
                </div>
              </a>

              <a
                href={LUSTRE_CONTACT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="l-shift-card"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <span className="l-icon-badge" aria-hidden="true">IG</span>
                <div>
                  <h3 className="l-card-title">Instagram</h3>
                  <p className="l-card-body">{LUSTRE_CONTACT_INSTAGRAM}</p>
                </div>
              </a>
            </div>
          </div>
        </section>

        <LandingFooter />
      </div>
    </div>
  )
}

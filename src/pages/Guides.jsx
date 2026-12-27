import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { GUIDES } from '../data/guidesData'
import '../styles/landing.css'

export default function Guides() {
  useEffect(() => {
    document.title = 'Guides & Resources — Lustre QR Menus, Ordering & Loyalty'
  }, [])

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <div style={{ maxWidth: 820, margin: '0 auto' }}>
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

            <div style={{ marginTop: 22, marginBottom: 34 }}>
              <span className="l-eyebrow">
                <span className="l-eyebrow-plus">+</span> Guides
              </span>
              <h1 className="l-h1" style={{ fontSize: 'clamp(34px, 5vw, 52px)', marginTop: 10 }}>
                Lustre Guides &amp; Playbooks
              </h1>
              <p className="l-lead" style={{ maxWidth: 660 }}>
                Practical guides for restaurants, cafés, and local shops using Lustre for permanent
                table QR menus, WhatsApp ordering, loyalty rewards, and AI menu photo scanning.
              </p>
            </div>

            <div style={{ display: 'grid', gap: 18 }}>
              {GUIDES.map((guide) => (
                <Link
                  key={guide.slug}
                  to={`/guides/${guide.slug}`}
                  className="l-legal-card"
                  style={{
                    display: 'block',
                    padding: '26px 28px',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'center',
                      fontSize: 12.5,
                      color: '#99a0b0',
                      marginBottom: 10,
                    }}
                  >
                    <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{guide.category}</span>
                    <span>·</span>
                    <span>{guide.readTime}</span>
                    <span>·</span>
                    <span>Updated {guide.updatedAt}</span>
                  </div>
                  <h2 style={{ fontSize: 22, lineHeight: 1.3, margin: '0 0 10px', color: '#fff' }}>
                    {guide.title}
                  </h2>
                  <p className="l-card-body" style={{ fontSize: 15, margin: 0 }}>
                    {guide.summary}
                  </p>
                  <div
                    style={{
                      marginTop: 16,
                      fontSize: 14,
                      fontWeight: 600,
                      color: '#ffffff',
                    }}
                  >
                    Read guide →
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

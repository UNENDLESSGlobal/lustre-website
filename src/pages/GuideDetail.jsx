import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import LandingNavbar, { DownloadActionButton } from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import { GUIDES, getGuideBySlug, PLAY_TESTING_URL, UNENDLESS_URL } from '../data/guidesData'
import NotFound from './NotFound'
import '../styles/landing.css'

export default function GuideDetail() {
  const { slug } = useParams()
  const guide = getGuideBySlug(slug)

  useEffect(() => {
    if (guide) {
      document.title = guide.seoTitle
    }
  }, [guide])

  if (!guide) {
    return (
      <NotFound
        title="Guide not found"
        message="This Lustre guide could not be found. Browse all guides on /guides."
      />
    )
  }

  const others = GUIDES.filter((g) => g.slug !== guide.slug)

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar />
      <main className="l-section" style={{ paddingTop: 120 }}>
        <div className="l-container">
          <article style={{ maxWidth: 780, margin: '0 auto' }}>
            <Link
              to="/guides"
              style={{
                color: '#99a0b0',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              ← All Lustre guides
            </Link>

            <div className="l-legal-card" style={{ marginTop: 18, padding: '32px 30px' }}>
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap',
                  fontSize: 12.5,
                  color: '#99a0b0',
                  marginBottom: 14,
                }}
              >
                <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{guide.category}</span>
                <span>·</span>
                <span>{guide.readTime}</span>
                <span>·</span>
                <span>By Swarnadeep Mukherjee</span>
                <span>·</span>
                <span>Published {guide.publishedAt}</span>
              </div>

              <h1 style={{ fontSize: 'clamp(28px, 4vw, 40px)', lineHeight: 1.2, margin: '0 0 14px', color: '#fff' }}>
                {guide.title}
              </h1>
              <p style={{ fontSize: 17, lineHeight: 1.6, color: '#c4ccda', margin: '0 0 26px' }}>
                {guide.description}
              </p>

              {guide.sections.map((section) => (
                <section key={section.heading} style={{ marginBottom: 26 }}>
                  <h2 style={{ fontSize: 21, lineHeight: 1.35, color: '#fff', margin: '0 0 10px' }}>
                    {section.heading}
                  </h2>
                  {section.paragraphs?.map((para, idx) => (
                    <p
                      key={idx}
                      style={{ fontSize: 15.5, lineHeight: 1.72, color: '#cfd6e3', margin: '0 0 12px' }}
                    >
                      {para}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: '#cfd6e3', fontSize: 15.5, lineHeight: 1.72 }}>
                      {section.bullets.map((b, idx) => (
                        <li key={idx} style={{ marginBottom: 8 }}>
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {guide.faq?.length > 0 && (
                <section style={{ marginTop: 30, paddingTop: 22, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <h2 style={{ fontSize: 20, color: '#fff', margin: '0 0 14px' }}>
                    Frequently asked questions
                  </h2>
                  {guide.faq.map((item) => (
                    <div key={item.q} style={{ marginBottom: 16 }}>
                      <h3 style={{ fontSize: 16, color: '#fff', margin: '0 0 4px' }}>{item.q}</h3>
                      <p style={{ fontSize: 15, lineHeight: 1.65, color: '#b7c0d1', margin: 0 }}>{item.a}</p>
                    </div>
                  ))}
                </section>
              )}

              <div
                style={{
                  marginTop: 28,
                  paddingTop: 22,
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 10,
                  alignItems: 'center',
                }}
              >
                <Link to="/app" className="l-btn l-btn-primary">
                  Open Lustre web app
                </Link>
                <DownloadActionButton
                  className="l-btn l-btn-outline"
                  label="Download Android app"
                  comingSoonLabel="Download coming soon"
                />
                <a
                  href={PLAY_TESTING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="l-btn l-btn-outline"
                >
                  Join Play Store Beta
                </a>
              </div>

              <p style={{ marginTop: 18, fontSize: 13, color: '#8f98a8' }}>
                Built by Swarnadeep Mukherjee under{' '}
                <a href={UNENDLESS_URL} target="_blank" rel="noopener noreferrer" style={{ color: '#cfd6e3' }}>
                  UNENDLESS Global
                </a>
                .
              </p>
            </div>

            {others.length > 0 && (
              <section style={{ marginTop: 34 }}>
                <h2 style={{ fontSize: 18, color: '#fff', marginBottom: 14 }}>More Lustre guides</h2>
                <div style={{ display: 'grid', gap: 12 }}>
                  {others.map((other) => (
                    <Link
                      key={other.slug}
                      to={`/guides/${other.slug}`}
                      className="l-shift-card"
                      style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                    >
                      <div style={{ fontSize: 12, color: '#99a0b0', marginBottom: 4 }}>
                        {other.category} · {other.readTime}
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>{other.title}</div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

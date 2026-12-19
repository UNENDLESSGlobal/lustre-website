import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

export function LustreBrandMark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2.4" fill="#ffffff" />
      <rect x="13" y="3" width="8" height="8" rx="2.4" fill="#ffffff" fillOpacity="0.62" />
      <rect x="3" y="13" width="8" height="8" rx="2.4" fill="#ffffff" fillOpacity="0.62" />
      <path d="M17 12.5L21 17L17 21.5L13 17L17 12.5Z" fill="#e29a5e" />
    </svg>
  )
}

export default function LandingNavbar({ onOpenDownload }) {
  const [scrolled, setScrolled] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const isHome = location.pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname, location.hash])

  const sectionHref = (id) => (isHome ? `#${id}` : `/#${id}`)

  const handleDownloadClick = (e) => {
    if (onOpenDownload) {
      e.preventDefault()
      setDrawerOpen(false)
      onOpenDownload()
    }
  }

  return (
    <>
      <header className={`l-nav ${scrolled || drawerOpen ? 'is-scrolled' : ''}`}>
        <div className="l-nav-inner">
          <Link to="/" className="l-brand" aria-label="Lustre home">
            <LustreBrandMark size={22} />
            <span>Lustre</span>
          </Link>

          <nav className="l-nav-center" aria-label="Primary navigation">
            <a href={sectionHref('benefits')} className="l-nav-link">
              Benefits
            </a>
            <a href={sectionHref('features')} className="l-nav-link">
              Features
            </a>
            <a href={sectionHref('pricing')} className="l-nav-link">
              Pricing
            </a>
            <a href={sectionHref('faq')} className="l-nav-link">
              FAQ
            </a>
            <Link to="/products" className="l-nav-link">
              QR Stands
            </Link>
          </nav>

          <div className="l-nav-actions">
            <Link to="/support" className="l-nav-link">
              Support
            </Link>
            <Link
              to="/download"
              onClick={handleDownloadClick}
              className="l-btn l-btn-outline"
            >
              <span className="l-btn-roll">
                <span>Download App</span>
                <span aria-hidden="true">Download App</span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            className={`l-hamburger ${drawerOpen ? 'is-open' : ''}`}
            aria-label="Toggle navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <div className={`l-mobile-drawer ${drawerOpen ? 'is-open' : ''}`} aria-hidden={!drawerOpen}>
        <a href={sectionHref('benefits')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          Benefits
        </a>
        <a href={sectionHref('features')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          Features
        </a>
        <a href={sectionHref('pricing')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          Pricing
        </a>
        <a href={sectionHref('faq')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          FAQ
        </a>
        <Link to="/products" className="l-nav-link">
          QR Stands
        </Link>
        <Link to="/support" className="l-nav-link">
          Support
        </Link>
        <div style={{ display: 'flex', gap: 10, paddingTop: 8 }}>
          <Link
            to="/download"
            onClick={handleDownloadClick}
            className="l-btn l-btn-primary"
            style={{ width: '100%' }}
          >
            Download Lustre APK (v1.1.2)
          </Link>
        </div>
      </div>
    </>
  )
}

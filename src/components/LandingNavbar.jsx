import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { APK_DOWNLOAD_URL, hasApkDownloadUrl } from '../lib/downloadConfig'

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

export function DownloadActionButton({
  className = 'l-btn l-btn-primary',
  style,
  label = 'Download app',
  comingSoonLabel = 'Download coming soon',
}) {
  if (!hasApkDownloadUrl()) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        className={className}
        style={{ opacity: 0.65, cursor: 'not-allowed', ...style }}
      >
        {comingSoonLabel}
      </button>
    )
  }

  return (
    <a
      href={APK_DOWNLOAD_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      style={style}
    >
      {label}
    </a>
  )
}

export default function LandingNavbar() {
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

  return (
    <>
      <header className={`l-nav ${scrolled || drawerOpen ? 'is-scrolled' : ''}`}>
        <div className="l-nav-inner">
          <Link to="/" className="l-brand" aria-label="Lustre home">
            <LustreBrandMark size={22} />
            <span>Lustre</span>
          </Link>

          <nav className="l-nav-center" aria-label="Primary navigation">
            <a href={sectionHref('features')} className="l-nav-link">
              Features
            </a>
            <a href={sectionHref('how-it-works')} className="l-nav-link">
              How it works
            </a>
            <a href={sectionHref('contact')} className="l-nav-link">
              Contact
            </a>
          </nav>

          <div className="l-nav-actions">
            <DownloadActionButton
              className="l-btn l-btn-outline"
              label="Download app"
              comingSoonLabel="Download coming soon"
            />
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
        <a href={sectionHref('features')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          Features
        </a>
        <a href={sectionHref('how-it-works')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          How it works
        </a>
        <a href={sectionHref('contact')} className="l-nav-link" onClick={() => setDrawerOpen(false)}>
          Contact
        </a>
        <div style={{ display: 'flex', gap: 10, paddingTop: 8 }}>
          <DownloadActionButton
            className="l-btn l-btn-primary"
            style={{ width: '100%' }}
            label="Download app"
            comingSoonLabel="Download coming soon"
          />
        </div>
      </div>
    </>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Fuse from 'fuse.js'
import LandingNavbar from '../components/LandingNavbar'
import LandingFooter from '../components/LandingFooter'
import DownloadModal from '../components/DownloadModal'
import '../styles/landing.css'

const PRODUCTS_DATA = [
  { id: 'instagram', name: 'Instagram QR Stand', price: 199, img: '/assets/instagram.jpg' },
  { id: 'whatsapp', name: 'WhatsApp QR Stand', price: 199, img: '/assets/whatsapp.jpg' },
  { id: 'google-reviews', name: 'Google Reviews QR Stand', price: 199, img: '/assets/google.jpg' },
  { id: 'customised', name: 'Customised QR Stand', price: 199, img: '/assets/custom.jpg' },
]

export default function Products() {
  const [searchTerm, setSearchTerm] = useState('')
  const [downloadOpen, setDownloadOpen] = useState(false)

  const fuse = useMemo(
    () =>
      new Fuse(PRODUCTS_DATA, {
        keys: ['name'],
        threshold: 0.4,
      }),
    [],
  )

  const filteredProducts = searchTerm
    ? fuse.search(searchTerm).map((result) => result.item)
    : PRODUCTS_DATA

  return (
    <div className="lustre-landing-shell">
      <LandingNavbar onOpenDownload={() => setDownloadOpen(true)} />
      <main className="l-section" style={{ paddingTop: 128 }}>
        <div className="l-container">
          <div className="l-section-head" style={{ marginBottom: 32 }}>
            <span className="l-eyebrow">
              <span className="l-eyebrow-plus">+</span> COUNTER HARDWARE
            </span>
            <h1 className="l-h2">
              6 mm Sunboard QR Stands.
              <span className="l-h2-muted">Built for busy counters.</span>
            </h1>
            <p className="l-lead">
              Pair your Lustre website, WhatsApp order desk, or Loyalty card with durable counter
              QR stands starting at ₹199.
            </p>
            <div style={{ maxWidth: 380, margin: '24px auto 0' }}>
              <input
                type="search"
                aria-label="Search QR stands"
                placeholder="Search stands (Instagram, WhatsApp, Reviews)..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#fff',
                  fontSize: 14,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 18,
            }}
          >
            {filteredProducts.map((product) => (
              <Link
                to={`/products/${product.id}`}
                key={product.id}
                style={{
                  textDecoration: 'none',
                  color: '#fff',
                  background: 'var(--l-surface)',
                  border: '1px solid var(--l-border)',
                  borderRadius: 18,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ aspectRatio: '4 / 3', overflow: 'hidden', background: '#0e131d' }}>
                  <img
                    src={product.img}
                    alt={product.name}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div
                  style={{
                    padding: '18px 20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: 16, fontWeight: 500 }}>{product.name}</span>
                  <span style={{ fontSize: 15, fontWeight: 600, color: '#e29a5e' }}>
                    ₹{product.price}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <p style={{ textAlign: 'center', color: '#99a0b0', marginTop: 32 }}>
              No QR stands match "{searchTerm}".
            </p>
          )}
        </div>
      </main>
      <LandingFooter onOpenDownload={() => setDownloadOpen(true)} />
      <DownloadModal open={downloadOpen} onClose={() => setDownloadOpen(false)} />
    </div>
  )
}

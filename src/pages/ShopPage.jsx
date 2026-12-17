import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import LoadingState from '../components/LoadingState'
import NotFound from './NotFound'
import { supabase, supabaseConfigError } from '../lib/supabase'

const RESERVED_WORDS = new Set([
  'admin',
  'app',
  'api',
  'login',
  'signup',
  'dashboard',
  'settings',
  'support',
  'help',
  'www',
  'lustre',
  'static',
  'assets',
  'null',
  'undefined',
  'products',
  'c',
  'j',
  's',
  'p',
  'legal',
  'icons',
  'privacy',
  'terms',
  'media',
])

const NEUTRAL_MEDIA_PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'400'%20height%3D'300'%20viewBox%3D'0%200%20400%20300'%3E%3Crect%20width%3D'400'%20height%3D'300'%20fill%3D'%23F2EFE8'%2F%3E%3Crect%20x%3D'150'%20y%3D'105'%20width%3D'100'%20height%3D'72'%20rx%3D'10'%20fill%3D'%23DED8CC'%2F%3E%3C%2Fsvg%3E"

function parseYoutubeEmbedUrl(raw) {
  if (!raw) return null
  try {
    const u = new URL(raw)
    let vid = null
    if (u.hostname.includes('youtu.be')) {
      vid = u.pathname.replace(/^\/+/, '').split('/')[0] || null
    } else if (u.hostname.includes('youtube.com')) {
      vid = u.searchParams.get('v') || u.pathname.match(/\/embed\/([^/?]+)/)?.[1] || null
    }
    if (!vid || !/^[A-Za-z0-9_-]{6,20}$/.test(vid)) return null
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}`
  } catch {
    return null
  }
}

const ITEMS_LABEL_BY_TYPE = {
  restaurant: 'Menu',
  cafe: 'Menu',
  salon: 'Services',
  gym: 'Plans',
  grocery: 'Products',
  boutique: 'Catalog',
  repair: 'Services',
  tuition: 'Courses',
  pharmacy: 'Offers',
  other: 'Items',
}

const ITEMS_PAGE_BY_TYPE = {
  restaurant: 'menu',
  cafe: 'menu',
  salon: 'services',
  gym: 'plans',
  grocery: 'catalog',
  boutique: 'catalog',
  repair: 'services',
  tuition: 'courses',
  pharmacy: null,
  other: 'catalog',
}

function normalizeWaPhone(raw) {
  const digits = String(raw || '').replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  return digits
}

export default function ShopPage() {
  const { shopId, page } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [state, setState] = useState({
    loading: true,
    error: null,
    notFound: false,
    bundle: null,
  })
  const [selectedCategoryId, setSelectedCategoryId] = useState('all')

  const identifier = (shopId || '').trim().toLowerCase()
  const subPage = (page || '').trim().toLowerCase()

  useEffect(() => {
    let cancelled = false

    async function loadShop() {
      if (!identifier || RESERVED_WORDS.has(identifier)) {
        setState({ loading: false, error: null, notFound: true, bundle: null })
        return
      }

      if (supabaseConfigError || !supabase) {
        setState({
          loading: false,
          error: supabaseConfigError || 'Supabase client is unavailable.',
          notFound: false,
          bundle: null,
        })
        return
      }

      setState({ loading: true, error: null, notFound: false, bundle: null })

      const { data, error } = await supabase.rpc('get_public_shop_bundle', {
        p_identifier: identifier,
      })

      if (cancelled) return

      if (error) {
        setState({
          loading: false,
          error: error.message || 'Unable to load shop details.',
          notFound: false,
          bundle: null,
        })
        return
      }

      if (!data || data.found === false) {
        setState({ loading: false, error: null, notFound: true, bundle: null })
        return
      }

      if (data.redirect_to && data.redirect_to !== identifier) {
        const suffix = subPage ? `/${subPage}` : ''
        navigate(`/${data.redirect_to}${suffix}${location.search}`, { replace: true })
        return
      }

      setState({ loading: false, error: null, notFound: false, bundle: data })
    }

    loadShop()
    return () => {
      cancelled = true
    }
  }, [identifier, subPage, location.search, navigate])

  const bundle = state.bundle
  const shop = bundle?.shop
  const website = bundle?.website
  const categories = useMemo(() => bundle?.categories || [], [bundle])
  const items = useMemo(() => bundle?.items || [], [bundle])
  const rewards = useMemo(() => bundle?.rewards || [], [bundle])
  const media = useMemo(() => bundle?.media || [], [bundle])

  const heroImage = useMemo(
    () =>
      media.find(
        (m) => m.section === 'hero' && m.kind === 'image' && m.source_type !== 'youtube',
      ),
    [media],
  )
  const galleryMediaImages = useMemo(
    () =>
      media.filter(
        (m) => m.kind === 'image' && m.section !== 'hero' && m.source_type !== 'youtube',
      ),
    [media],
  )
  const videoMedia = useMemo(() => media.filter((m) => m.kind === 'video'), [media])
  const downloadMedia = useMemo(
    () =>
      media.filter(
        (m) =>
          m.source_type !== 'youtube' &&
          (m.is_downloadable ||
            m.section === 'downloads' ||
            (m.kind === 'document' && m.section === 'menu')),
      ),
    [media],
  )

  const businessType = shop?.business_type || shop?.category || 'other'
  const itemsLabel = ITEMS_LABEL_BY_TYPE[businessType] || 'Menu'
  const itemsPageSlug = ITEMS_PAGE_BY_TYPE[businessType]
  const canonicalHandle = shop?.username || shop?.public_id || identifier

  const groupedItems = useMemo(() => {
    const byCat = new Map()
    for (const cat of categories) {
      byCat.set(cat.id, { category: cat, items: [] })
    }
    const uncategorized = []
    for (const item of items) {
      if (item.category_id && byCat.has(item.category_id)) {
        byCat.get(item.category_id).items.push(item)
      } else {
        uncategorized.push(item)
      }
    }
    const list = Array.from(byCat.values()).filter((g) => g.items.length > 0)
    if (uncategorized.length > 0) {
      list.push({ category: { id: 'other', name: itemsLabel }, items: uncategorized })
    }
    return list
  }, [categories, items, itemsLabel])

  if (state.loading) {
    return <LoadingState message="Loading shop page..." />
  }

  if (state.error) {
    return (
      <div className="lustre-status-shell">
        <div className="lustre-status-card" role="alert">
          <span className="lustre-status-pill">Connection issue</span>
          <h1>Could not load this shop</h1>
          <p className="lustre-status-muted">{state.error}</p>
          <div className="lustre-status-actions">
            <button
              type="button"
              className="lustre-btn"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
            <Link className="lustre-btn lustre-btn-secondary" to="/">
              Lustre Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (state.notFound || !shop) {
    return (
      <NotFound
        title="Shop not found"
        message={`No shop was found for "${shopId}". Check the username or link and try again.`}
        showNavbar={false}
      />
    )
  }

  const template = website?.template || 'warm'
  const isBold = template === 'bold'
  const pageBg = isBold ? '#14201E' : template === 'clean' ? '#FFFFFF' : '#FBF8F2'
  const cardBg = isBold ? '#1D2C29' : '#FFFFFF'
  const textColor = isBold ? '#FBF8F2' : '#14201E'
  const mutedColor = isBold ? '#B8C7C4' : '#475753'
  const accentColor = shop.settings?.accent || shop.theme?.primary || '#0B6B5D'

  const waDigits = normalizeWaPhone(shop.whatsapp_number || shop.phone)
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${shop.name}!`)}`
    : null
  const showPhone = shop.settings?.showPhone !== false && Boolean(shop.phone)
  const mapsQuery = encodeURIComponent(
    [shop.name, shop.address, shop.city, shop.pincode].filter(Boolean).join(' '),
  )

  const isItemsView = Boolean(subPage) && subPage === itemsPageSlug
  const visibleGroups =
    selectedCategoryId === 'all'
      ? groupedItems
      : groupedItems.filter((g) => g.category.id === selectedCategoryId)

  if (subPage && !isItemsView && subPage !== 'privacy' && subPage !== 'join') {
    return (
      <NotFound
        title="Page not found"
        message="This shop page does not exist."
        showNavbar={false}
      />
    )
  }

  return (
    <div
      className="lustre-shop-shell"
      style={{
        backgroundColor: pageBg,
        color: textColor,
        minHeight: '100vh',
      }}
    >
      <main className="lustre-shop-wrap">
        <div
          className="lustre-shop-card"
          style={{ backgroundColor: cardBg, color: textColor }}
        >
          {heroImage && (
            <img
              src={`/media/${encodeURIComponent(heroImage.id)}`}
              alt={heroImage.alt_text || heroImage.name || shop.name}
              loading="lazy"
              sizes="(max-width: 640px) 100vw, 680px"
              onError={(e) => {
                e.currentTarget.onerror = null
                e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
              }}
              style={{
                width: '100%',
                maxHeight: 220,
                objectFit: 'cover',
                borderRadius: 16,
                marginBottom: 12,
                backgroundColor: '#f2efe8',
              }}
            />
          )}
          <div className="lustre-shop-top">
            {shop.city && (
              <span className="lustre-shop-badge">{shop.city}</span>
            )}
            {isItemsView && (
              <Link
                to={`/${canonicalHandle}`}
                className="lustre-shop-badge"
                style={{ textDecoration: 'none' }}
              >
                ← Back to shop
              </Link>
            )}
          </div>
          {shop.logo_url && (
            <img
              src={shop.logo_url}
              alt={shop.name}
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                objectFit: 'cover',
                marginBottom: 10,
              }}
            />
          )}
          <h1 style={{ color: textColor, margin: '6px 0' }}>{shop.name}</h1>
          {shop.description && (
            <p style={{ color: mutedColor, margin: '4px 0 12px' }}>
              {shop.description}
            </p>
          )}
          <div className="lustre-shop-actions">
            {showPhone && (
              <a
                className="lustre-btn lustre-btn-secondary"
                href={`tel:${shop.phone}`}
              >
                Call shop
              </a>
            )}
            {waHref && (
              <a
                className="lustre-btn"
                style={{ backgroundColor: '#128C7E', color: '#FFFFFF' }}
                href={waHref}
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            )}
          </div>
          {!isItemsView && itemsPageSlug && (
            <div style={{ marginTop: 10 }}>
              <Link
                className="lustre-btn"
                style={{ backgroundColor: accentColor, color: '#FFFFFF' }}
                to={`/${canonicalHandle}/${itemsPageSlug}`}
              >
                View {itemsLabel}
              </Link>
            </div>
          )}
        </div>

        {/* Menu / Services / Products / Plans / Courses grouped by category */}
        <div
          className="lustre-shop-card"
          style={{ backgroundColor: cardBg, color: textColor }}
        >
          <h2 style={{ color: textColor, margin: '0 0 12px' }}>{itemsLabel}</h2>
          {groupedItems.length === 0 ? (
            <p style={{ color: mutedColor, margin: 0 }}>
              No {itemsLabel.toLowerCase()} added yet. Check back soon or contact {shop.name} on WhatsApp.
            </p>
          ) : (
            <>
              {groupedItems.length > 1 && (
                <div className="lustre-cat-pills">
                  <button
                    type="button"
                    className={`lustre-cat-pill ${selectedCategoryId === 'all' ? 'active' : ''}`}
                    style={
                      selectedCategoryId === 'all'
                        ? { backgroundColor: accentColor, color: '#FFFFFF' }
                        : undefined
                    }
                    onClick={() => setSelectedCategoryId('all')}
                  >
                    All
                  </button>
                  {groupedItems.map((g) => (
                    <button
                      key={g.category.id}
                      type="button"
                      className={`lustre-cat-pill ${selectedCategoryId === g.category.id ? 'active' : ''}`}
                      style={
                        selectedCategoryId === g.category.id
                          ? { backgroundColor: accentColor, color: '#FFFFFF' }
                          : undefined
                      }
                      onClick={() => setSelectedCategoryId(g.category.id)}
                    >
                      {g.category.name}
                    </button>
                  ))}
                </div>
              )}

              {visibleGroups.map((group) => (
                <section key={group.category.id} className="lustre-menu-section">
                  <h3 className="lustre-menu-cat-title" style={{ color: textColor }}>
                    {group.category.name}
                  </h3>
                  {group.items.map((item) => (
                    <div key={item.id} className="lustre-menu-item-row">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: textColor }}>
                          {item.name}
                        </div>
                        {item.description && (
                          <div style={{ fontSize: 13, color: mutedColor, marginTop: 2 }}>
                            {item.description}
                          </div>
                        )}
                      </div>
                      <span
                        className="lustre-price-pill"
                        style={{ color: accentColor }}
                      >
                        ₹{Math.round(Number(item.price || 0))}
                      </span>
                    </div>
                  ))}
                </section>
              ))}
            </>
          )}
        </div>

        {/* Photos / Gallery from Drive + legacy URLs */}
        {(galleryMediaImages.length > 0 || (website?.gallery || []).length > 0) && (
          <div
            className="lustre-shop-card"
            style={{ backgroundColor: cardBg, color: textColor }}
          >
            <h2 style={{ color: textColor, margin: '0 0 12px' }}>Photos</h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                gap: 8,
              }}
            >
              {galleryMediaImages.map((mf) => (
                <img
                  key={mf.id}
                  src={`/media/${encodeURIComponent(mf.id)}`}
                  alt={mf.alt_text || mf.name || shop.name}
                  loading="lazy"
                  sizes="(max-width: 640px) 50vw, 320px"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                  }}
                  style={{
                    width: '100%',
                    height: 130,
                    objectFit: 'cover',
                    borderRadius: 14,
                    backgroundColor: '#f2efe8',
                  }}
                />
              ))}
              {(website?.gallery || []).map((url, idx) => (
                <img
                  key={`legacy-${idx}`}
                  src={url}
                  alt={shop.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                  }}
                  style={{
                    width: '100%',
                    height: 130,
                    objectFit: 'cover',
                    borderRadius: 14,
                    backgroundColor: '#f2efe8',
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Videos */}
        {videoMedia.length > 0 && (
          <div
            className="lustre-shop-card"
            style={{ backgroundColor: cardBg, color: textColor }}
          >
            <h2 style={{ color: textColor, margin: '0 0 12px' }}>Videos</h2>
            {videoMedia.map((vf) => {
              const embedUrl =
                vf.source_type === 'youtube'
                  ? parseYoutubeEmbedUrl(vf.external_url)
                  : vf.drive_file_id
                    ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview`
                    : null
              if (!embedUrl) return null
              return (
                <div key={vf.id} style={{ marginBottom: 12 }}>
                  <div
                    style={{
                      position: 'relative',
                      paddingBottom: '56.25%',
                      height: 0,
                      overflow: 'hidden',
                      borderRadius: 14,
                      backgroundColor: '#14201e',
                    }}
                  >
                    <iframe
                      loading="lazy"
                      src={embedUrl}
                      title={vf.alt_text || vf.name}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        border: 0,
                      }}
                      allow="autoplay; encrypted-media"
                      allowFullScreen
                    />
                  </div>
                  <div style={{ fontSize: 13, color: mutedColor, marginTop: 6 }}>
                    {vf.name}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Downloads & Menu PDFs */}
        {downloadMedia.length > 0 && (
          <div
            className="lustre-shop-card"
            style={{ backgroundColor: cardBg, color: textColor }}
          >
            <h2 style={{ color: textColor, margin: '0 0 12px' }}>Menus &amp; Downloads</h2>
            {downloadMedia.map((df) => (
              <div key={df.id} className="lustre-menu-item-row">
                <span style={{ color: textColor, fontWeight: 600 }}>{df.name}</span>
                <a
                  className="lustre-btn lustre-btn-secondary"
                  style={{ width: 'auto', padding: '8px 14px', minHeight: 36 }}
                  href={`/media/${encodeURIComponent(df.id)}?download=1`}
                  rel="noopener noreferrer"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        )}

        {/* Rewards */}
        {rewards.length > 0 && (
          <div
            className="lustre-shop-card"
            style={{ backgroundColor: cardBg, color: textColor }}
          >
            <h2 style={{ color: textColor, margin: '0 0 12px' }}>Loyalty Rewards</h2>
            {rewards.map((r) => (
              <div key={r.id} className="lustre-menu-item-row">
                <span style={{ color: textColor }}>{r.title}</span>
                <span className="lustre-shop-badge">{r.points_cost} pts</span>
              </div>
            ))}
          </div>
        )}

        {/* Hours & Address */}
        {(shop.address || shop.city || Object.keys(shop.hours || {}).length > 0) && (
          <div
            className="lustre-shop-card"
            style={{ backgroundColor: cardBg, color: textColor }}
          >
            <h2 style={{ color: textColor, margin: '0 0 8px' }}>Hours & Location</h2>
            {(shop.address || shop.city) && (
              <p style={{ color: mutedColor, margin: '0 0 10px' }}>
                {[shop.address, shop.city, shop.pincode].filter(Boolean).join(', ')}
              </p>
            )}
            {Object.entries(shop.hours || {}).map(([day, val]) => (
              <div key={day} className="lustre-menu-item-row">
                <span style={{ textTransform: 'uppercase', fontSize: 13, color: mutedColor }}>
                  {day}
                </span>
                <span style={{ fontSize: 14, color: textColor }}>{val}</span>
              </div>
            ))}
            {mapsQuery && (
              <div style={{ marginTop: 12 }}>
                <a
                  className="lustre-btn lustre-btn-secondary"
                  href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Maps
                </a>
              </div>
            )}
          </div>
        )}

        <footer style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: mutedColor }}>
          <div>
            <Link to="/" style={{ color: accentColor, fontWeight: 600, textDecoration: 'none' }}>
              Made with Lustre
            </Link>
          </div>
          <div style={{ marginTop: 6 }}>
            <Link to="/privacy" style={{ color: mutedColor, textDecoration: 'none' }}>
              Privacy Policy
            </Link>
            {' · '}
            <Link to="/terms" style={{ color: mutedColor, textDecoration: 'none' }}>
              Terms of Use
            </Link>
          </div>
        </footer>
      </main>
    </div>
  )
}

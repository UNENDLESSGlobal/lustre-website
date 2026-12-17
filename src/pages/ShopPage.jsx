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
])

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
          <Link to="/" style={{ color: accentColor, fontWeight: 600, textDecoration: 'none' }}>
            Made with Lustre
          </Link>
        </footer>
      </main>
    </div>
  )
}

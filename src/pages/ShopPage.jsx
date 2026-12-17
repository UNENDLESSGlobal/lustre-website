import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import LoadingState from '../components/LoadingState'
import { sanitizeWebsiteConfig } from '../lib/websiteConfig'
import { supabase, supabaseConfigError } from '../lib/supabase'
import '../styles/shopTemplates.css'
import NotFound from './NotFound'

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
  cafe: 'Café Menu',
  salon: 'Services',
  gym: 'Membership Plans',
  grocery: 'Products',
  boutique: 'Collections',
  repair: 'Repair Services',
  tuition: 'Courses & Batches',
  pharmacy: 'OTC Categories',
  other: 'Catalog',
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
  const [quoteDevice, setQuoteDevice] = useState('')
  const [quoteIssue, setQuoteIssue] = useState('')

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
  const rawItems = useMemo(() => bundle?.items || [], [bundle])
  const rewards = useMemo(() => bundle?.rewards || [], [bundle])
  const rawMedia = useMemo(() => bundle?.media || [], [bundle])

  const cfg = useMemo(
    () =>
      sanitizeWebsiteConfig(
        website?.config ?? website?.published_config ?? website?.draft_config ?? {
          businessTemplate: shop?.business_type || 'other',
          theme: {
            stylePreset: website?.template || 'warm',
            accentColor: shop?.settings?.accent || shop?.theme?.primary || '#0B6B5D',
          },
          branding: {
            logoUrl: shop?.logo_url || '',
            faviconUrl: website?.favicon_url || '',
            shareImageUrl: website?.share_image_url || '',
          },
          sections: website?.sections,
        },
        shop?.business_type || 'other',
        shop?.settings?.accent || shop?.theme?.primary || '#0B6B5D',
      ),
    [shop, website],
  )

  const tpl = cfg.businessTemplate
  const isTuition = tpl === 'tuition'
  const isPharmacy = tpl === 'pharmacy'
  const isFood = tpl === 'restaurant' || tpl === 'cafe'
  const hiddenSet = useMemo(() => new Set(cfg.hiddenItemIds || []), [cfg.hiddenItemIds])

  const media = useMemo(
    () =>
      rawMedia
        .filter((m) => !hiddenSet.has(m.id))
        .filter(
          (m) =>
            !isTuition ||
            m.kind !== 'image' ||
            m.section === 'logo' ||
            cfg.tuitionConsentConfirmed,
        ),
    [rawMedia, hiddenSet, isTuition, cfg.tuitionConsentConfirmed],
  )

  const items = useMemo(
    () => rawItems.filter((it) => !hiddenSet.has(it.id) && it.is_available !== false),
    [rawItems, hiddenSet],
  )

  const heroImage = useMemo(
    () =>
      media.find((m) => m.id === cfg.branding.heroCoverMediaId && m.kind === 'image') ||
      media.find((m) => m.section === 'hero' && m.kind === 'image' && m.source_type !== 'youtube'),
    [media, cfg.branding.heroCoverMediaId],
  )
  const galleryMediaImages = useMemo(
    () =>
      media.filter(
        (m) =>
          m.kind === 'image' &&
          m.section !== 'hero' &&
          m.section !== 'logo' &&
          m.source_type !== 'youtube',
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
            m.kind === 'document' ||
            m.section === 'downloads' ||
            m.section === 'menu'),
      ),
    [media],
  )

  const itemsLabel = ITEMS_LABEL_BY_TYPE[tpl] || 'Catalog'
  const itemsPageSlug = ITEMS_PAGE_BY_TYPE[tpl]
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
    return <LoadingState message="Loading storefront..." />
  }

  if (state.error) {
    return (
      <div className="lustre-status-shell">
        <div className="lustre-status-card" role="alert">
          <span className="lustre-status-pill">Connection issue</span>
          <h1>Unable to load shop page</h1>
          <p>{state.error}</p>
          <div className="lustre-status-actions">
            <button type="button" className="lustre-btn" onClick={() => window.location.reload()}>
              Try again
            </button>
            <Link className="lustre-btn lustre-btn-secondary" to="/">
              Back to Lustre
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
        message="We could not find an active Lustre page for this link. Double-check the username or ask the business owner for their updated link."
        showNavbar={false}
      />
    )
  }

  const showPhone = cfg.contact.showPhone && shop.settings?.showPhone !== false && Boolean(shop.phone)
  const showAddress = cfg.contact.showAddress && Boolean(shop.address || shop.city || shop.pincode)
  const showHours = cfg.contact.showHours && Object.keys(shop.hours || {}).length > 0
  const waDigits = cfg.contact.showWhatsApp ? normalizeWaPhone(shop.whatsapp_number || (showPhone ? shop.phone : '')) : ''
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hi ${shop.name}!`)}`
    : null
  const primaryCtaLabel =
    cfg.branding.ctaLabel ||
    (isPharmacy
      ? 'Contact on WhatsApp'
      : tpl === 'tuition'
        ? 'Book Free Demo Class'
        : tpl === 'gym'
          ? 'Claim Free Trial'
          : 'Chat on WhatsApp')

  const isItemsView = Boolean(subPage) && subPage === itemsPageSlug
  if (subPage && !isItemsView && subPage !== 'privacy' && subPage !== 'join') {
    return <NotFound title="Page not found" message="This shop page does not exist." showNavbar={false} />
  }

  const mapsQuery = encodeURIComponent([shop.name, shop.address, shop.city, shop.pincode].filter(Boolean).join(' '))
  const mapsUrl = cfg.contact.mapUrl || `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`
  const heroCoverUrl = heroImage
    ? `/media/${encodeURIComponent(heroImage.id)}`
    : cfg.branding.heroCoverUrl || ''
  const logoUrl = cfg.branding.logoUrl || shop.logo_url || ''
  const pageBg = cfg.theme.darkMode
    ? '#0E1514'
    : cfg.theme.stylePreset === 'bold'
      ? '#0F172A'
      : cfg.theme.stylePreset === 'clean'
        ? '#FFFFFF'
        : '#FBF8F2'

  const visibleGroups =
    selectedCategoryId === 'all'
      ? groupedItems
      : groupedItems.filter((g) => g.category.id === selectedCategoryId)

  const customById = new Map(cfg.customSections.map((c) => [c.id, c]))

  const renderSection = (sec) => {
    if (!sec.enabled || sec.id === 'hero') return null
    if (sec.type === 'custom') {
      const cs = customById.get(sec.id)
      if (!cs) return null
      if (cs.kind === 'text' && cs.body) {
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{cs.title}</h2>
            <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{cs.body}</p>
          </section>
        )
      }
      if (cs.kind === 'gallery') {
        const imgs = galleryMediaImages.filter((m) => cs.mediaIds.length === 0 || cs.mediaIds.includes(m.id))
        if (imgs.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{cs.title}</h2>
            <div className="media-grid">
              {imgs.map((mf) => (
                <img
                  key={mf.id}
                  loading="lazy"
                  className="media-tile"
                  src={`/media/${encodeURIComponent(mf.id)}`}
                  alt={mf.alt_text || mf.name || shop.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                  }}
                />
              ))}
            </div>
          </section>
        )
      }
      if (cs.kind === 'downloads') {
        const docs = downloadMedia.filter((m) => cs.mediaIds.length === 0 || cs.mediaIds.includes(m.id))
        if (docs.length === 0) return null
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{cs.title}</h2>
            {docs.map((df) => (
              <div key={df.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{df.name}</strong>
                <a className="btn btn-sm btn-outline" href={`/media/${encodeURIComponent(df.id)}?download=1`} rel="noopener noreferrer">
                  Download
                </a>
              </div>
            ))}
          </section>
        )
      }
      if (cs.kind === 'links' && cs.links.length > 0) {
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{cs.title}</h2>
            <div style={{ display: 'grid', gap: 8 }}>
              {cs.links.map((lk, idx) => (
                <a key={idx} className="btn btn-outline" href={lk.url} target="_blank" rel="noopener noreferrer">
                  {lk.label}
                </a>
              ))}
            </div>
          </section>
        )
      }
      if (cs.kind === 'faq' && cs.faqItems.length > 0) {
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{cs.title}</h2>
            {cs.faqItems.map((f, idx) => (
              <details key={idx} className="faq-item">
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </section>
        )
      }
      return null
    }

    switch (sec.id) {
      case 'disclaimer':
        if (!isPharmacy) return null
        return (
          <section key={sec.id} className="disclaimer-banner sec-full" role="note">
            <strong>Medical &amp; Privacy Notice:</strong> {shop.name} showcases Over-the-Counter (OTC)
            wellness products and store offers only. This website does not provide medical advice,
            diagnosis, or collect prescriptions or personal health data.
          </section>
        )
      case 'specials':
        if (cfg.specials.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            <div className="cards-2up">
              {cfg.specials.map((sp, i) => (
                <div key={i} className="subcard">
                  <div className="row">
                    <strong>{sp.title}</strong>
                    {sp.price && <span className="pill pill-primary">₹{sp.price}</span>}
                  </div>
                  {sp.tag && <span className="caption">{sp.tag}</span>}
                  {sp.description && <p className="muted" style={{ margin: '6px 0 0' }}>{sp.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )
      case 'packages':
        if (cfg.packages.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            <div className="cards-3up">
              {cfg.packages.map((pk, i) => (
                <div key={i} className="subcard">
                  <h3>{pk.title}</h3>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0' }}>
                    {pk.price && <span className="pill pill-primary">₹{pk.price}</span>}
                    {pk.duration && <span className="pill pill-neutral">{pk.duration}</span>}
                  </div>
                  {pk.description && <p className="muted" style={{ margin: '4px 0 0' }}>{pk.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )
      case 'warranty':
        if (!cfg.warrantyText && cfg.brandsSupported.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            {cfg.warrantyText && <div className="warranty-strip">✓ {cfg.warrantyText}</div>}
            {cfg.brandsSupported.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {cfg.brandsSupported.map((b, i) => (
                  <span key={i} className="pill pill-neutral">{b}</span>
                ))}
              </div>
            )}
          </section>
        )
      case 'items':
      case 'services':
        if (groupedItems.length === 0) return null
        return (
          <section key={sec.id} className="card sec-main" id="catalog">
            <div className="row" style={{ marginBottom: 10 }}>
              <h2 style={{ margin: 0 }}>{sec.title || itemsLabel}</h2>
              {itemsPageSlug && !isItemsView && (
                <Link className="pill pill-primary" to={`/${canonicalHandle}/${itemsPageSlug}`}>
                  View all
                </Link>
              )}
            </div>
            {groupedItems.length > 1 && (
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8 }}>
                <button
                  type="button"
                  className={`pill ${selectedCategoryId === 'all' ? 'pill-primary' : 'pill-neutral'}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedCategoryId('all')}
                >
                  All
                </button>
                {groupedItems.map((g) => (
                  <button
                    key={g.category.id}
                    type="button"
                    className={`pill ${selectedCategoryId === g.category.id ? 'pill-primary' : 'pill-neutral'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedCategoryId(g.category.id)}
                  >
                    {g.category.name}
                  </button>
                ))}
              </div>
            )}
            {visibleGroups.map((group) => (
              <div key={group.category.id} style={{ marginTop: 14 }}>
                <h3 style={{ textTransform: 'uppercase', fontSize: 12, letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: 8 }}>
                  {group.category.name}
                </h3>
                <div className="catalog-grid">
                  {group.items.map((item) => {
                    const veg = typeof item.attrs?.veg === 'string' ? item.attrs.veg : ''
                    const dur = typeof item.attrs?.duration_min === 'number' ? `${item.attrs.duration_min} min` : ''
                    return (
                      <article key={item.id} className="subcard" style={{ display: 'flex', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ display: 'flex', gap: 10, minWidth: 0, flex: 1 }}>
                          {item.photo_url && (
                            <img
                              src={item.photo_url}
                              alt={item.name}
                              loading="lazy"
                              style={{ width: 56, height: 56, borderRadius: 12, objectFit: 'cover', flex: '0 0 auto' }}
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700 }}>
                              {veg && <span className={`diet-dot ${veg === 'nonveg' ? 'nonveg' : veg === 'egg' ? 'egg' : ''}`} />}
                              {item.name}
                            </div>
                            {item.description && <p className="caption" style={{ margin: '3px 0' }}>{item.description}</p>}
                            {dur && <span className="caption">{dur}</span>}
                            {tpl === 'grocery' && (
                              <span className="pill pill-success" style={{ fontSize: 11, padding: '2px 8px', marginTop: 4 }}>
                                In Stock
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="pill pill-primary" style={{ flex: '0 0 auto' }}>
                          {item.attrs?.from ? 'From ' : ''}₹{Math.round(Number(item.price || 0))}
                        </span>
                      </article>
                    )
                  })}
                </div>
              </div>
            ))}
          </section>
        )
      case 'timetable':
        if (cfg.timetable.length === 0 && !shop.settings?.timetable) return null
        return (
          <section key={sec.id} className="card sec-main">
            <h2>{sec.title}</h2>
            {cfg.timetable.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table className="timetable-table">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Session</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cfg.timetable.map((slot, idx) => (
                      <tr key={idx}>
                        <td>{slot.day}</td>
                        <td><strong>{slot.time}</strong></td>
                        <td>{slot.title}</td>
                        <td>{slot.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{shop.settings?.timetable}</p>
            )}
          </section>
        )
      case 'team':
        if (cfg.team.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            <div className="team-grid">
              {cfg.team.map((tm, idx) => (
                <div key={idx} className="subcard">
                  <h3 style={{ marginBottom: 2 }}>{tm.name}</h3>
                  {tm.role && <div className="caption" style={{ color: 'var(--primary)', fontWeight: 600 }}>{tm.role}</div>}
                  {tm.bio && <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>{tm.bio}</p>}
                </div>
              ))}
            </div>
          </section>
        )
      case 'delivery':
        if (!cfg.deliveryArea && !cfg.deliveryMinOrder && !cfg.pharmacyLicence && downloadMedia.length === 0) return null
        return (
          <section key={sec.id} className="card sec-side">
            <h2>{sec.title}</h2>
            {cfg.deliveryArea && <p style={{ margin: '0 0 8px' }}><strong>Delivery area:</strong> {cfg.deliveryArea}</p>}
            {cfg.deliveryMinOrder && <p className="caption" style={{ margin: '0 0 8px' }}>Min order: {cfg.deliveryMinOrder}</p>}
            {isPharmacy && cfg.pharmacyLicence && (
              <p className="caption" style={{ margin: '0 0 8px' }}><strong>Drug Licence:</strong> {cfg.pharmacyLicence}</p>
            )}
            {downloadMedia.slice(0, 3).map((df) => (
              <div key={df.id} className="row" style={{ marginTop: 8 }}>
                <span className="caption">{df.name}</span>
                <a className="btn btn-sm btn-secondary" href={`/media/${encodeURIComponent(df.id)}?download=1`}>
                  Download Flyer
                </a>
              </div>
            ))}
          </section>
        )
      case 'size_guide':
        if (!cfg.sizeGuideNote) return null
        return (
          <section key={sec.id} className="card sec-side">
            <h2>{sec.title}</h2>
            <p style={{ margin: 0, whiteSpace: 'pre-line' }}>{cfg.sizeGuideNote}</p>
          </section>
        )
      case 'quote':
        if (tpl !== 'repair' || !waDigits) return null
        return (
          <section key={sec.id} className="card sec-side" id="quote">
            <h2>{sec.title}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const msg = `Hi ${shop.name}, Quote Request:\nDevice: ${quoteDevice}\nIssue: ${quoteIssue}`
                window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
              }}
            >
              <label htmlFor="sp-rq-device">Device / Model</label>
              <input id="sp-rq-device" type="text" required value={quoteDevice} onChange={(e) => setQuoteDevice(e.target.value)} placeholder="e.g. iPhone 13 screen" />
              <label htmlFor="sp-rq-issue">Issue</label>
              <textarea id="sp-rq-issue" rows={2} required value={quoteIssue} onChange={(e) => setQuoteIssue(e.target.value)} placeholder="Cracked glass, battery drains..." />
              <div style={{ marginTop: 12 }}>
                <button type="submit" className="btn btn-wa">Send Quote on WhatsApp</button>
              </div>
            </form>
          </section>
        )
      case 'downloads':
        if (downloadMedia.length === 0) return null
        return (
          <section key={sec.id} className="card sec-side">
            <h2>{sec.title}</h2>
            {downloadMedia.map((df) => (
              <div key={df.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <strong>{df.name}</strong>
                <a className="btn btn-sm btn-outline" href={`/media/${encodeURIComponent(df.id)}?download=1`} rel="noopener noreferrer">
                  Download
                </a>
              </div>
            ))}
          </section>
        )
      case 'gallery':
        if (galleryMediaImages.length === 0) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            <div className="media-grid">
              {galleryMediaImages.map((mf) => (
                <img
                  key={mf.id}
                  loading="lazy"
                  className="media-tile"
                  src={`/media/${encodeURIComponent(mf.id)}`}
                  alt={mf.alt_text || mf.name || shop.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                  }}
                />
              ))}
            </div>
          </section>
        )
      case 'testimonials':
      case 'reviews': {
        const list = isTuition ? cfg.testimonials.filter((t) => t.consentConfirmed) : cfg.testimonials
        if (list.length === 0 && !website?.google_review_url) return null
        return (
          <section key={sec.id} className="card sec-full">
            <h2>{sec.title}</h2>
            {list.length > 0 && (
              <div className="cards-2up" style={{ marginBottom: 12 }}>
                {list.map((tm, idx) => (
                  <blockquote key={idx} className="subcard" style={{ margin: 0 }}>
                    <div className="caption">{'★'.repeat(tm.rating)}</div>
                    <p style={{ margin: '6px 0' }}>"{tm.quote}"</p>
                    <footer style={{ textAlign: 'left', marginTop: 6 }}>— <strong>{tm.author}</strong></footer>
                  </blockquote>
                ))}
              </div>
            )}
            {website?.google_review_url && (
              <a className="btn btn-outline btn-sm" href={website.google_review_url} target="_blank" rel="noopener noreferrer">
                View Reviews
              </a>
            )}
          </section>
        )
      }
      case 'about':
        if (!shop.description) return null
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{sec.title}</h2>
            <p style={{ margin: 0 }}>{shop.description}</p>
          </section>
        )
      case 'hours':
        if (!showAddress && !showHours) return null
        return (
          <section key={sec.id} className="card sec-side">
            <h2>{sec.title}</h2>
            {showAddress && (
              <p style={{ marginTop: 0 }}>{[shop.address, shop.city, shop.pincode].filter(Boolean).join(', ')}</p>
            )}
            {showHours &&
              Object.entries(shop.hours || {}).map(([day, val]) => (
                <div key={day} className="row" style={{ fontSize: 14, padding: '3px 0' }}>
                  <span style={{ textTransform: 'uppercase' }}>{day}</span>
                  <span>{val}</span>
                </div>
              ))}
            {showAddress && (
              <div style={{ marginTop: 12 }}>
                <a className="btn btn-outline btn-sm" href={mapsUrl} target="_blank" rel="noopener noreferrer">
                  Open in Maps
                </a>
              </div>
            )}
          </section>
        )
      case 'rewards':
        if (rewards.length === 0) return null
        return (
          <section key={sec.id} className="card sec-side">
            <h2>{sec.title}</h2>
            {rewards.map((r) => (
              <div key={r.id} className="row" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span>{r.title}</span>
                <span className="badge">{r.points_cost} pts</span>
              </div>
            ))}
          </section>
        )
      case 'faq':
        if (cfg.faq.length === 0) return null
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{sec.title}</h2>
            {cfg.faq.map((f, idx) => (
              <details key={idx} className="faq-item">
                <summary>{f.question}</summary>
                <p>{f.answer}</p>
              </details>
            ))}
          </section>
        )
      case 'contact':
        if (!showPhone && !waHref) return null
        return (
          <section key={sec.id} className="card sec-half">
            <h2>{sec.title}</h2>
            {showPhone && <p style={{ margin: '0 0 10px' }}>Phone: {shop.phone}</p>}
            {waHref && (
              <a className="btn btn-wa" href={waHref} target="_blank" rel="noopener noreferrer">
                Chat on WhatsApp
              </a>
            )}
          </section>
        )
      default:
        return null
    }
  }

  return (
    <div style={{ backgroundColor: pageBg, minHeight: '100vh' }}>
      <main className="wrap wrap-wide">
        <div
          className={`shop-shell tpl-${tpl} style-${cfg.theme.stylePreset} font-${cfg.theme.fontPairing} ${cfg.theme.darkMode ? 'theme-dark' : 'theme-light'}`}
          style={{ '--primary': cfg.theme.accentColor }}
        >
          <header className={`shop-hero${heroCoverUrl ? ' has-cover' : ''}`}>
            {tpl === 'restaurant' && heroCoverUrl && (
              <img
                loading="eager"
                className="hero-cover"
                src={heroCoverUrl}
                alt={heroImage?.alt_text || shop.name}
                onError={(e) => {
                  e.currentTarget.onerror = null
                  e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                }}
              />
            )}
            <div>
              <div className="hero-top-meta">
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {showAddress && shop.city && <span className="badge">{shop.city}</span>}
                  {isPharmacy && <span className="pill pill-primary">OTC Products Only</span>}
                  {isPharmacy && cfg.pharmacyLicence && (
                    <span className="pill pill-neutral">Lic. {cfg.pharmacyLicence}</span>
                  )}
                </div>
              </div>
              {tpl === 'boutique' && <div className="eyebrow">{shop.category || 'Boutique Lookbook'}</div>}
              {logoUrl && <img className="shop-logo" src={logoUrl} alt={`${shop.name} logo`} loading="lazy" />}
              <h1>{shop.name}</h1>
              {(cfg.branding.heroTagline || shop.description) && (
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  {cfg.branding.heroTagline || shop.description}
                </p>
              )}
              <div className="hero-actions">
                {waHref && (
                  <a className="btn btn-wa" href={waHref} target="_blank" rel="noopener noreferrer">
                    {primaryCtaLabel}
                  </a>
                )}
                {showPhone && (
                  <a className="btn btn-outline" href={`tel:${shop.phone}`}>
                    Call
                  </a>
                )}
                {itemsPageSlug && !isItemsView && (
                  <Link className="btn btn-secondary" to={`/${canonicalHandle}/${itemsPageSlug}`}>
                    {itemsLabel}
                  </Link>
                )}
                {isFood && (
                  <Link className="btn btn-outline" to={`/${canonicalHandle}/menu?t=1`}>
                    Table QR Order
                  </Link>
                )}
              </div>
            </div>
            {tpl !== 'restaurant' && heroCoverUrl && (
              <div style={{ marginTop: 14 }}>
                <img
                  loading="eager"
                  className="hero-cover"
                  src={heroCoverUrl}
                  alt={heroImage?.alt_text || shop.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = NEUTRAL_MEDIA_PLACEHOLDER
                  }}
                />
              </div>
            )}
          </header>

          <div className="shop-sections-grid">
            {cfg.sections.map(renderSection)}
            {videoMedia.length > 0 && (
              <section className="card sec-half">
                <h2>Videos</h2>
                {videoMedia.map((vf) => {
                  const embed =
                    vf.source_type === 'youtube'
                      ? parseYoutubeEmbedUrl(vf.external_url)
                      : vf.drive_file_id
                        ? `https://drive.google.com/file/d/${encodeURIComponent(vf.drive_file_id)}/preview`
                        : null
                  if (!embed) return null
                  return (
                    <div key={vf.id} style={{ marginBottom: 12 }}>
                      <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: 14, background: '#111' }}>
                        <iframe
                          loading="lazy"
                          src={embed}
                          title={vf.alt_text || vf.name}
                          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                          allowFullScreen
                        />
                      </div>
                      <p className="caption">{vf.name}</p>
                    </div>
                  )
                })}
              </section>
            )}
          </div>

          {cfg.contact.showWhatsAppButton && waHref && (
            <a className="fab-wa" href={waHref} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          )}

          <footer>
            <p><Link to="/">Made with Lustre. Get your shop a free website.</Link></p>
            <p className="caption" style={{ marginTop: 6 }}>
              <Link to="/privacy">Privacy Policy</Link> &middot; <Link to="/terms">Terms of Use</Link>
            </p>
          </footer>
        </div>
      </main>
    </div>
  )
}

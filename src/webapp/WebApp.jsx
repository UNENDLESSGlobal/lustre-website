import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { ownerSupabaseError } from '../lib/ownerSupabase'
import { WebAppProvider, useWebApp } from './WebAppContext'
import AuthScreen from './AuthScreen'
import { AnchoredPopover } from './components/Motion'
import {
  PUBLIC_BASE_URL,
  getPlanLabel,
  getShopHandle,
  initials,
  isTrialExpired,
  planTotalDays,
  trialDaysLeft,
} from './helpers'
import {
  IconCustomers,
  IconExternal,
  IconGift,
  IconHome,
  IconKey,
  IconLogout,
  IconMenu,
  IconMore,
  IconOffer,
  IconOrders,
  IconPlusCircle,
  IconQr,
  IconStar,
  IconTable,
} from './icons'
import HomeView from './views/HomeView'
import OrdersView from './views/OrdersView'
import CustomersView from './views/CustomersView'
import MenuView from './views/MenuView'
import { GiveRewardView, VisitView } from './views/VisitAndRewardViews'
import { QrPosterView, TableQrView } from './views/QrViews'
import OffersView from './views/OffersView'
import PlansView, { PlanPaymentView } from './views/PlansView'
import { GeminiKeyView } from './views/GeminiViews'
import {
  LoyaltySettingsView,
  MoreView,
  ShopSettingsView,
  WebsiteEditorView,
} from './views/MoreViews'
import './webapp.css'

const DESKTOP_PRIMARY_NAV = [
  { key: 'home', label: 'Home', path: '/app', icon: IconHome },
  { key: 'orders', label: 'Orders', path: '/app/orders', icon: IconOrders },
  { key: 'customers', label: 'Customers', path: '/app/customers', icon: IconCustomers },
  { key: 'menu', label: 'Menu', path: '/app/menu', icon: IconMenu },
]

const QUICK_NAV = [
  { key: 'visit', label: 'Record visit', path: '/app/visit', icon: IconPlusCircle },
  { key: 'give-reward', label: 'Give reward', path: '/app/give-reward', icon: IconGift },
  { key: 'offers', label: 'Send offer', path: '/app/offers', icon: IconOffer },
  { key: 'qr', label: 'Show QR', path: '/app/qr', icon: IconQr },
  { key: 'tables', label: 'Table QR codes', path: '/app/tables', icon: IconTable },
]

const MOBILE_NAV = [
  ...DESKTOP_PRIMARY_NAV,
  { key: 'more', label: 'More', path: '/app/more', icon: IconMore },
]

function activeMobileKey(pathname) {
  if (pathname.startsWith('/app/orders')) return 'orders'
  if (pathname.startsWith('/app/customers')) return 'customers'
  if (pathname.startsWith('/app/menu')) return 'menu'
  if (
    pathname.startsWith('/app/more') ||
    pathname.startsWith('/app/website') ||
    pathname.startsWith('/app/loyalty') ||
    pathname.startsWith('/app/settings') ||
    pathname.startsWith('/app/plans') ||
    pathname.startsWith('/app/gemini-key')
  ) {
    return 'more'
  }
  return 'home'
}

function activeDesktopPrimaryKey(pathname) {
  if (pathname.startsWith('/app/orders')) return 'orders'
  if (pathname.startsWith('/app/customers')) return 'customers'
  if (pathname.startsWith('/app/menu')) return 'menu'
  if (pathname === '/app' || pathname === '/app/') {
    return 'home'
  }
  return null
}

function activeQuickKey(pathname) {
  if (pathname.startsWith('/app/visit')) return 'visit'
  if (pathname.startsWith('/app/give-reward')) return 'give-reward'
  if (pathname.startsWith('/app/offers')) return 'offers'
  if (pathname.startsWith('/app/qr')) return 'qr'
  if (pathname.startsWith('/app/tables')) return 'tables'
  return null
}

function SidebarNavList({ items, activeKey, badgeCounts = {}, onNavigate, style }) {
  const listRef = useRef(null)
  const itemRefs = useRef(new Map())
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false })

  const measure = () => {
    const el = activeKey ? itemRefs.current.get(activeKey) : null
    if (!el) {
      setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev))
      return
    }
    setPill({
      top: el.offsetTop,
      height: el.offsetHeight,
      visible: true,
    })
  }

  useLayoutEffect(() => {
    measure()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, items.length])

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !listRef.current) return
    const ro = new ResizeObserver(() => measure())
    ro.observe(listRef.current)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey])

  return (
    <nav ref={listRef} className="wa-nav-list" style={style}>
      <div
        className="wa-sidebar-pill"
        aria-hidden="true"
        style={{
          transform: `translate3d(0, ${pill.top}px, 0)`,
          height: pill.height || 40,
          opacity: pill.visible ? 1 : 0,
        }}
      />
      {items.map((item) => {
        const Icon = item.icon
        const active = activeKey === item.key
        const badge = badgeCounts[item.key] || 0
        return (
          <button
            key={item.key}
            ref={(node) => {
              if (node) itemRefs.current.set(item.key, node)
              else itemRefs.current.delete(item.key)
            }}
            type="button"
            className={`wa-nav-item ${active ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.path)}
          >
            <Icon size={18} />
            <span>{item.label}</span>
            {badge > 0 && <span className="wa-nav-badge">{badge}</span>}
          </button>
        )
      })}
    </nav>
  )
}

function PlanExpiredGate({ shop, onRenew, onSignOut }) {
  return (
    <div style={{ maxWidth: 520, margin: '48px auto', textAlign: 'center' }}>
      <div className="wa-card" style={{ padding: '36px 28px', display: 'grid', gap: 14 }}>
        <span className="wa-badge wa-badge-danger" style={{ justifySelf: 'center', padding: '6px 14px', fontSize: 12.5 }}>
          {getPlanLabel(shop)} expired
        </span>
        <h1 style={{ fontSize: 23, fontWeight: 700 }}>
          Renew to unlock {shop?.name || 'your shop'}
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--w-ink-muted)', lineHeight: 1.55 }}>
          Your plan has ended, so your public website, digital menu, table QR ordering, loyalty
          rewards, and dashboard editing are currently paused. Choose Monthly or Yearly to reactivate
          within 24 hours.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 4 }}>
          <button type="button" className="wa-btn wa-btn-primary" onClick={onRenew}>
            View plans &amp; renew
          </button>
          <button type="button" className="wa-btn wa-btn-secondary" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  )
}

function WebAppShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    authReady,
    user,
    shop,
    shopLoading,
    refreshAll,
    newOrdersCount,
    resolvedTheme,
    animationsOn,
    toast,
    signOut,
  } = useWebApp()

  const [accountOpen, setAccountOpen] = useState(false)

  // Close popover whenever route changes
  useEffect(() => {
    setAccountOpen(false)
  }, [location.pathname])

  const mobileKey = activeMobileKey(location.pathname)
  const mobileIdx = Math.max(0, MOBILE_NAV.findIndex((n) => n.key === mobileKey))
  const desktopPrimaryKey = activeDesktopPrimaryKey(location.pathname)
  const quickKey = activeQuickKey(location.pathname)
  const handle = getShopHandle(shop)
  const expired = isTrialExpired(shop)
  const daysLeft = trialDaysLeft(shop)
  const totalDays = planTotalDays(shop)
  const planPct = Math.max(0, Math.min(100, Math.round((daysLeft / totalDays) * 100)))
  const planLabel = getPlanLabel(shop)
  const allowWhileExpired =
    location.pathname.startsWith('/app/plans') || location.pathname.startsWith('/app/more')

  const themeClass = `wa-root ${animationsOn ? '' : 'wa-no-anim'}`

  if (ownerSupabaseError) {
    return (
      <div className={themeClass} data-w-theme={resolvedTheme}>
        <div className="wa-auth-shell" style={{ width: '100%' }}>
          <div className="wa-auth-card">
            <h2 style={{ fontSize: 18 }}>Web app configuration missing</h2>
            <p style={{ fontSize: 13.5, color: 'var(--w-ink-muted)', marginTop: 8 }}>
              {ownerSupabaseError}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (!authReady || (user && shopLoading && !shop)) {
    return (
      <div className={themeClass} data-w-theme={resolvedTheme}>
        <div className="wa-auth-shell" style={{ width: '100%' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <img src="/images/lustre-logo.png" alt="Lustre" width={40} height={40} style={{ borderRadius: 12 }} />
            <div style={{ fontSize: 13.5, color: 'var(--w-ink-muted)', fontWeight: 500 }}>
              Loading Lustre...
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div data-w-theme={resolvedTheme} className={animationsOn ? '' : 'wa-no-anim'}>
        <AuthScreen />
      </div>
    )
  }

  if (!shop) {
    return (
      <div data-w-theme={resolvedTheme} className={animationsOn ? '' : 'wa-no-anim'}>
        <AuthScreen userNeedsShop onCreatedShop={refreshAll} />
      </div>
    )
  }

  return (
    <div className={themeClass} data-w-theme={resolvedTheme}>
      {/* Desktop left sidebar navigation */}
      <aside className="wa-sidebar" aria-label="Main navigation">
        <a
          href="/app"
          className="wa-brand"
          onClick={(e) => {
            e.preventDefault()
            navigate('/app')
          }}
        >
          <img src="/images/lustre-logo.png" alt="Lustre" width={32} height={32} />
          <div className="wa-brand-text">
            <div className="wa-brand-name">{shop.name}</div>
            <div className="wa-brand-sub">@{handle}</div>
          </div>
        </a>

        <SidebarNavList
          items={DESKTOP_PRIMARY_NAV}
          activeKey={desktopPrimaryKey}
          badgeCounts={{ orders: newOrdersCount }}
          onNavigate={(path) => navigate(path)}
        />

        <div className="wa-sidebar-divider" />
        <div className="wa-sidebar-label">Quick actions</div>
        <SidebarNavList
          items={QUICK_NAV}
          activeKey={quickKey}
          onNavigate={(path) => navigate(path)}
          style={{ marginTop: 0 }}
        />

        {/* Account button + origin-aware sliding popover */}
        <div className="wa-sidebar-footer">
          <AnchoredPopover
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            placement="top-left"
            trigger={
              <button
                type="button"
                className="wa-account-trigger"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((v) => !v)}
              >
                <span className="wa-avatar" style={{ width: 34, height: 34, fontSize: 12.5 }}>
                  {initials(shop.name || user?.email)}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 13.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {shop.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: expired ? 'var(--w-danger)' : 'var(--w-emerald)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {expired ? 'Plan expired' : `${planLabel.replace(' Plan', '')} · ${daysLeft}d left`}
                  </div>
                </div>
              </button>
            }
          >
            <div style={{ padding: '4px 6px 8px' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--w-ink)' }}>{shop.name}</div>
              <div
                style={{
                  fontSize: 12,
                  color: 'var(--w-ink-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.email}
              </div>

              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderRadius: 18,
                  background: expired ? 'var(--w-danger-soft)' : 'var(--w-surface-alt)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{planLabel}</span>
                  <span
                    className={`wa-badge ${expired ? 'wa-badge-danger' : 'wa-badge-emerald'}`}
                    style={{ fontSize: 11, padding: '2px 8px' }}
                  >
                    {expired ? 'Expired' : `${daysLeft}d left`}
                  </span>
                </div>
                <div className="wa-plan-bar" style={{ margin: '7px 0 9px' }}>
                  <div
                    className={`wa-plan-bar-fill ${expired || daysLeft <= 5 ? 'is-low' : ''}`}
                    style={{ width: `${expired ? 100 : planPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="wa-btn wa-btn-primary wa-btn-sm wa-btn-full"
                  onClick={() => {
                    setAccountOpen(false)
                    navigate('/app/plans')
                  }}
                >
                  <IconStar size={13} /> {expired ? 'Renew plan' : 'View / Renew plan'}
                </button>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--w-border)', paddingTop: 6, display: 'grid', gap: 2 }}>
              <a
                href={`${PUBLIC_BASE_URL}/${handle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="wa-popover-item"
                onClick={() => setAccountOpen(false)}
              >
                <IconExternal size={15} />
                <span>View live website</span>
              </a>
              <button
                type="button"
                className="wa-popover-item"
                onClick={() => {
                  setAccountOpen(false)
                  navigate('/app/more')
                }}
              >
                <IconMore size={15} />
                <span>Settings &amp; preferences</span>
              </button>
              <button
                type="button"
                className="wa-popover-item"
                onClick={() => {
                  setAccountOpen(false)
                  navigate('/app/gemini-key')
                }}
              >
                <IconKey size={15} />
                <span>Gemini API key</span>
              </button>
              <button
                type="button"
                className="wa-popover-item"
                style={{ color: 'var(--w-danger)' }}
                onClick={() => {
                  setAccountOpen(false)
                  signOut()
                }}
              >
                <IconLogout size={15} />
                <span style={{ fontWeight: 600 }}>Sign out</span>
              </button>
            </div>
          </AnchoredPopover>
        </div>
      </aside>

      {/* Main area */}
      <div className="wa-main">
        {/* Mobile top header */}
        <header className="wa-topbar">
          <div className="wa-topbar-left">
            <img src="/images/lustre-logo.png" alt="Lustre" width={26} height={26} style={{ borderRadius: 8 }} />
            <span className="wa-topbar-title">{shop.name}</span>
          </div>
          {expired ? (
            <button
              type="button"
              className="wa-btn wa-btn-primary wa-btn-sm"
              style={{ padding: '5px 12px', fontSize: 12 }}
              onClick={() => navigate('/app/plans')}
            >
              Renew
            </button>
          ) : (
            <a
              href={`${PUBLIC_BASE_URL}/${handle}`}
              target="_blank"
              rel="noopener noreferrer"
              className="wa-btn wa-btn-secondary wa-btn-sm"
              style={{ padding: '5px 12px', fontSize: 12 }}
            >
              Site <IconExternal size={12} />
            </a>
          )}
        </header>

        <main className="wa-content">
          <div key={location.pathname} className="wa-page-enter">
            {expired && !allowWhileExpired ? (
              <PlanExpiredGate
                shop={shop}
                onRenew={() => navigate('/app/plans')}
                onSignOut={signOut}
              />
            ) : (
              <Routes>
                <Route index element={<HomeView />} />
                <Route path="orders" element={<OrdersView />} />
                <Route path="customers" element={<CustomersView />} />
                <Route path="menu" element={<MenuView />} />
                <Route path="visit" element={<VisitView />} />
                <Route path="give-reward" element={<GiveRewardView />} />
                <Route path="qr" element={<QrPosterView />} />
                <Route path="tables" element={<TableQrView />} />
                <Route path="offers" element={<OffersView />} />
                <Route path="plans" element={<PlansView />} />
                <Route path="plans/:planId/pay" element={<PlanPaymentView />} />
                <Route path="gemini-key" element={<GeminiKeyView />} />
                <Route path="more" element={<MoreView />} />
                <Route path="website" element={<WebsiteEditorView />} />
                <Route path="loyalty" element={<LoyaltySettingsView />} />
                <Route path="settings" element={<ShopSettingsView />} />
                <Route path="*" element={<Navigate to="/app" replace />} />
              </Routes>
            )}
          </div>
        </main>
      </div>

      {/* Mobile floating pill bottom navigation bar with flying capsule */}
      <nav className="wa-bottom-nav" aria-label="Mobile navigation">
        <div className="wa-bottom-track">
          <div
            className="wa-bottom-pill"
            aria-hidden="true"
            style={{ transform: `translate3d(${mobileIdx * 100}%, 0, 0)` }}
          />
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon
            const active = mobileKey === item.key
            return (
              <button
                key={item.key}
                type="button"
                className={`wa-bottom-tab ${active ? 'is-active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                {item.key === 'orders' && newOrdersCount > 0 && (
                  <span className="wa-bottom-dot" aria-label={`${newOrdersCount} new orders`} />
                )}
              </button>
            )
          })}
        </div>
      </nav>

      <div id="wa-modal-root" />

      {toast && (
        <div
          className={`wa-toast ${
            toast.tone === 'success' ? 'is-success' : toast.tone === 'error' ? 'is-error' : ''
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </div>
  )
}

export default function WebApp() {
  return (
    <WebAppProvider>
      <WebAppShell />
    </WebAppProvider>
  )
}

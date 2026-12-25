import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { ownerSupabaseError } from '../lib/ownerSupabase'
import { WebAppProvider, useWebApp } from './WebAppContext'
import AuthScreen from './AuthScreen'
import { PUBLIC_BASE_URL, getShopHandle } from './helpers'
import {
  IconCustomers,
  IconExternal,
  IconGift,
  IconHome,
  IconMenu,
  IconMore,
  IconOrders,
  IconPlusCircle,
  IconQr,
  IconTable,
} from './icons'
import HomeView from './views/HomeView'
import OrdersView from './views/OrdersView'
import CustomersView from './views/CustomersView'
import MenuView from './views/MenuView'
import { GiveRewardView, VisitView } from './views/VisitAndRewardViews'
import { QrPosterView, TableQrView } from './views/QrViews'
import OffersView from './views/OffersView'
import {
  LoyaltySettingsView,
  MoreView,
  ShopSettingsView,
  WebsiteEditorView,
} from './views/MoreViews'
import './webapp.css'

const PRIMARY_NAV = [
  { key: 'home', label: 'Home', path: '/app', icon: IconHome },
  { key: 'orders', label: 'Orders', path: '/app/orders', icon: IconOrders },
  { key: 'customers', label: 'Customers', path: '/app/customers', icon: IconCustomers },
  { key: 'menu', label: 'Menu', path: '/app/menu', icon: IconMenu },
  { key: 'more', label: 'More', path: '/app/more', icon: IconMore },
]

function activeNavKey(pathname) {
  if (pathname.startsWith('/app/orders')) return 'orders'
  if (pathname.startsWith('/app/customers')) return 'customers'
  if (pathname.startsWith('/app/menu')) return 'menu'
  if (
    pathname.startsWith('/app/more') ||
    pathname.startsWith('/app/website') ||
    pathname.startsWith('/app/loyalty') ||
    pathname.startsWith('/app/settings')
  ) {
    return 'more'
  }
  return 'home'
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
  } = useWebApp()

  const activeKey = activeNavKey(location.pathname)
  const handle = getShopHandle(shop)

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
            <img src="/images/lustre-logo.png" alt="Lustre" width={40} height={40} style={{ borderRadius: 10 }} />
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
        <a href="/app" className="wa-brand" onClick={(e) => { e.preventDefault(); navigate('/app') }}>
          <img src="/images/lustre-logo.png" alt="Lustre" width={30} height={30} />
          <div className="wa-brand-text">
            <div className="wa-brand-name">{shop.name}</div>
            <div className="wa-brand-sub">@{handle}</div>
          </div>
        </a>

        <nav className="wa-nav-list">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon
            const active = activeKey === item.key
            return (
              <button
                key={item.key}
                type="button"
                className={`wa-nav-item ${active ? 'is-active' : ''}`}
                onClick={() => navigate(item.path)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.key === 'orders' && newOrdersCount > 0 && (
                  <span className="wa-nav-badge">{newOrdersCount}</span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="wa-sidebar-divider" />
        <div className="wa-sidebar-label">Quick actions</div>
        <nav className="wa-nav-list" style={{ marginTop: 0 }}>
          <button type="button" className={`wa-nav-item ${location.pathname === '/app/visit' ? 'is-active' : ''}`} onClick={() => navigate('/app/visit')}>
            <IconPlusCircle size={17} />
            <span>Record visit</span>
          </button>
          <button type="button" className={`wa-nav-item ${location.pathname === '/app/give-reward' ? 'is-active' : ''}`} onClick={() => navigate('/app/give-reward')}>
            <IconGift size={17} />
            <span>Give reward</span>
          </button>
          <button type="button" className={`wa-nav-item ${location.pathname === '/app/qr' ? 'is-active' : ''}`} onClick={() => navigate('/app/qr')}>
            <IconQr size={17} />
            <span>Show QR</span>
          </button>
          <button type="button" className={`wa-nav-item ${location.pathname === '/app/tables' ? 'is-active' : ''}`} onClick={() => navigate('/app/tables')}>
            <IconTable size={17} />
            <span>Table QR codes</span>
          </button>
        </nav>

        <div className="wa-sidebar-footer">
          <a
            href={`${PUBLIC_BASE_URL}/${handle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="wa-site-link"
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Live shop website
            </span>
            <IconExternal size={13} />
          </a>
        </div>
      </aside>

      {/* Main area */}
      <div className="wa-main">
        {/* Mobile top header */}
        <header className="wa-topbar">
          <div className="wa-topbar-left">
            <img src="/images/lustre-logo.png" alt="Lustre" width={26} height={26} style={{ borderRadius: 7 }} />
            <span className="wa-topbar-title">{shop.name}</span>
          </div>
          <a
            href={`${PUBLIC_BASE_URL}/${handle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="wa-btn wa-btn-secondary wa-btn-sm"
            style={{ padding: '5px 10px', fontSize: 12 }}
          >
            Site <IconExternal size={12} />
          </a>
        </header>

        <main className="wa-content">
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
            <Route path="more" element={<MoreView />} />
            <Route path="website" element={<WebsiteEditorView />} />
            <Route path="loyalty" element={<LoyaltySettingsView />} />
            <Route path="settings" element={<ShopSettingsView />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile floating pill bottom navigation bar */}
      <nav className="wa-bottom-nav" aria-label="Mobile navigation">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon
          const active = activeKey === item.key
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
      </nav>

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

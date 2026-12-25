import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWebApp } from '../WebAppContext'
import {
  PUBLIC_BASE_URL,
  formatInr,
  formatTime,
  getShopHandle,
  isSameIstDay,
  isTrialExpired,
  trialDaysLeft,
} from '../helpers'
import {
  IconChevronRight,
  IconExternal,
  IconGift,
  IconGlobe,
  IconOffer,
  IconPlusCircle,
  IconQr,
  IconTable,
} from '../icons'
import { LUSTRE_CONTACT_WHATSAPP_URL } from '../../lib/downloadConfig'

export default function HomeView() {
  const navigate = useNavigate()
  const { shop, orders, customers, items, tables } = useWebApp()
  const expired = isTrialExpired(shop)
  const handle = getShopHandle(shop)

  const stats = useMemo(() => {
    const now = new Date()
    const todayOrders = orders.filter((o) => isSameIstDay(o.created_at, now))
    const salesToday = todayOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total_inr || 0), 0)
    return {
      ordersToday: todayOrders.length,
      salesToday,
      customers: customers.length,
      menuItems: items.length,
      activeTables: tables.filter((t) => t.enabled).length,
      recent: orders.slice(0, 5),
    }
  }, [orders, customers, items, tables])

  const quickActions = [
    { label: 'Visits', icon: IconPlusCircle, path: '/app/visit', gold: false },
    { label: 'Give reward', icon: IconGift, path: '/app/give-reward', gold: true },
    { label: 'Show QR', icon: IconQr, path: '/app/qr', gold: false },
    { label: 'Send offer', icon: IconOffer, path: '/app/offers', gold: false },
  ]

  return (
    <div>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">{shop?.name || 'Dashboard'}</h1>
          <div className="wa-page-subtitle">
            Overview for today ·{' '}
            <a
              href={`${PUBLIC_BASE_URL}/${handle}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--w-emerald)', textDecoration: 'none', fontWeight: 600 }}
            >
              connectlustre.pages.dev/{handle}
            </a>
          </div>
        </div>
        <a
          href={`${PUBLIC_BASE_URL}/${handle}`}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-btn wa-btn-secondary wa-btn-sm"
        >
          Open live site <IconExternal size={13} />
        </a>
      </div>

      {/* Trial status banner */}
      {expired ? (
        <div className="wa-card wa-card-danger" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 700, color: 'var(--w-danger)', fontSize: 15 }}>
            Free trial ended
          </div>
          <p style={{ margin: '6px 0 12px', fontSize: 13.5, color: 'var(--w-ink)' }}>
            Your 1-month free trial has ended. You can view your existing menu, customers, and
            orders. New orders, table QRs, points, and edits are paused until upgraded to Pro.
          </p>
          <a
            href={LUSTRE_CONTACT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="wa-btn wa-btn-primary wa-btn-sm"
          >
            Upgrade to Pro on WhatsApp
          </a>
        </div>
      ) : (
        String(shop?.plan || '').toLowerCase() !== 'pro' &&
        shop?.trial_ends_at && (
          <div
            className="wa-card wa-card-emerald"
            style={{
              padding: '11px 16px',
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--w-emerald-dark)' }}>
              Free trial · {trialDaysLeft(shop)} day{trialDaysLeft(shop) === 1 ? '' : 's'} left
            </span>
            <a
              href={LUSTRE_CONTACT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--w-emerald-dark)', textDecoration: 'none' }}
            >
              Upgrade to Pro →
            </a>
          </div>
        )
      )}

      {/* Desktop KPI summary strip */}
      <div className="wa-kpi-grid">
        <div className="wa-kpi">
          <div className="wa-kpi-label">Orders today</div>
          <div className="wa-kpi-val">{stats.ordersToday}</div>
        </div>
        <div className="wa-kpi">
          <div className="wa-kpi-label">Sales today</div>
          <div className="wa-kpi-val">{formatInr(stats.salesToday)}</div>
        </div>
        <div className="wa-kpi">
          <div className="wa-kpi-label">Customers</div>
          <div className="wa-kpi-val">{stats.customers}</div>
        </div>
        <div className="wa-kpi">
          <div className="wa-kpi-label">Menu items</div>
          <div className="wa-kpi-val">{stats.menuItems}</div>
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Quick actions</div>
      <div className="wa-actions-grid">
        {quickActions.map((a) => {
          const Icon = a.icon
          return (
            <button
              key={a.path}
              type="button"
              className="wa-action-card"
              onClick={() => navigate(a.path)}
              disabled={expired}
              style={expired ? { opacity: 0.55 } : undefined}
            >
              <span className={`wa-icon-badge ${a.gold ? 'is-gold' : ''}`}>
                <Icon size={18} />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>{a.label}</div>
                {expired && (
                  <div style={{ fontSize: 11.5, color: 'var(--w-ink-muted)' }}>Trial ended</div>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* My website & Table QR cards */}
      <div className="wa-grid-2" style={{ marginBottom: 20 }}>
        <button type="button" className="wa-row-card" onClick={() => navigate('/app/website')}>
          <span className="wa-icon-badge">
            <IconGlobe size={18} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>My website</div>
            <div
              style={{
                fontSize: 12.5,
                color: 'var(--w-emerald)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              connectlustre.pages.dev/{handle}
            </div>
          </div>
          <IconChevronRight />
        </button>

        <button type="button" className="wa-row-card" onClick={() => navigate('/app/tables')}>
          <span className="wa-icon-badge">
            <IconTable size={18} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>Table QR codes</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
              {stats.activeTables > 0
                ? `${stats.activeTables} active table${stats.activeTables === 1 ? '' : 's'} · Print A4 table tents`
                : 'Generate permanent table tent QRs'}
            </div>
          </div>
          <IconChevronRight />
        </button>
      </div>

      {/* Recent orders snapshot */}
      <div className="wa-card wa-card-flush">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--w-border)',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 14.5 }}>Recent orders</span>
          <button
            type="button"
            className="wa-btn wa-btn-secondary wa-btn-sm"
            onClick={() => navigate('/app/orders')}
          >
            View all
          </button>
        </div>
        {stats.recent.length === 0 ? (
          <div className="wa-empty" style={{ padding: '26px 16px' }}>
            <div className="wa-empty-sub">Website and table QR orders will appear live here.</div>
          </div>
        ) : (
          stats.recent.map((o) => (
            <button
              key={o.id}
              type="button"
              className="wa-list-row"
              onClick={() => navigate('/app/orders')}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 14 }}>{o.order_number}</strong>
                  {o.table_label && <span className="wa-badge wa-badge-emerald">{o.table_label}</span>}
                  <span
                    className={`wa-badge ${
                      o.status === 'new'
                        ? 'wa-badge-gold'
                        : o.status === 'paid' || o.status === 'accepted'
                          ? 'wa-badge-emerald'
                          : ''
                    }`}
                  >
                    {o.status}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)', marginTop: 2 }}>
                  {o.customer_name} · {formatTime(o.created_at)}
                </div>
              </div>
              <strong style={{ fontSize: 14.5 }}>{formatInr(o.total_inr)}</strong>
            </button>
          ))
        )}
      </div>
    </div>
  )
}

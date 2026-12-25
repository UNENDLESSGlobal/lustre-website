import { useMemo, useState } from 'react'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  formatDate,
  formatInr,
  formatTime,
  generateIdempotencyKey,
  isSameIstDay,
  isTrialExpired,
  normalizePhone,
} from '../helpers'
import { IconOrders, IconPlus, IconSearch } from '../icons'

export default function OrdersView() {
  const { shop, orders, customers, refreshOrders, refreshCustomers, showToast } = useWebApp()
  const [tab, setTab] = useState('active') // active | paid | cancelled | all | history
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [addOpen, setAddOpen] = useState(false)
  const [manualPhone, setManualPhone] = useState('')
  const [manualName, setManualName] = useState('')
  const [manualAmount, setManualAmount] = useState('')
  const [confirmPaidOrder, setConfirmPaidOrder] = useState(null)
  const [finalBill, setFinalBill] = useState('')
  const expired = isTrialExpired(shop)

  const filtered = useMemo(() => {
    const now = new Date()
    const base =
      tab === 'history'
        ? orders
        : orders.filter((o) => isSameIstDay(o.created_at, now))
    const byTab = base.filter((o) => {
      if (tab === 'active') return o.status === 'new' || o.status === 'accepted'
      if (tab === 'paid') return o.status === 'paid'
      if (tab === 'cancelled') return o.status === 'cancelled'
      return true
    })
    const q = search.trim().toLowerCase()
    if (!q) return byTab
    return byTab.filter(
      (o) =>
        String(o.order_number || '').toLowerCase().includes(q) ||
        String(o.customer_name || '').toLowerCase().includes(q) ||
        String(o.customer_phone_e164 || '').toLowerCase().includes(q) ||
        String(o.table_label || '').toLowerCase().includes(q),
    )
  }, [orders, tab, search])

  const newCount = useMemo(() => {
    const now = new Date()
    return orders.filter((o) => o.status === 'new' && isSameIstDay(o.created_at, now)).length
  }, [orders])

  async function acceptOrder(order) {
    setBusyId(order.id)
    try {
      const { error } = await ownerSupabase
        .from('orders')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .eq('status', 'new')
      if (error) throw error
      await refreshOrders()
      showToast(`Order ${order.order_number} accepted.`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not accept order.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function submitConfirmPaid(e) {
    e.preventDefault()
    if (!confirmPaidOrder) return
    const amt = Math.max(0, Math.trunc(Number(finalBill) || 0))
    setBusyId(confirmPaidOrder.id)
    try {
      const { error } = await ownerSupabase.rpc('confirm_order_paid', {
        p_order_id: confirmPaidOrder.id,
        p_final_total_inr: amt,
      })
      if (error) throw error
      setConfirmPaidOrder(null)
      await Promise.all([refreshOrders(), refreshCustomers()])
      showToast(`Paid ${formatInr(amt)} · points credited.`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not confirm payment.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function cancelOrder(order) {
    if (!window.confirm(`Cancel order ${order.order_number}? Cancelled orders earn no points.`)) {
      return
    }
    setBusyId(order.id)
    try {
      const { error } = await ownerSupabase.rpc('cancel_order', { p_order_id: order.id })
      if (error) throw error
      await refreshOrders()
      showToast(`Order ${order.order_number} cancelled.`)
    } catch (err) {
      showToast(err?.message || 'Could not cancel order.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function handleRedemption(item, approve) {
    setBusyId(item.id)
    try {
      const rpc = approve ? 'approve_order_redemption' : 'reject_order_redemption'
      const { error } = await ownerSupabase.rpc(rpc, { p_order_item_id: item.id })
      if (error) throw error
      await Promise.all([refreshOrders(), refreshCustomers()])
      showToast(approve ? `Redeemed ${item.points_cost} pts.` : 'Redemption rejected.', approve ? 'success' : 'info')
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  async function submitManualPurchase(e) {
    e.preventDefault()
    const phone = normalizePhone(manualPhone)
    const amt = Math.trunc(Number(manualAmount) || 0)
    if (!phone) {
      showToast('Enter a valid 10-digit mobile number.', 'error')
      return
    }
    if (amt <= 0) {
      showToast('Enter a valid bill amount.', 'error')
      return
    }
    setBusyId('manual')
    try {
      const { error } = await ownerSupabase.rpc('record_manual_purchase', {
        p_shop_id: shop.id,
        p_phone_e164: phone,
        p_name: manualName.trim(),
        p_amount_inr: amt,
        p_idempotency_key: generateIdempotencyKey('manual'),
      })
      if (error) throw error
      setAddOpen(false)
      setManualPhone('')
      setManualName('')
      setManualAmount('')
      await Promise.all([refreshOrders(), refreshCustomers()])
      showToast(`Saved ${formatInr(amt)} and credited points.`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not record purchase.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Orders</h1>
          <div className="wa-page-subtitle">Live website and table QR orders sync automatically</div>
        </div>
        {!expired && (
          <button type="button" className="wa-btn wa-btn-primary" onClick={() => setAddOpen(true)}>
            <IconPlus size={15} /> Add purchase
          </button>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div className="wa-tabs">
          <button type="button" className={`wa-tab ${tab === 'active' ? 'is-active' : ''}`} onClick={() => setTab('active')}>
            Active{newCount > 0 ? ` (${newCount})` : ''}
          </button>
          <button type="button" className={`wa-tab ${tab === 'paid' ? 'is-active' : ''}`} onClick={() => setTab('paid')}>
            Paid
          </button>
          <button type="button" className={`wa-tab ${tab === 'cancelled' ? 'is-active' : ''}`} onClick={() => setTab('cancelled')}>
            Cancelled
          </button>
          <button type="button" className={`wa-tab ${tab === 'all' ? 'is-active' : ''}`} onClick={() => setTab('all')}>
            Today
          </button>
          <button type="button" className={`wa-tab ${tab === 'history' ? 'is-active' : ''}`} onClick={() => setTab('history')}>
            All history
          </button>
        </div>

        <div style={{ position: 'relative', minWidth: 230 }}>
          <span
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--w-ink-muted)',
              display: 'flex',
            }}
          >
            <IconSearch size={15} />
          </span>
          <input
            className="wa-input"
            style={{ paddingLeft: 34 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, name, table..."
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="wa-card wa-empty">
          <IconOrders size={28} />
          <div className="wa-empty-title">No orders here</div>
          <div className="wa-empty-sub">
            {tab === 'history'
              ? 'No orders match your search.'
              : 'Website and table QR orders arrive live here.'}
          </div>
        </div>
      ) : (
        <div className="wa-grid-2">
          {filtered.map((o) => {
            const isActive = o.status === 'new' || o.status === 'accepted'
            const orderItems = Array.isArray(o.order_items) ? o.order_items : []
            return (
              <div
                key={o.id}
                className="wa-card"
                style={{
                  borderColor: o.status === 'new' ? 'var(--w-gold)' : 'var(--w-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 16 }}>{o.order_number}</strong>
                  {o.table_label && <span className="wa-badge wa-badge-emerald">{o.table_label}</span>}
                  <span style={{ marginLeft: 'auto' }} />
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

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, gap: 8 }}>
                  <span style={{ fontWeight: 500 }}>
                    {o.customer_name} · {o.customer_phone_e164}
                  </span>
                  <span style={{ color: 'var(--w-ink-muted)', whiteSpace: 'nowrap' }}>
                    {tab === 'history' ? `${formatDate(o.created_at)} ` : ''}
                    {formatTime(o.created_at)}
                  </span>
                </div>

                {orderItems.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--w-border)', paddingTop: 10, display: 'grid', gap: 6 }}>
                    {orderItems.map((it) => (
                      <div key={it.id} style={{ fontSize: 13.5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <span>
                            {it.qty} × {it.name}
                            {it.variant ? ` (${it.variant})` : ''}
                          </span>
                          <strong style={{ color: it.is_redemption ? 'var(--w-gold-dark)' : 'var(--w-ink)' }}>
                            {it.is_redemption
                              ? `${it.points_cost} pts (${it.redemption_status})`
                              : formatInr(it.line_total_inr)}
                          </strong>
                        </div>
                        {it.is_redemption && it.redemption_status === 'pending' && isActive && !expired && (
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
                            <button
                              type="button"
                              className="wa-btn wa-btn-secondary wa-btn-sm"
                              disabled={busyId === it.id}
                              onClick={() => handleRedemption(it, false)}
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              className="wa-btn wa-btn-tonal wa-btn-sm"
                              disabled={busyId === it.id}
                              onClick={() => handleRedemption(it, true)}
                            >
                              Approve points
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {o.note && (
                  <div style={{ fontSize: 12.5, fontStyle: 'italic', color: 'var(--w-ink-muted)' }}>
                    Note: {o.note}
                  </div>
                )}

                <div
                  style={{
                    borderTop: '1px solid var(--w-border)',
                    paddingTop: 10,
                    marginTop: 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 18 }}>{formatInr(o.total_inr)}</strong>
                    {o.status === 'paid' && (
                      <span className="wa-badge wa-badge-emerald">{o.credited_points || 0} pts credited</span>
                    )}
                  </div>

                  {isActive && !expired && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {o.status === 'new' && (
                        <button
                          type="button"
                          className="wa-btn wa-btn-tonal wa-btn-sm"
                          disabled={busyId === o.id}
                          onClick={() => acceptOrder(o)}
                        >
                          Accept
                        </button>
                      )}
                      <button
                        type="button"
                        className="wa-btn wa-btn-primary wa-btn-sm"
                        disabled={busyId === o.id}
                        onClick={() => {
                          setConfirmPaidOrder(o)
                          setFinalBill(String(o.total_inr || 0))
                        }}
                      >
                        Confirm paid
                      </button>
                      <button
                        type="button"
                        className="wa-btn wa-btn-danger-soft wa-btn-sm"
                        disabled={busyId === o.id}
                        onClick={() => cancelOrder(o)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Confirm Paid Modal */}
      {confirmPaidOrder && (
        <div className="wa-modal-backdrop" onClick={() => setConfirmPaidOrder(null)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>
              Confirm paid · {confirmPaidOrder.order_number}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--w-ink-muted)', marginTop: 0 }}>
              Points are calculated and credited once on the final bill amount.
            </p>
            <form onSubmit={submitConfirmPaid} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Final bill amount (₹)</span>
                <input
                  type="number"
                  className="wa-input"
                  value={finalBill}
                  onChange={(e) => setFinalBill(e.target.value)}
                  min={0}
                  required
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setConfirmPaidOrder(null)}>
                  Cancel
                </button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busyId === confirmPaidOrder.id}>
                  Confirm paid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Manual Purchase Modal */}
      {addOpen && (
        <div className="wa-modal-backdrop" onClick={() => setAddOpen(false)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 4 }}>Add purchase</h2>
            <p style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginTop: 0 }}>
              Record a verbal or counter bill and credit points right away.
            </p>
            {customers.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {customers.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="wa-btn wa-btn-secondary wa-btn-sm"
                    onClick={() => {
                      setManualPhone(String(c.phone_e164 || '').replace(/^\+91/, ''))
                      setManualName(c.name || '')
                    }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={submitManualPurchase} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">10-digit mobile number (+91)</span>
                <input
                  className="wa-input"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">Bill amount (₹)</span>
                <input
                  type="number"
                  className="wa-input"
                  value={manualAmount}
                  onChange={(e) => setManualAmount(e.target.value)}
                  placeholder="450"
                  min={1}
                  required
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">Customer name (optional)</span>
                <input
                  className="wa-input"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Name for new customer"
                />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setAddOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busyId === 'manual'}>
                  Save &amp; credit points
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

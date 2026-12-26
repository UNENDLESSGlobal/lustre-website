import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  calcSimplePoints,
  formatInr,
  formatPhone,
  generateIdempotencyKey,
  initials,
  isBirthdayTodayIst,
  isTrialExpired,
} from '../helpers'
import { IconArrowLeft, IconSearch } from '../icons'

export function VisitView() {
  const navigate = useNavigate()
  const { shop, customers, refreshCustomers, showToast } = useWebApp()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [bill, setBill] = useState('')
  const [discount, setDiscount] = useState('')
  const [busy, setBusy] = useState(false)
  const [lastVisit, setLastVisit] = useState(null)
  const expired = isTrialExpired(shop)

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = q
      ? customers.filter(
          (c) =>
            String(c.name || '').toLowerCase().includes(q) ||
            String(c.phone_e164 || '').toLowerCase().includes(q),
        )
      : customers
    return list.slice(0, 20)
  }, [customers, search])

  const netBill = Math.max(0, (Number(bill) || 0) - (Number(discount) || 0))
  const estPts = calcSimplePoints(shop?.loyalty_config, netBill)

  async function submitVisit(e) {
    e.preventDefault()
    if (!selected || netBill <= 0) return
    setBusy(true)
    try {
      const { data, error } = await ownerSupabase.rpc('record_visit', {
        p_shop_id: shop.id,
        p_customer_id: selected.id,
        p_amount_inr: Math.trunc(netBill),
        p_idempotency_key: generateIdempotencyKey('visit'),
      })
      if (error) throw error
      await refreshCustomers()
      setLastVisit({
        ledgerId: data?.id,
        customerName: selected.name,
        amount: Math.trunc(netBill),
        points: Number(data?.points ?? data?.points_delta ?? estPts),
        at: Date.now(),
      })
      setBill('')
      setDiscount('')
      showToast(`Visit saved · +${data?.points ?? data?.points_delta ?? estPts} pts`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not save visit.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function applyBirthdayOffer() {
    if (!selected) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('redeem_birthday_offer', {
        p_shop_id: shop.id,
        p_customer_id: selected.id,
        p_offer_text: discount ? `Birthday offer (₹${discount} off)` : 'Birthday offer discount',
      })
      if (error) throw error
      showToast(`Birthday offer verified for ${selected.name}!`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not apply birthday offer.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function undoLast() {
    if (!lastVisit?.ledgerId) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('reverse_entry', { p_ledger_id: lastVisit.ledgerId })
      if (error) throw error
      await refreshCustomers()
      setLastVisit(null)
      showToast('Visit undone.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not undo visit.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
        <IconArrowLeft size={15} /> Back to Home
      </button>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Record visit</h1>
          <div className="wa-page-subtitle">Add a customer bill and credit loyalty points</div>
        </div>
      </div>

      {lastVisit && (
        <div className="wa-card wa-card-emerald" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 700, color: 'var(--w-emerald-dark)' }}>
            Recorded {formatInr(lastVisit.amount)} for {lastVisit.customerName} (+{lastVisit.points} pts)
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" disabled={busy} onClick={undoLast}>
              Undo
            </button>
            <button type="button" className="wa-btn wa-btn-primary wa-btn-sm" onClick={() => setLastVisit(null)}>
              Done
            </button>
          </div>
        </div>
      )}

      {!selected ? (
        <div className="wa-card">
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--w-ink-muted)', display: 'flex' }}>
              <IconSearch size={15} />
            </span>
            <input
              className="wa-input"
              style={{ paddingLeft: 34 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name or phone..."
            />
          </div>
          {matches.length === 0 ? (
            <div className="wa-empty" style={{ padding: 20 }}>No matching customers.</div>
          ) : (
            <div style={{ display: 'grid', gap: 6 }}>
              {matches.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="wa-list-row"
                  style={{ borderRadius: 12, border: '1px solid var(--w-border)' }}
                  onClick={() => setSelected(c)}
                >
                  <span className="wa-avatar" style={{ width: 34, height: 34, fontSize: 12 }}>
                    {initials(c.name)}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>
                      {c.name}{' '}
                      {isBirthdayTodayIst(c.birthday_day, c.birthday_month) && (
                        <span className="wa-badge wa-badge-gold" style={{ marginLeft: 4 }}>Birthday today</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--w-ink-muted)' }}>{formatPhone(c.phone_e164)}</div>
                  </div>
                  <span className="wa-badge wa-badge-emerald">{c.points_balance || 0} pts</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="wa-card" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="wa-avatar" style={{ width: 42, height: 42 }}>{initials(selected.name)}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{selected.name}</div>
              <div style={{ fontSize: 13, color: 'var(--w-emerald)', fontWeight: 600 }}>
                Balance: {selected.points_balance || 0} pts
              </div>
            </div>
            <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={() => setSelected(null)}>
              Change
            </button>
          </div>

          {isBirthdayTodayIst(selected.birthday_day, selected.birthday_month) && !expired && (
            <div className="wa-card wa-card-gold" style={{ padding: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5 }}>Eligible for birthday offer discount today</div>
              <div style={{ fontSize: 12.5, marginTop: 2, marginBottom: 8 }}>
                Verified against customer&apos;s saved birthday in IST.
              </div>
              <button type="button" className="wa-btn wa-btn-primary wa-btn-sm" disabled={busy} onClick={applyBirthdayOffer}>
                Mark birthday offer used
              </button>
            </div>
          )}

          <form onSubmit={submitVisit} style={{ display: 'grid', gap: 12 }}>
            <label className="wa-field">
              <span className="wa-label">Bill amount (₹)</span>
              <input
                type="number"
                className="wa-input"
                value={bill}
                onChange={(e) => setBill(e.target.value)}
                placeholder="e.g. 500"
                min={1}
                required
                disabled={expired}
              />
            </label>
            <label className="wa-field">
              <span className="wa-label">Manual discount (₹, optional)</span>
              <input
                type="number"
                className="wa-input"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="0"
                min={0}
                disabled={expired}
              />
            </label>
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--w-emerald-soft)',
                color: 'var(--w-emerald-dark)',
                fontWeight: 600,
                fontSize: 13.5,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>Net bill: {formatInr(netBill)}</span>
              <span>+{estPts} pts earned</span>
            </div>
            <button type="submit" className="wa-btn wa-btn-primary wa-btn-full" disabled={busy || expired || netBill <= 0}>
              {busy ? 'Saving...' : 'Save visit & credit points'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

export function GiveRewardView() {
  const navigate = useNavigate()
  const { shop, customers, items, refreshCustomers, showToast } = useWebApp()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [pendingItem, setPendingItem] = useState(null)
  const [lastGiven, setLastGiven] = useState(null)
  const [busy, setBusy] = useState(false)
  const expired = isTrialExpired(shop)

  const rewardItems = useMemo(
    () =>
      items
        .filter((it) => it.is_available && Number(it.points_cost ?? it.attrs?.points_cost ?? 0) > 0)
        .map((it) => ({ ...it, cost: Number(it.points_cost ?? it.attrs?.points_cost ?? 0) }))
        .sort((a, b) => a.cost - b.cost),
    [items],
  )

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = q
      ? customers.filter(
          (c) =>
            String(c.name || '').toLowerCase().includes(q) ||
            String(c.phone_e164 || '').toLowerCase().includes(q),
        )
      : customers
    return list.slice(0, 20)
  }, [customers, search])

  async function confirmGive() {
    if (!selected || !pendingItem) return
    setBusy(true)
    try {
      const { data, error } = await ownerSupabase.rpc('redeem_menu_item_reward', {
        p_shop_id: shop.id,
        p_customer_id: selected.id,
        p_menu_item_id: pendingItem.id,
        p_idempotency_key: generateIdempotencyKey('item_reward'),
      })
      if (error) throw error
      await refreshCustomers()
      setLastGiven({
        ledgerId: data?.id,
        itemName: pendingItem.name,
        customerName: selected.name,
      })
      setSelected({
        ...selected,
        points_balance: Math.max(0, (selected.points_balance || 0) - pendingItem.cost),
      })
      setPendingItem(null)
      showToast(`Gave ${pendingItem.name}!`, 'success')
    } catch (err) {
      showToast(err?.message || 'Could not redeem reward.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function undoLast() {
    if (!lastGiven?.ledgerId) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('reverse_entry', { p_ledger_id: lastGiven.ledgerId })
      if (error) throw error
      await refreshCustomers()
      setLastGiven(null)
      setSelected(null)
      showToast('Reward undone. Points restored.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not undo reward.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 680 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
        <IconArrowLeft size={15} /> Back to Home
      </button>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Give reward</h1>
          <div className="wa-page-subtitle">Redeem eligible free menu items using customer points</div>
        </div>
      </div>

      {lastGiven && (
        <div className="wa-card wa-card-emerald" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 700, color: 'var(--w-emerald-dark)' }}>
            Gave {lastGiven.itemName} to {lastGiven.customerName}
          </div>
          <div style={{ fontSize: 12.5, marginTop: 4 }}>Points deducted. Undo available within 10 minutes.</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" disabled={busy} onClick={undoLast}>Undo</button>
            <button type="button" className="wa-btn wa-btn-primary wa-btn-sm" onClick={() => setLastGiven(null)}>Done</button>
          </div>
        </div>
      )}

      {!selected ? (
        <div className="wa-card">
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--w-ink-muted)', display: 'flex' }}>
              <IconSearch size={15} />
            </span>
            <input
              className="wa-input"
              style={{ paddingLeft: 34 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name or phone..."
            />
          </div>
          <div style={{ display: 'grid', gap: 6 }}>
            {matches.map((c) => (
              <button
                key={c.id}
                type="button"
                className="wa-list-row"
                style={{ borderRadius: 12, border: '1px solid var(--w-border)' }}
                onClick={() => {
                  setSelected(c)
                  setPendingItem(null)
                }}
              >
                <span className="wa-avatar" style={{ width: 34, height: 34, fontSize: 12 }}>{initials(c.name)}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--w-ink-muted)' }}>{formatPhone(c.phone_e164)}</div>
                </div>
                <span className="wa-badge wa-badge-emerald">{c.points_balance || 0} pts</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="wa-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="wa-avatar" style={{ width: 42, height: 42 }}>{initials(selected.name)}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{selected.name}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--w-emerald)' }}>
                Balance: {selected.points_balance || 0} pts
              </div>
            </div>
            <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={() => { setSelected(null); setPendingItem(null) }}>
              Change
            </button>
          </div>

          {rewardItems.length === 0 ? (
            <div className="wa-card">
              No menu items have a points cost yet. Edit an item in Menu to set &ldquo;Points for free item&rdquo;.
            </div>
          ) : (() => {
            const bal = selected.points_balance || 0
            const affordable = rewardItems.filter((it) => it.cost <= bal)
            if (affordable.length === 0) {
              const nearest = rewardItems[0]
              return (
                <div className="wa-card wa-card-gold" style={{ fontWeight: 600 }}>
                  Needs {nearest.cost - bal} more points for {nearest.name} ({nearest.cost} pts).
                </div>
              )
            }
            return (
              <>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Eligible free items (cheapest first)</div>
                {affordable.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="wa-row-card"
                    style={{ borderColor: pendingItem?.id === it.id ? 'var(--w-emerald)' : undefined }}
                    onClick={() => setPendingItem(it)}
                  >
                    <span style={{ flex: 1, fontWeight: 600 }}>{it.name}</span>
                    <span className="wa-badge wa-badge-gold">{it.cost} pts</span>
                  </button>
                ))}
                {pendingItem && !expired && (
                  <button type="button" className="wa-btn wa-btn-primary wa-btn-full" disabled={busy} onClick={confirmGive}>
                    {busy ? 'Redeeming...' : `Confirm: give ${pendingItem.name} (-${pendingItem.cost} pts)`}
                  </button>
                )}
              </>
            )
          })()}
        </div>
      )}
    </div>
  )
}

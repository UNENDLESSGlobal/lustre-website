import { useEffect, useMemo, useState } from 'react'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  buildWaUri,
  formatDate,
  formatInr,
  formatPhone,
  initials,
  isBirthdayTodayIst,
  isTrialExpired,
  normalizePhone,
} from '../helpers'
import { IconArrowLeft, IconCustomers, IconPlus, IconSearch, IconWhatsApp } from '../icons'
import { FlyingTabs, PortalModal } from '../components/Motion'

export default function CustomersView() {
  const { shop, customers, refreshCustomers, showToast } = useWebApp()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all') // all | new | regulars | quiet | birthdays
  const [sort, setSort] = useState('recent') // recent | points | spend | name
  const [addOpen, setAddOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [ledger, setLedger] = useState([])
  const [bdayUsed, setBdayUsed] = useState(false)
  const [busy, setBusy] = useState(false)
  const expired = isTrialExpired(shop)

  // Add customer form
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newBdayDay, setNewBdayDay] = useState('')
  const [newBdayMonth, setNewBdayMonth] = useState('')
  const [newOptIn, setNewOptIn] = useState(false)

  // Adjust points form
  const [adjValue, setAdjValue] = useState('')
  const [adjReason, setAdjReason] = useState('')

  useEffect(() => {
    setLedger([])
    setBdayUsed(false)
    if (!selected || !shop?.id || !ownerSupabase) return
    let active = true
    const istYear = new Date().getFullYear()
    Promise.all([
      ownerSupabase
        .from('ledger')
        .select('*')
        .eq('shop_id', shop.id)
        .eq('customer_id', selected.id)
        .order('created_at', { ascending: false })
        .limit(40),
      ownerSupabase
        .from('birthday_offers_used')
        .select('id')
        .eq('shop_id', shop.id)
        .eq('customer_id', selected.id)
        .eq('offer_year', istYear)
        .limit(1),
    ]).then(([ledRes, bRes]) => {
      if (!active) return
      setLedger(ledRes.data || [])
      setBdayUsed((bRes.data || []).length > 0)
    })
    return () => {
      active = false
    }
  }, [selected, shop?.id])

  const filtered = useMemo(() => {
    const now = Date.now()
    const d30 = 30 * 86400000
    const d14 = 14 * 86400000
    let list = customers.filter((c) => {
      if (filter === 'new') return now - new Date(c.created_at).getTime() <= d14
      if (filter === 'regulars') return (c.visit_count || 0) >= 3
      if (filter === 'quiet') return now - new Date(c.last_visit_at || c.created_at).getTime() >= d30
      if (filter === 'birthdays') return Boolean(c.birthday_day && c.birthday_month)
      return true
    })
    const q = search.trim().toLowerCase()
    if (q) {
      list = list.filter(
        (c) =>
          String(c.name || '').toLowerCase().includes(q) ||
          String(c.phone_e164 || '').toLowerCase().includes(q),
      )
    }
    return [...list].sort((a, b) => {
      if (sort === 'points') return (b.points_balance || 0) - (a.points_balance || 0)
      if (sort === 'spend') return (b.total_spend || 0) - (a.total_spend || 0)
      if (sort === 'name') return String(a.name || '').localeCompare(String(b.name || ''))
      return new Date(b.last_visit_at || b.created_at) - new Date(a.last_visit_at || a.created_at)
    })
  }, [customers, filter, search, sort])

  async function handleAddCustomer(e) {
    e.preventDefault()
    const phone = normalizePhone(newPhone)
    if (!newName.trim()) {
      showToast('Enter customer name.', 'error')
      return
    }
    if (!phone) {
      showToast('Enter a valid 10-digit Indian mobile number.', 'error')
      return
    }
    const day = Number(newBdayDay)
    const month = Number(newBdayMonth)
    const hasBday = day >= 1 && day <= 31 && month >= 1 && month <= 12
    setBusy(true)
    try {
      const { error } = await ownerSupabase.from('customers').insert({
        shop_id: shop.id,
        name: newName.trim(),
        phone_e164: phone,
        birthday_day: hasBday ? day : null,
        birthday_month: hasBday ? month : null,
        birthday_consent: hasBday,
        marketing_opt_in: newOptIn,
      })
      if (error) throw error
      setAddOpen(false)
      setNewName('')
      setNewPhone('')
      setNewBdayDay('')
      setNewBdayMonth('')
      setNewOptIn(false)
      await refreshCustomers()
      showToast('Customer added.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not add customer.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleAdjustPoints(mode) {
    const val = Math.trunc(Number(adjValue) || 0)
    if (val < 0) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('set_customer_points', {
        p_shop_id: shop.id,
        p_customer_id: selected.id,
        p_mode: mode,
        p_value: val,
        p_reason: adjReason.trim() || 'Web adjustment',
      })
      if (error) throw error
      await refreshCustomers()
      const fresh = await ownerSupabase
        .from('customers')
        .select('*')
        .eq('id', selected.id)
        .single()
      if (fresh.data) setSelected({ ...selected, ...fresh.data })
      setAdjValue('')
      setAdjReason('')
      showToast('Points updated.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not adjust points.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleRedeemBirthday() {
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('redeem_birthday_offer', {
        p_shop_id: shop.id,
        p_customer_id: selected.id,
        p_offer_text: 'Birthday offer discount',
      })
      if (error) throw error
      setBdayUsed(true)
      showToast('Birthday offer applied & verified!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not apply birthday offer.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function handleReverse(entryId) {
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('reverse_entry', { p_ledger_id: entryId })
      if (error) throw error
      await refreshCustomers()
      const { data } = await ownerSupabase
        .from('ledger')
        .select('*')
        .eq('shop_id', shop.id)
        .eq('customer_id', selected.id)
        .order('created_at', { ascending: false })
        .limit(40)
      setLedger(data || [])
      showToast('Entry undone.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not undo entry.', 'error')
    } finally {
      setBusy(false)
    }
  }

  if (selected) {
    const bdayToday = isBirthdayTodayIst(selected.birthday_day, selected.birthday_month)
    return (
      <div>
        <button
          type="button"
          className="wa-back-btn"
          style={{ marginBottom: 14 }}
          onClick={() => setSelected(null)}
        >
          <IconArrowLeft size={15} /> Back to customers
        </button>

        <div className="wa-grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="wa-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="wa-avatar" style={{ width: 48, height: 48, fontSize: 17 }}>
                  {initials(selected.name)}
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 20 }}>{selected.name}</h2>
                  <div style={{ fontSize: 13.5, color: 'var(--w-ink-muted)' }}>
                    {formatPhone(selected.phone_e164)}
                  </div>
                </div>
                <span className="wa-badge wa-badge-emerald" style={{ fontSize: 13, padding: '6px 12px' }}>
                  {selected.points_balance || 0} pts
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 8,
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid var(--w-border)',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--w-ink-muted)' }}>Visits</div>
                  <strong style={{ fontSize: 17 }}>{selected.visit_count || 0}</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--w-ink-muted)' }}>Total spend</div>
                  <strong style={{ fontSize: 17 }}>{formatInr(selected.total_spend || 0)}</strong>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: 'var(--w-ink-muted)' }}>Birthday</div>
                  <strong style={{ fontSize: 15 }}>
                    {selected.birthday_day && selected.birthday_month
                      ? `${selected.birthday_day}/${selected.birthday_month}`
                      : '—'}
                  </strong>
                </div>
              </div>

              <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <a
                  href={buildWaUri(selected.phone_e164, `Hi ${selected.name}! Greetings from ${shop?.name || 'us'}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wa-btn wa-btn-primary wa-btn-sm"
                >
                  <IconWhatsApp size={15} /> Send message on WhatsApp
                </a>
              </div>
            </div>

            {bdayToday && !expired && (
              <div className="wa-card wa-card-gold">
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>Birthday verified today</div>
                <p style={{ fontSize: 13, margin: '4px 0 10px' }}>
                  This customer&apos;s birthday is today — eligible for the birthday offer discount.
                </p>
                <button
                  type="button"
                  className="wa-btn wa-btn-primary wa-btn-sm"
                  disabled={busy || bdayUsed}
                  onClick={handleRedeemBirthday}
                >
                  {bdayUsed ? 'Already redeemed this year' : 'Apply birthday offer discount'}
                </button>
              </div>
            )}

            {!expired && (
              <div className="wa-card">
                <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 10 }}>
                  Adjust points
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  <input
                    type="number"
                    className="wa-input"
                    value={adjValue}
                    onChange={(e) => setAdjValue(e.target.value)}
                    placeholder="Points amount (e.g. 50)"
                    min={0}
                  />
                  <input
                    className="wa-input"
                    value={adjReason}
                    onChange={(e) => setAdjReason(e.target.value)}
                    placeholder="Reason (optional)"
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="wa-btn wa-btn-tonal wa-btn-sm"
                      disabled={busy}
                      onClick={() => handleAdjustPoints('add')}
                    >
                      + Add points
                    </button>
                    <button
                      type="button"
                      className="wa-btn wa-btn-secondary wa-btn-sm"
                      disabled={busy}
                      onClick={() => handleAdjustPoints('subtract')}
                    >
                      − Subtract
                    </button>
                    <button
                      type="button"
                      className="wa-btn wa-btn-secondary wa-btn-sm"
                      disabled={busy}
                      onClick={() => handleAdjustPoints('set')}
                    >
                      Set exact
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="wa-card wa-card-flush">
            <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--w-border)', fontWeight: 700 }}>
              Activity ledger
            </div>
            {ledger.length === 0 ? (
              <div className="wa-empty" style={{ padding: 26 }}>No transactions yet.</div>
            ) : (() => {
              const reversedIds = new Set(ledger.map((r) => r.reverses_id).filter(Boolean))
              return ledger.map((l) => {
                const isReversed = Boolean(l.reverses_id) || reversedIds.has(l.id)
                const pts = Number(l.points ?? 0)
                const canUndo =
                  !isReversed &&
                  !expired &&
                  Date.now() - new Date(l.created_at).getTime() < 10 * 60000
                return (
                  <div key={l.id} className="wa-list-row wa-list-row-static">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, textTransform: 'capitalize' }}>
                        {l.note || l.type || 'Transaction'}
                        {isReversed && (
                          <span className="wa-badge" style={{ marginLeft: 6 }}>undone</span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--w-ink-muted)' }}>
                        {formatDate(l.created_at)}
                        {l.amount_inr ? ` · Bill ${formatInr(l.amount_inr)}` : ''}
                      </div>
                    </div>
                    <strong
                      style={{
                        color: pts >= 0 ? 'var(--w-emerald)' : 'var(--w-danger)',
                      }}
                    >
                      {pts >= 0 ? `+${pts}` : pts} pts
                    </strong>
                    {canUndo && (
                      <button
                        type="button"
                        className="wa-btn wa-btn-secondary wa-btn-sm"
                        disabled={busy}
                        onClick={() => handleReverse(l.id)}
                      >
                        Undo
                      </button>
                    )}
                  </div>
                )
              })
            })()}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Customers</h1>
          <div className="wa-page-subtitle">{customers.length} total loyalty members</div>
        </div>
        {!expired && (
          <button type="button" className="wa-btn wa-btn-primary" onClick={() => setAddOpen(true)}>
            <IconPlus size={15} /> Add customer
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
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
            placeholder="Search name or phone..."
          />
        </div>

        <FlyingTabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'All' },
            { value: 'new', label: 'New' },
            { value: 'regulars', label: 'Regulars' },
            { value: 'quiet', label: 'Quiet 30+' },
            { value: 'birthdays', label: 'Birthdays' },
          ]}
        />

        <select className="wa-select" style={{ width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">Sort: Recent</option>
          <option value="points">Sort: Most points</option>
          <option value="spend">Sort: Highest spend</option>
          <option value="name">Sort: Name</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="wa-card wa-empty">
          <IconCustomers size={28} />
          <div className="wa-empty-title">No customers found</div>
          <div className="wa-empty-sub">Add a customer or share your Rewards QR code to grow your list.</div>
        </div>
      ) : (
        <div className="wa-card wa-card-flush">
          <div className="wa-table-wrap">
            <table className="wa-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Visits</th>
                  <th>Spend</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="is-clickable" onClick={() => setSelected(c)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="wa-avatar" style={{ width: 32, height: 32, fontSize: 12 }}>
                          {initials(c.name)}
                        </span>
                        <span style={{ fontWeight: 600 }}>{c.name}</span>
                        {isBirthdayTodayIst(c.birthday_day, c.birthday_month) && (
                          <span className="wa-badge wa-badge-gold">Birthday today</span>
                        )}
                      </div>
                    </td>
                    <td style={{ color: 'var(--w-ink-muted)' }}>{formatPhone(c.phone_e164)}</td>
                    <td>{c.visit_count || 0}</td>
                    <td>{formatInr(c.total_spend || 0)}</td>
                    <td>
                      <span className="wa-badge wa-badge-emerald">{c.points_balance || 0} pts</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PortalModal open={addOpen} onClose={() => setAddOpen(false)}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Add customer</h2>
            <form onSubmit={handleAddCustomer} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Full name</span>
                <input className="wa-input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </label>
              <label className="wa-field">
                <span className="wa-label">10-digit mobile number (+91)</span>
                <input className="wa-input" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="9876543210" required />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label className="wa-field">
                  <span className="wa-label">Birthday day (1–31)</span>
                  <input type="number" className="wa-input" value={newBdayDay} onChange={(e) => setNewBdayDay(e.target.value)} min={1} max={31} />
                </label>
                <label className="wa-field">
                  <span className="wa-label">Month (1–12)</span>
                  <input type="number" className="wa-input" value={newBdayMonth} onChange={(e) => setNewBdayMonth(e.target.value)} min={1} max={12} />
                </label>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                <input type="checkbox" checked={newOptIn} onChange={(e) => setNewOptIn(e.target.checked)} />
                Opted in for WhatsApp offers &amp; reminders
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Save customer</button>
              </div>
            </form>
      </PortalModal>
    </div>
  )
}

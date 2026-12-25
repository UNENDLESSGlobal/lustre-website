import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import { buildWaUri, isBirthdayTodayIst, isTrialExpired } from '../helpers'
import { IconArrowLeft, IconPlus, IconTrash, IconWhatsApp } from '../icons'

export default function OffersView() {
  const navigate = useNavigate()
  const { shop, customers, reminders, blocklist, refreshOffers, showToast } = useWebApp()
  const [tab, setTab] = useState('birthday') // birthday | custom
  const [discountText, setDiscountText] = useState('20% off')
  const [bdayTemplate, setBdayTemplate] = useState(
    'Happy Birthday {name}! Enjoy {discount} at {shop} today. Show this message when you visit! Reply STOP to opt out.',
  )
  const [sentIds, setSentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('lustre_web_sent_offers') || '{}')
    } catch {
      return {}
    }
  })
  const [newTitle, setNewTitle] = useState('')
  const [newMsg, setNewMsg] = useState('Hi {name}! Special offer at {shop}: {discount}. Reply STOP to opt out.')
  const [newDiscount, setNewDiscount] = useState('15% off')
  const [addOpen, setAddOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const expired = isTrialExpired(shop)

  const blockedSet = useMemo(() => {
    const s = new Set()
    for (const b of blocklist) {
      if (b.customer_id) s.add(b.customer_id)
      if (b.phone_e164) s.add(b.phone_e164)
    }
    return s
  }, [blocklist])

  const birthdayRecipients = useMemo(
    () =>
      customers.filter((c) => {
        if (c.opted_out_at || blockedSet.has(c.id) || blockedSet.has(c.phone_e164)) return false
        if (!c.birthday_consent && !c.marketing_opt_in) return false
        return isBirthdayTodayIst(c.birthday_day, c.birthday_month)
      }),
    [customers, blockedSet],
  )

  const customReminders = useMemo(
    () => reminders.filter((r) => r.reminder_key !== 'birthday' && !['festival', 'new_year', 'miss_you'].includes(r.reminder_key)),
    [reminders],
  )

  const optedInCustomers = useMemo(
    () =>
      customers.filter(
        (c) =>
          !c.opted_out_at &&
          !blockedSet.has(c.id) &&
          !blockedSet.has(c.phone_e164) &&
          c.marketing_opt_in,
      ),
    [customers, blockedSet],
  )

  function fillMsg(template, cust, disc) {
    return String(template || '')
      .replaceAll('{name}', cust.name || 'Friend')
      .replaceAll('{shop}', shop?.name || 'our shop')
      .replaceAll('{discount}', disc || '')
  }

  function markSent(key) {
    const next = { ...sentIds, [key]: true }
    setSentIds(next)
    try {
      localStorage.setItem('lustre_web_sent_offers', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  function undoSent(key) {
    const next = { ...sentIds }
    delete next[key]
    setSentIds(next)
    try {
      localStorage.setItem('lustre_web_sent_offers', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  async function createCustomReminder(e) {
    e.preventDefault()
    if (!newTitle.trim()) return
    setBusy(true)
    try {
      const slug = `custom_${Date.now()}`
      const { error } = await ownerSupabase.from('shop_reminders').insert({
        shop_id: shop.id,
        reminder_key: slug,
        title: newTitle.trim(),
        template_text: newMsg.trim(),
        offer_text: newDiscount.trim(),
        enabled: true,
        is_custom: true,
      })
      if (error) throw error
      setNewTitle('')
      setAddOpen(false)
      await refreshOffers()
      showToast('Custom reminder created.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not create reminder.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function deleteReminder(id) {
    const { error } = await ownerSupabase.from('shop_reminders').delete().eq('id', id)
    if (error) showToast(error.message, 'error')
    else {
      await refreshOffers()
      showToast('Reminder deleted.')
    }
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
        <IconArrowLeft size={15} /> Back to Home
      </button>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Send offers</h1>
          <div className="wa-page-subtitle">Opens WhatsApp with your message pre-filled for each customer</div>
        </div>
        {tab === 'custom' && !expired && (
          <button type="button" className="wa-btn wa-btn-primary" onClick={() => setAddOpen(true)}>
            <IconPlus size={15} /> New custom reminder
          </button>
        )}
      </div>

      <div className="wa-tabs" style={{ marginBottom: 16 }}>
        <button type="button" className={`wa-tab ${tab === 'birthday' ? 'is-active' : ''}`} onClick={() => setTab('birthday')}>
          Birthdays ({birthdayRecipients.length})
        </button>
        <button type="button" className={`wa-tab ${tab === 'custom' ? 'is-active' : ''}`} onClick={() => setTab('custom')}>
          Custom reminders ({customReminders.length})
        </button>
      </div>

      {tab === 'birthday' ? (
        <div style={{ display: 'grid', gap: 14 }}>
          <div className="wa-card" style={{ display: 'grid', gap: 10 }}>
            <label className="wa-field">
              <span className="wa-label">Discount text</span>
              <input className="wa-input" value={discountText} onChange={(e) => setDiscountText(e.target.value)} />
            </label>
            <label className="wa-field">
              <span className="wa-label">Message template</span>
              <textarea className="wa-textarea" rows={3} value={bdayTemplate} onChange={(e) => setBdayTemplate(e.target.value)} />
            </label>
          </div>

          <div className="wa-card wa-card-flush">
            <div style={{ padding: '13px 16px', borderBottom: '1px solid var(--w-border)', fontWeight: 700 }}>
              Birthdays today
            </div>
            {birthdayRecipients.length === 0 ? (
              <div className="wa-empty" style={{ padding: 28 }}>
                No opted-in customers have a birthday today.
              </div>
            ) : (
              birthdayRecipients.map((c) => {
                const key = `bday:${c.id}:${new Date().toISOString().slice(0, 10)}`
                const sent = Boolean(sentIds[key])
                const msg = fillMsg(bdayTemplate, c, discountText)
                return (
                  <div key={c.id} className="wa-list-row wa-list-row-static">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Birthday · {discountText}</div>
                    </div>
                    {sent ? (
                      <>
                        <span className="wa-badge wa-badge-emerald">Sent</span>
                        <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={() => undoSent(key)}>
                          Undo
                        </button>
                      </>
                    ) : (
                      <a
                        href={buildWaUri(c.phone_e164, msg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="wa-btn wa-btn-primary wa-btn-sm"
                        onClick={() => markSent(key)}
                      >
                        <IconWhatsApp size={14} /> Send
                      </a>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {customReminders.length === 0 ? (
            <div className="wa-card wa-empty">
              <div className="wa-empty-title">No custom reminders yet</div>
              <div className="wa-empty-sub">Create a custom reminder to send offers to opted-in customers on WhatsApp.</div>
            </div>
          ) : (
            customReminders.map((r) => (
              <div key={r.id} className="wa-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15.5 }}>{r.title || r.reminder_key}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>{r.offer_text}</div>
                  </div>
                  {!expired && (
                    <button type="button" className="wa-btn wa-btn-danger-soft wa-btn-sm" onClick={() => deleteReminder(r.id)}>
                      <IconTrash size={14} />
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginBottom: 10 }}>
                  {r.template_text}
                </div>
                {optedInCustomers.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>No opted-in customers yet.</div>
                ) : (
                  <div style={{ display: 'grid', gap: 6 }}>
                    {optedInCustomers.slice(0, 12).map((c) => {
                      const key = `rem:${r.id}:${c.id}`
                      const sent = Boolean(sentIds[key])
                      const msg = fillMsg(r.template_text, c, r.offer_text)
                      return (
                        <div key={c.id} className="wa-list-row wa-list-row-static" style={{ border: '1px solid var(--w-border)', borderRadius: 10 }}>
                          <span style={{ flex: 1, fontWeight: 600, fontSize: 13.5 }}>{c.name}</span>
                          {sent ? (
                            <>
                              <span className="wa-badge wa-badge-emerald">Sent</span>
                              <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={() => undoSent(key)}>Undo</button>
                            </>
                          ) : (
                            <a
                              href={buildWaUri(c.phone_e164, msg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="wa-btn wa-btn-primary wa-btn-sm"
                              onClick={() => markSent(key)}
                            >
                              <IconWhatsApp size={14} /> Send
                            </a>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {addOpen && (
        <div className="wa-modal-backdrop" onClick={() => setAddOpen(false)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>New custom reminder</h2>
            <form onSubmit={createCustomReminder} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Event / reminder title</span>
                <input className="wa-input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="e.g. Weekend Brunch" required />
              </label>
              <label className="wa-field">
                <span className="wa-label">Discount text</span>
                <input className="wa-input" value={newDiscount} onChange={(e) => setNewDiscount(e.target.value)} />
              </label>
              <label className="wa-field">
                <span className="wa-label">Message template</span>
                <textarea className="wa-textarea" rows={3} value={newMsg} onChange={(e) => setNewMsg(e.target.value)} required />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

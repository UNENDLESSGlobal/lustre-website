import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  PUBLIC_BASE_URL,
  calcSimplePoints,
  getPlanLabel,
  getShopHandle,
  initials,
  isTrialExpired,
  trialDaysLeft,
} from '../helpers'
import { FlyingTabs, PortalModal } from '../components/Motion'
import {
  IconArrowLeft,
  IconChevronRight,
  IconDownload,
  IconExternal,
  IconGlobe,
  IconHelp,
  IconKey,
  IconLogout,
  IconShield,
  IconStar,
  IconStore,
  IconTrash,
} from '../icons'
import {
  APK_DOWNLOAD_URL,
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_INSTAGRAM,
  LUSTRE_CONTACT_INSTAGRAM_URL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
} from '../../lib/downloadConfig'

export function MoreView() {
  const navigate = useNavigate()
  const { shop, setShop, user, themePref, updateTheme, animationsOn, updateAnimations, signOut, showToast } = useWebApp()
  const handle = getShopHandle(shop)
  const expired = isTrialExpired(shop)
  const [exporting, setExporting] = useState(false)
  const [reqDelBusy, setReqDelBusy] = useState(false)
  const [reqDelOpen, setReqDelOpen] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [delConfirm, setDelConfirm] = useState('')
  const [delBusy, setDelBusy] = useState(false)

  async function handleExportAllData() {
    if (!ownerSupabase || !shop?.id || exporting) return
    setExporting(true)
    try {
      const sid = shop.id
      const uid = user?.id
      const [
        profileRes,
        websiteRes,
        catsRes,
        itemsRes,
        tablesRes,
        custRes,
        ledgerRes,
        ordersRes,
        orderItemsRes,
        remindersRes,
        campaignsRes,
        blocklistRes,
        consentsRes,
        reviewsRes,
        enquiriesRes,
      ] = await Promise.all([
        uid ? ownerSupabase.from('profiles').select('*').eq('id', uid).maybeSingle() : Promise.resolve({ data: null }),
        ownerSupabase.from('websites').select('*').eq('shop_id', sid).maybeSingle(),
        ownerSupabase.from('menu_categories').select('*').eq('shop_id', sid).limit(500),
        ownerSupabase.from('menu_items').select('*').eq('shop_id', sid).limit(2000),
        ownerSupabase.from('shop_tables').select('*').eq('shop_id', sid).limit(200),
        ownerSupabase.from('customers').select('*').eq('shop_id', sid).limit(5000),
        ownerSupabase.from('ledger').select('*').eq('shop_id', sid).limit(10000),
        ownerSupabase.from('orders').select('*').eq('shop_id', sid).limit(5000),
        ownerSupabase.from('order_items').select('*').eq('shop_id', sid).limit(15000),
        ownerSupabase.from('shop_reminders').select('*').eq('shop_id', sid).limit(200),
        ownerSupabase.from('message_campaigns').select('*').eq('shop_id', sid).limit(500),
        ownerSupabase.from('offer_blocklist').select('*').eq('shop_id', sid).limit(1000),
        ownerSupabase.from('consents').select('*').eq('shop_id', sid).limit(5000),
        ownerSupabase.from('shop_reviews').select('*').eq('shop_id', sid).limit(1000),
        ownerSupabase.from('enquiries').select('*').eq('shop_id', sid).limit(1000),
      ])

      const bundle = {
        exported_at: new Date().toISOString(),
        app: 'Lustre',
        account: { id: uid || null, email: user?.email || null, profile: profileRes.data || null },
        shop,
        website: websiteRes.data || null,
        menu_categories: catsRes.data || [],
        menu_items: itemsRes.data || [],
        shop_tables: tablesRes.data || [],
        customers: custRes.data || [],
        ledger: ledgerRes.data || [],
        orders: ordersRes.data || [],
        order_items: orderItemsRes.data || [],
        shop_reminders: remindersRes.data || [],
        message_campaigns: campaignsRes.data || [],
        offer_blocklist: blocklistRes.data || [],
        consents: consentsRes.data || [],
        shop_reviews: reviewsRes.data || [],
        enquiries: enquiriesRes.data || [],
      }

      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const dateStr = new Date().toISOString().slice(0, 10)
      const a = document.createElement('a')
      a.href = url
      a.download = `lustre-data-${handle}-${dateStr}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast('All your data has been exported!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not export data right now.', 'error')
    } finally {
      setExporting(false)
    }
  }

  async function handleRequestDataDeletion() {
    if (!ownerSupabase || !shop?.id || reqDelBusy) return
    setReqDelBusy(true)
    try {
      const sinceIso = new Date(Date.now() - 86400000).toISOString()
      const { data: existing } = await ownerSupabase
        .from('audit_log')
        .select('id')
        .eq('shop_id', shop.id)
        .eq('action', 'data_deletion_requested')
        .gte('created_at', sinceIso)
        .limit(1)
      if (!existing || existing.length === 0) {
        const { error } = await ownerSupabase.from('audit_log').insert({
          shop_id: shop.id,
          actor: 'owner',
          action: 'data_deletion_requested',
          detail: {
            email: user?.email || '',
            shop_name: shop.name || '',
            requested_at: new Date().toISOString(),
          },
        })
        if (error) throw error
      }
      setReqDelOpen(false)
      showToast('Data deletion request submitted. We will process it within 7 days.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not submit deletion request.', 'error')
    } finally {
      setReqDelBusy(false)
    }
  }

  async function handleDeleteAccount() {
    if (!ownerSupabase || delConfirm.trim().toUpperCase() !== 'DELETE' || delBusy) return
    setDelBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('delete_my_account')
      if (error) throw error
      setDelOpen(false)
      setShop(null)
      await signOut()
      navigate('/app', { replace: true })
    } catch (err) {
      showToast(err?.message || 'Could not delete account right now.', 'error')
    } finally {
      setDelBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 740 }}>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">More</h1>
          <div className="wa-page-subtitle">Settings, appearance, and account</div>
        </div>
      </div>

      {shop && (
        <div className="wa-card" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 8 }}>
          <div className="wa-avatar" style={{ width: 46, height: 46, fontSize: 16 }}>
            {initials(shop.name)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{shop.name}</div>
            <div style={{ fontSize: 13, color: 'var(--w-emerald)' }}>
              connectlustre.pages.dev/{handle}
            </div>
            <div style={{ fontSize: 12, fontWeight: 600, color: expired ? 'var(--w-danger)' : 'var(--w-ink-muted)', marginTop: 2 }}>
              {expired
                ? `${getPlanLabel(shop)} expired — Website & QR paused`
                : `${getPlanLabel(shop)} · ${trialDaysLeft(shop)} day${trialDaysLeft(shop) === 1 ? '' : 's'} left`}
            </div>
          </div>
          <button
            type="button"
            className="wa-btn wa-btn-primary wa-btn-sm"
            onClick={() => navigate('/app/plans')}
          >
            {expired ? 'Renew' : 'Plans'}
          </button>
        </div>
      )}

      <div className="wa-section-label">Shop &amp; website</div>
      <div className="wa-card wa-card-flush">
        <button type="button" className="wa-list-row" onClick={() => navigate('/app/website')}>
          <span className="wa-icon-badge"><IconGlobe size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>My website</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Social handles, link, theme &amp; sections</div>
          </div>
          <IconChevronRight />
        </button>
        <button type="button" className="wa-list-row" onClick={() => navigate('/app/loyalty')}>
          <span className="wa-icon-badge"><IconStar size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Loyalty points</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Rules &amp; birthday offer</div>
          </div>
          <IconChevronRight />
        </button>
        <button type="button" className="wa-list-row" onClick={() => navigate('/app/settings')}>
          <span className="wa-icon-badge"><IconStore size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Shop details</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Name, phone, WhatsApp &amp; address</div>
          </div>
          <IconChevronRight />
        </button>
      </div>

      <div className="wa-section-label">Appearance &amp; experience</div>
      <div className="wa-card wa-card-flush">
        <div className="wa-list-row wa-list-row-static" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div style={{ flex: '1 1 160px' }}>
            <div style={{ fontWeight: 600 }}>Theme</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Switch light, dark, or system default</div>
          </div>
          <FlyingTabs
            value={themePref}
            onChange={updateTheme}
            items={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </div>
        <div className="wa-list-row wa-list-row-static">
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Animations</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Smooth transitions and hover motion</div>
          </div>
          <label className="wa-switch">
            <input type="checkbox" checked={animationsOn} onChange={(e) => updateAnimations(e.target.checked)} />
            <span className="wa-switch-track" />
          </label>
        </div>
      </div>

      <div className="wa-section-label">App &amp; tools</div>
      <div className="wa-card wa-card-flush">
        <button type="button" className="wa-list-row" onClick={() => navigate('/app/plans')}>
          <span className="wa-icon-badge"><IconStar size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Plans &amp; renewal</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
              {getPlanLabel(shop)} · {expired ? 'Expired' : `${trialDaysLeft(shop)} day${trialDaysLeft(shop) === 1 ? '' : 's'} left`}
            </div>
          </div>
          <IconChevronRight />
        </button>
        <a
          href={APK_DOWNLOAD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-list-row"
          style={{ textDecoration: 'none' }}
        >
          <span className="wa-icon-badge"><IconDownload size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Download Android app</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Get Google Drive backup &amp; offline mode on mobile</div>
          </div>
          <IconExternal size={15} />
        </a>
        <div className="wa-list-row wa-list-row-static">
          <span className="wa-icon-badge"><IconStore size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Account email</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>{user?.email || '—'}</div>
          </div>
        </div>
      </div>

      <div className="wa-section-label">Privacy &amp; data</div>
      <div className="wa-card wa-card-flush">
        <button
          type="button"
          className="wa-list-row"
          disabled={exporting || !shop}
          onClick={handleExportAllData}
        >
          <span className="wa-icon-badge"><IconDownload size={18} /></span>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 600 }}>{exporting ? 'Preparing export…' : 'Export all my data'}</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Download shop, menu, customers, orders &amp; ledger as JSON</div>
          </div>
          <IconChevronRight />
        </button>
        <button
          type="button"
          className="wa-list-row"
          disabled={reqDelBusy || !shop}
          onClick={() => setReqDelOpen(true)}
        >
          <span className="wa-icon-badge"><IconShield size={18} /></span>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 600 }}>Request deletion of all data</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Submit a request to erase all stored shop &amp; backup data</div>
          </div>
          <IconChevronRight />
        </button>
        <button
          type="button"
          className="wa-list-row"
          onClick={() => { setDelConfirm(''); setDelOpen(true) }}
          style={{ color: 'var(--w-danger)' }}
        >
          <span className="wa-icon-badge" style={{ background: 'rgba(180,35,24,0.1)', color: 'var(--w-danger)' }}>
            <IconTrash size={17} />
          </span>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <div style={{ fontWeight: 700 }}>Delete account</div>
            <div style={{ fontSize: 12.5, opacity: 0.8 }}>Permanently delete your account and shop data</div>
          </div>
          <IconChevronRight />
        </button>
      </div>

      <div className="wa-section-label">Help &amp; account</div>
      <div className="wa-card wa-card-flush">
        <a
          href={LUSTRE_CONTACT_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-list-row"
          style={{ textDecoration: 'none' }}
        >
          <span className="wa-icon-badge"><IconHelp size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Contact Lustre</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
              {LUSTRE_CONTACT_WHATSAPP} · {LUSTRE_CONTACT_EMAIL} · {LUSTRE_CONTACT_INSTAGRAM}
            </div>
          </div>
          <IconExternal size={15} />
        </a>
        <a href="/privacy" className="wa-list-row" style={{ textDecoration: 'none' }}>
          <div style={{ flex: 1, fontWeight: 600 }}>Privacy notice</div>
          <IconExternal size={15} />
        </a>
        <a href="/terms" className="wa-list-row" style={{ textDecoration: 'none' }}>
          <div style={{ flex: 1, fontWeight: 600 }}>Terms of use</div>
          <IconExternal size={15} />
        </a>
        <a href={LUSTRE_CONTACT_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="wa-list-row" style={{ textDecoration: 'none' }}>
          <div style={{ flex: 1, fontWeight: 600 }}>Instagram ({LUSTRE_CONTACT_INSTAGRAM})</div>
          <IconExternal size={15} />
        </a>
        <button type="button" className="wa-list-row" onClick={signOut} style={{ color: 'var(--w-danger)' }}>
          <IconLogout size={17} />
          <span style={{ fontWeight: 700 }}>Sign out</span>
        </button>
      </div>

      {reqDelOpen && (
        <PortalModal open onClose={() => setReqDelOpen(false)} maxWidth={460}>
          <h2 className="wa-page-title" style={{ fontSize: 19, marginBottom: 10 }}>Request deletion of all data</h2>
          <p style={{ fontSize: 14, color: 'var(--w-ink-muted)', lineHeight: 1.5, marginTop: 0 }}>
            We will log a formal deletion request for <strong>{shop?.name}</strong> to remove all stored shop records, logs, and backups. This is usually processed within 7 days.
          </p>
          <p style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginTop: 6 }}>
            Tip: export your data first if you want a copy.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
            <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setReqDelOpen(false)}>
              Cancel
            </button>
            <button type="button" className="wa-btn wa-btn-primary" disabled={reqDelBusy} onClick={handleRequestDataDeletion}>
              {reqDelBusy ? 'Submitting…' : 'Submit request'}
            </button>
          </div>
        </PortalModal>
      )}

      {delOpen && (
        <PortalModal open onClose={() => setDelOpen(false)} maxWidth={460}>
          <h2 className="wa-page-title" style={{ fontSize: 19, marginBottom: 10, color: 'var(--w-danger)' }}>Delete account permanently</h2>
          <p style={{ fontSize: 14, color: 'var(--w-ink-muted)', lineHeight: 1.5, marginTop: 0 }}>
            This will permanently delete your account (<strong>{user?.email}</strong>), your shop, website, QR tables, customers, orders, and loyalty ledger. <strong>This cannot be undone.</strong>
          </p>
          <label className="wa-field" style={{ marginTop: 12 }}>
            <span className="wa-label">Type DELETE to confirm</span>
            <input
              className="wa-input"
              value={delConfirm}
              onChange={(e) => setDelConfirm(e.target.value)}
              placeholder="DELETE"
              autoFocus
            />
          </label>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 18 }}>
            <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setDelOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="wa-btn"
              style={{ background: 'var(--w-danger)', color: '#fff', border: 'none' }}
              disabled={delConfirm.trim().toUpperCase() !== 'DELETE' || delBusy}
              onClick={handleDeleteAccount}
            >
              {delBusy ? 'Deleting…' : 'Delete permanently'}
            </button>
          </div>
        </PortalModal>
      )}
    </div>
  )
}

export function WebsiteEditorView() {
  const navigate = useNavigate()
  const { shop, setShop, showToast } = useWebApp()
  const existing = shop?.loyalty_config?.websiteSimple || {}
  const toggles = existing.simpleToggles || {}
  const [username, setUsername] = useState(shop?.username || '')
  const [about, setAbout] = useState(existing.simpleAbout || shop?.description || '')
  const [hours, setHours] = useState(existing.simpleHours || '')
  const [address, setAddress] = useState(existing.simpleAddress || shop?.address || '')
  const [mapsUrl, setMapsUrl] = useState(existing.mapsUrl || '')
  const [instagram, setInstagram] = useState(existing.instagramUrl || '')
  const [facebook, setFacebook] = useState(existing.facebookUrl || '')
  const [otherSocial, setOtherSocial] = useState(existing.otherSocialUrl || '')
  const [showIg, setShowIg] = useState(toggles.instagram !== false)
  const [showFb, setShowFb] = useState(toggles.facebook !== false)
  const [showOther, setShowOther] = useState(toggles.otherSocial !== false)
  const [busy, setBusy] = useState(false)
  const handle = getShopHandle(shop)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const nextCfg = {
        ...(shop?.loyalty_config || {}),
        websiteSimple: {
          ...existing,
          simpleMode: true,
          simpleAbout: about.trim(),
          simpleHours: hours.trim(),
          simpleAddress: address.trim(),
          mapsUrl: mapsUrl.trim(),
          instagramUrl: instagram.trim(),
          facebookUrl: facebook.trim(),
          otherSocialUrl: otherSocial.trim(),
          simpleToggles: {
            ...toggles,
            instagram: showIg,
            facebook: showFb,
            otherSocial: showOther,
          },
        },
      }
      const { data, error } = await ownerSupabase
        .from('shops')
        .update({
          description: about.trim(),
          address: address.trim(),
          loyalty_config: nextCfg,
        })
        .eq('id', shop.id)
        .select()
        .single()
      if (error) throw error
      let finalShop = data
      const cleanUser = username.trim().toLowerCase()
      if (cleanUser && cleanUser !== (shop?.username || '')) {
        const { data: uRes, error: uErr } = await ownerSupabase.rpc('update_shop_username', {
          p_shop_id: shop.id,
          p_username: cleanUser,
        })
        if (uErr) throw uErr
        if (uRes) finalShop = uRes
      }
      setShop(finalShop)
      showToast('Website saved!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not save website.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app/more')}>
        <IconArrowLeft size={15} /> Back
      </button>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">My website</h1>
          <div className="wa-page-subtitle">connectlustre.pages.dev/{handle}</div>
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

      <form onSubmit={save} className="wa-card" style={{ display: 'grid', gap: 14 }}>
        <label className="wa-field">
          <span className="wa-label">Shop link username (connectlustre.pages.dev/@username)</span>
          <input className="wa-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="my-cafe" />
        </label>
        <label className="wa-field">
          <span className="wa-label">About your shop</span>
          <textarea className="wa-textarea" rows={3} value={about} onChange={(e) => setAbout(e.target.value)} />
        </label>
        <div className="wa-grid-2">
          <label className="wa-field">
            <span className="wa-label">Opening hours</span>
            <input className="wa-input" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="10 AM – 10 PM daily" />
          </label>
          <label className="wa-field">
            <span className="wa-label">Google Maps link</span>
            <input className="wa-input" value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} placeholder="https://maps.google.com/..." />
          </label>
        </div>
        <label className="wa-field">
          <span className="wa-label">Address</span>
          <input className="wa-input" value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>

        <div style={{ borderTop: '1px solid var(--w-border)', paddingTop: 12, display: 'grid', gap: 10 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>Social handles (also shown on all QR codes)</div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input className="wa-input" value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="Instagram link or @handle" />
            <label className="wa-switch"><input type="checkbox" checked={showIg} onChange={(e) => setShowIg(e.target.checked)} /><span className="wa-switch-track" /></label>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input className="wa-input" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="Facebook link or handle" />
            <label className="wa-switch"><input type="checkbox" checked={showFb} onChange={(e) => setShowFb(e.target.checked)} /><span className="wa-switch-track" /></label>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input className="wa-input" value={otherSocial} onChange={(e) => setOtherSocial(e.target.value)} placeholder="Other social link" />
            <label className="wa-switch"><input type="checkbox" checked={showOther} onChange={(e) => setShowOther(e.target.checked)} /><span className="wa-switch-track" /></label>
          </div>
        </div>

        <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save website settings'}
        </button>
      </form>
    </div>
  )
}

export function LoyaltySettingsView() {
  const navigate = useNavigate()
  const { shop, setShop, showToast } = useWebApp()
  const pts = shop?.loyalty_config?.points || {}
  const [method, setMethod] = useState(pts.simpleMethod || 'percentage')
  const [percent, setPercent] = useState(String(pts.percentSlabs?.[0]?.percent ?? 5))
  const [testBill, setTestBill] = useState('500')
  const [busy, setBusy] = useState(false)

  const previewCfg = {
    ...(shop?.loyalty_config || {}),
    points: {
      ...pts,
      simpleMethod: method,
      percentSlabs: [{ min: 0, percent: Number(percent) || 0 }],
    },
  }
  const testEarned = calcSimplePoints(previewCfg, Number(testBill) || 0)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const { data, error } = await ownerSupabase
        .from('shops')
        .update({ loyalty_config: previewCfg })
        .eq('id', shop.id)
        .select()
        .single()
      if (error) throw error
      setShop(data)
      showToast('Loyalty points saved!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not save rules.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app/more')}>
        <IconArrowLeft size={15} /> Back
      </button>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Loyalty points</h1>
          <div className="wa-page-subtitle">Applies to future bills; existing balances stay the same</div>
        </div>
      </div>

      <form onSubmit={save} className="wa-card" style={{ display: 'grid', gap: 14 }}>
        <FlyingTabs
          value={method}
          onChange={setMethod}
          items={[
            { value: 'percentage', label: 'Percentage' },
            { value: 'slabs', label: 'Slabs' },
          ]}
        />

        {method === 'percentage' ? (
          <label className="wa-field">
            <span className="wa-label">Points as % of bill amount</span>
            <input type="number" className="wa-input" value={percent} onChange={(e) => setPercent(e.target.value)} min={0} max={100} step="0.5" />
          </label>
        ) : (
          <div style={{ fontSize: 13.5, color: 'var(--w-ink-muted)' }}>
            Using saved slab rules from the mobile app ({(pts.slabs || []).length} slabs). Edit detailed slabs anytime in the mobile app.
          </div>
        )}

        <div className="wa-card wa-card-emerald" style={{ padding: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--w-emerald-dark)', marginBottom: 6 }}>
            Test calculator
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="number" className="wa-input" style={{ maxWidth: 140 }} value={testBill} onChange={(e) => setTestBill(e.target.value)} />
            <span style={{ fontWeight: 700, color: 'var(--w-emerald-dark)' }}>
              ₹{testBill || 0} bill → {testEarned} pts
            </span>
          </div>
        </div>

        <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save loyalty rules'}
        </button>
      </form>
    </div>
  )
}

export function ShopSettingsView() {
  const navigate = useNavigate()
  const { shop, setShop, showToast } = useWebApp()
  const [name, setName] = useState(shop?.name || '')
  const [phone, setPhone] = useState(shop?.phone || '')
  const [whatsapp, setWhatsapp] = useState(shop?.whatsapp_number || '')
  const [address, setAddress] = useState(shop?.address || '')
  const [busy, setBusy] = useState(false)

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const { data, error } = await ownerSupabase
        .from('shops')
        .update({
          name: name.trim(),
          phone: phone.trim(),
          whatsapp_number: whatsapp.trim(),
          address: address.trim(),
        })
        .eq('id', shop.id)
        .select()
        .single()
      if (error) throw error
      setShop(data)
      showToast('Shop details saved!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not save shop details.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app/more')}>
        <IconArrowLeft size={15} /> Back
      </button>
      <div className="wa-page-header">
        <h1 className="wa-page-title">Shop details</h1>
      </div>
      <form onSubmit={save} className="wa-card" style={{ display: 'grid', gap: 12 }}>
        <label className="wa-field">
          <span className="wa-label">Shop name</span>
          <input className="wa-input" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <div className="wa-grid-2">
          <label className="wa-field">
            <span className="wa-label">Phone</span>
            <input className="wa-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label className="wa-field">
            <span className="wa-label">WhatsApp number</span>
            <input className="wa-input" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </label>
        </div>
        <label className="wa-field">
          <span className="wa-label">Address</span>
          <textarea className="wa-textarea" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} />
        </label>
        <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save details'}
        </button>
      </form>
    </div>
  )
}

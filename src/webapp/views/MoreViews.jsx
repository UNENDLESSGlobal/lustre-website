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
import { FlyingTabs } from '../components/Motion'
import {
  IconArrowLeft,
  IconChevronRight,
  IconDownload,
  IconExternal,
  IconGlobe,
  IconHelp,
  IconKey,
  IconLogout,
  IconStar,
  IconStore,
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
  const { shop, user, themePref, updateTheme, animationsOn, updateAnimations, signOut } = useWebApp()
  const handle = getShopHandle(shop)
  const expired = isTrialExpired(shop)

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
        <button type="button" className="wa-list-row" onClick={() => navigate('/app/gemini-key')}>
          <span className="wa-icon-badge is-gold"><IconKey size={18} /></span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>Gemini API key</div>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>Add menu items by clicking or uploading a photo</div>
          </div>
          <IconChevronRight />
        </button>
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

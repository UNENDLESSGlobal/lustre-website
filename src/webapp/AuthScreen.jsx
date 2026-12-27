import { useRef, useState } from 'react'
import { ownerSupabase } from '../lib/ownerSupabase'
import { scanMenuPhotosBackend } from './aiClient'
import { calcSimplePoints, normalizePhone } from './helpers'

export default function AuthScreen({ onCreatedShop, userNeedsShop }) {
  const [mode, setMode] = useState('login') // login | signup | reset
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // 3-step onboarding state when user is signed in without a shop
  const [onboardStep, setOnboardStep] = useState(1) // 1=shop, 2=menu, 3=loyalty
  const [createdShop, setCreatedShop] = useState(null)
  const [shopName, setShopName] = useState('')
  const [businessType, setBusinessType] = useState('restaurant')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')

  // Step 2: Menu (camera AI scan + custom item)
  const cameraRef = useRef(null)
  const uploadRef = useRef(null)
  const [scanning, setScanning] = useState(false)
  const [scanned, setScanned] = useState([])
  const [importingMenu, setImportingMenu] = useState(false)
  const [menuAddedCount, setMenuAddedCount] = useState(0)
  const [customCat, setCustomCat] = useState('')
  const [customItemName, setCustomItemName] = useState('')
  const [customItemPrice, setCustomItemPrice] = useState('')

  // Step 3: Loyalty (custom + Do it later)
  const [loyaltyMode, setLoyaltyMode] = useState('spend') // spend | visit
  const [loyaltyPoints, setLoyaltyPoints] = useState('5')
  const [rewardTitle, setRewardTitle] = useState('')
  const [rewardPoints, setRewardPoints] = useState('50')
  const [testBill, setTestBill] = useState('500')

  async function handleAuth(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error: err } = await ownerSupabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (err) throw err
      } else if (mode === 'signup') {
        const { error: err } = await ownerSupabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/app` },
        })
        if (err) throw err
        setInfo('Check your email to confirm your account, then sign in.')
      } else {
        const { error: err } = await ownerSupabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: `${window.location.origin}/app` },
        )
        if (err) throw err
        setInfo('Password reset link sent to your email.')
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function handleGoogle() {
    setError('')
    setBusy(true)
    try {
      const { error: err } = await ownerSupabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/app` },
      })
      if (err) throw err
    } catch (err) {
      setError(err?.message || 'Could not start Google sign-in.')
      setBusy(false)
    }
  }

  async function handleCreateShop(e) {
    e.preventDefault()
    setError('')
    const cleanPhone = normalizePhone(phone)
    if (!shopName.trim()) {
      setError('Enter your shop name.')
      return
    }
    if (!cleanPhone) {
      setError('Enter a valid 10-digit Indian mobile number.')
      return
    }
    setBusy(true)
    try {
      const { data, error: err } = await ownerSupabase.rpc('create_shop_from_draft', {
        p_draft: {
          name: shopName.trim(),
          business_type: businessType,
          phone: cleanPhone,
          whatsapp_number: cleanPhone,
          address: city.trim(),
        },
      })
      if (err) throw err
      // Resolve the newly created shop record so Steps 2 & 3 can use shop.id immediately
      let resolved = data && data.id ? data : null
      if (!resolved) {
        const { data: rows } = await ownerSupabase
          .from('shops')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
        resolved = rows?.[0] || null
      }
      if (!resolved?.id) {
        onCreatedShop?.()
        return
      }
      setCreatedShop(resolved)
      setOnboardStep(2)
    } catch (err) {
      setError(err?.message || 'Could not create your shop. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function runOnboardingScan(fileList) {
    const files = Array.from(fileList || [])
    if (!createdShop?.id || files.length === 0) return
    setError('')
    setInfo('')
    setScanning(true)
    try {
      const res = await scanMenuPhotosBackend(createdShop.id, files)
      setScanned(res.items)
      if (res.items.length === 0) {
        setError('No menu items detected. Try a clearer, well-lit photo.')
      }
    } catch (err) {
      setError(err?.message || 'Could not scan menu photo. Please try again.')
    } finally {
      setScanning(false)
    }
  }

  async function saveScannedItems() {
    if (!createdShop?.id) return
    const chosen = scanned.filter((r) => r.selected && r.name.trim())
    if (chosen.length === 0) return
    setImportingMenu(true)
    setError('')
    try {
      const catByName = new Map()
      for (const row of chosen) {
        const catName = (row.category || 'Menu').trim()
        const key = catName.toLowerCase()
        if (!catByName.has(key)) {
          const { data: existing } = await ownerSupabase
            .from('menu_categories')
            .select('id')
            .eq('shop_id', createdShop.id)
            .ilike('name', catName)
            .limit(1)
          if (existing?.[0]?.id) {
            catByName.set(key, existing[0].id)
          } else {
            const { data: created } = await ownerSupabase
              .from('menu_categories')
              .insert({
                shop_id: createdShop.id,
                name: catName,
                sort_order: catByName.size,
              })
              .select('id')
              .single()
            if (created?.id) catByName.set(key, created.id)
          }
        }
      }
      const inserts = chosen.map((row, idx) => ({
        shop_id: createdShop.id,
        category_id: catByName.get((row.category || 'Menu').trim().toLowerCase()) || null,
        name: row.name.trim(),
        description: (row.description || '').trim(),
        price: Math.max(0, Number(row.price) || 0),
        is_available: true,
        sort_order: menuAddedCount + idx,
        attrs: { veg: row.veg_mark || 'veg' },
      }))
      const { error: insErr } = await ownerSupabase.from('menu_items').insert(inserts)
      if (insErr) throw insErr
      setMenuAddedCount((c) => c + chosen.length)
      setScanned([])
      setInfo(`Added ${chosen.length} menu item${chosen.length === 1 ? '' : 's'}!`)
    } catch (err) {
      setError(err?.message || 'Could not save scanned menu items.')
    } finally {
      setImportingMenu(false)
    }
  }

  async function addCustomMenuItem(e) {
    e.preventDefault()
    if (!createdShop?.id) return
    const name = customItemName.trim()
    const price = Number(customItemPrice)
    const catName = customCat.trim() || 'Menu'
    if (!name || !Number.isFinite(price) || price < 0) {
      setError('Enter an item name and valid price.')
      return
    }
    setBusy(true)
    setError('')
    try {
      let categoryId = null
      const { data: existing } = await ownerSupabase
        .from('menu_categories')
        .select('id')
        .eq('shop_id', createdShop.id)
        .ilike('name', catName)
        .limit(1)
      if (existing?.[0]?.id) {
        categoryId = existing[0].id
      } else {
        const { data: created } = await ownerSupabase
          .from('menu_categories')
          .insert({ shop_id: createdShop.id, name: catName, sort_order: menuAddedCount })
          .select('id')
          .single()
        categoryId = created?.id || null
      }
      const { error: insErr } = await ownerSupabase.from('menu_items').insert({
        shop_id: createdShop.id,
        category_id: categoryId,
        name,
        price,
        is_available: true,
        sort_order: menuAddedCount,
      })
      if (insErr) throw insErr
      setMenuAddedCount((c) => c + 1)
      setCustomItemName('')
      setCustomItemPrice('')
      setInfo(`Added "${name}" (₹${price}) to ${catName}.`)
    } catch (err) {
      setError(err?.message || 'Could not add menu item.')
    } finally {
      setBusy(false)
    }
  }

  async function saveLoyaltyAndFinish(e) {
    e.preventDefault()
    if (!createdShop?.id) {
      onCreatedShop?.()
      return
    }
    setBusy(true)
    setError('')
    try {
      const ptsVal = Math.max(1, Number(loyaltyPoints) || 5)
      const nextCfg = {
        ...(createdShop.loyalty_config || {}),
        mode: loyaltyMode,
        points_per_visit: loyaltyMode === 'visit' ? ptsVal : 1,
        points_per_100_inr: loyaltyMode === 'spend' ? ptsVal : 5,
        points: {
          ...((createdShop.loyalty_config || {}).points || {}),
          simpleMethod: loyaltyMode === 'spend' ? 'percentage' : 'visit',
          percentSlabs: [{ min: 0, percent: loyaltyMode === 'spend' ? ptsVal : 0 }],
          pointsPerVisit: loyaltyMode === 'visit' ? ptsVal : 1,
        },
      }
      const { error: upErr } = await ownerSupabase
        .from('shops')
        .update({ loyalty_config: nextCfg })
        .eq('id', createdShop.id)
      if (upErr) throw upErr

      if (rewardTitle.trim()) {
        await ownerSupabase.from('rewards').insert({
          shop_id: createdShop.id,
          title: rewardTitle.trim(),
          points_cost: Math.max(1, Number(rewardPoints) || 50),
          active: true,
        })
      }
      onCreatedShop?.()
    } catch (err) {
      setError(err?.message || 'Could not save loyalty rules.')
    } finally {
      setBusy(false)
    }
  }

  if (userNeedsShop || createdShop) {
    const previewCfg = {
      points: {
        simpleMethod: loyaltyMode === 'spend' ? 'percentage' : 'visit',
        percentSlabs: [{ min: 0, percent: Number(loyaltyPoints) || 0 }],
      },
    }
    const previewEarned =
      loyaltyMode === 'spend'
        ? calcSimplePoints(previewCfg, Number(testBill) || 0)
        : Math.max(1, Number(loyaltyPoints) || 1)

    return (
      <div className="wa-auth-shell">
        <div className="wa-auth-card" style={{ maxWidth: onboardStep === 2 ? 560 : 460 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <img
              src="/images/lustre-logo.png"
              alt="Lustre"
              width={32}
              height={32}
              style={{ borderRadius: 8 }}
            />
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>
                {onboardStep === 1
                  ? 'Set up your shop'
                  : onboardStep === 2
                    ? 'Add your menu'
                    : 'Set up loyalty'}
              </h1>
              <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
                Step {onboardStep} of 3
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
            {[1, 2, 3].map((s) => (
              <span
                key={s}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: 99,
                  background: s <= onboardStep ? 'var(--w-emerald)' : 'var(--w-border)',
                  transition: 'background 200ms ease',
                }}
              />
            ))}
          </div>

          {onboardStep === 1 && (
            <form onSubmit={handleCreateShop} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Shop / restaurant name</span>
                <input
                  className="wa-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Cafe Lustre"
                  required
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">Business type</span>
                <select
                  className="wa-select"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                >
                  <option value="restaurant">Restaurant</option>
                  <option value="cafe">Café / Bakery</option>
                  <option value="salon">Salon / Spa</option>
                  <option value="gym">Gym / Fitness</option>
                  <option value="grocery">Grocery / Retail</option>
                  <option value="boutique">Boutique</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="wa-field">
                <span className="wa-label">WhatsApp / mobile number (+91)</span>
                <input
                  className="wa-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">City / address (optional)</span>
                <input
                  className="wa-input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Kolkata"
                />
              </label>
              {error && (
                <div className="wa-badge wa-badge-danger" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
                  {error}
                </div>
              )}
              <button type="submit" className="wa-btn wa-btn-primary wa-btn-full" disabled={busy}>
                {busy ? 'Creating shop...' : 'Continue to menu'}
              </button>
            </form>
          )}

          {onboardStep === 2 && (
            <div style={{ display: 'grid', gap: 12 }}>
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => {
                  runOnboardingScan(e.target.files)
                  e.target.value = ''
                }}
              />
              <input
                ref={uploadRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  runOnboardingScan(e.target.files)
                  e.target.value = ''
                }}
              />

              <div
                style={{
                  border: '1.5px dashed var(--w-emerald)',
                  background: 'var(--w-emerald-soft)',
                  borderRadius: 20,
                  padding: 16,
                  textAlign: 'center',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--w-emerald-dark)', marginBottom: 4 }}>
                  {scanning ? 'Scanning menu photo with AI...' : 'Scan menu with camera (AI)'}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--w-emerald-dark)', marginBottom: 12 }}>
                  Click a photo of your printed menu or upload up to 4 pages.
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="wa-btn wa-btn-primary wa-btn-sm"
                    disabled={scanning}
                    onClick={() => cameraRef.current?.click()}
                  >
                    {scanning ? 'Scanning...' : 'Take photo'}
                  </button>
                  <button
                    type="button"
                    className="wa-btn wa-btn-secondary wa-btn-sm"
                    disabled={scanning}
                    onClick={() => uploadRef.current?.click()}
                  >
                    Upload photo
                  </button>
                </div>
              </div>

              {scanned.length > 0 && (
                <div style={{ display: 'grid', gap: 8 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    Found {scanned.length} items — uncheck any you don&apos;t want:
                  </div>
                  <div style={{ maxHeight: 200, overflowY: 'auto', display: 'grid', gap: 6 }}>
                    {scanned.map((row) => (
                      <div
                        key={row.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '22px 1fr 72px 96px',
                          gap: 6,
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={(e) =>
                            setScanned((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, selected: e.target.checked } : r)),
                            )
                          }
                        />
                        <input
                          className="wa-input"
                          style={{ padding: '6px 10px', fontSize: 13 }}
                          value={row.name}
                          onChange={(e) =>
                            setScanned((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)),
                            )
                          }
                        />
                        <input
                          type="number"
                          className="wa-input"
                          style={{ padding: '6px 8px', fontSize: 13 }}
                          value={row.price}
                          placeholder="₹"
                          onChange={(e) =>
                            setScanned((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, price: e.target.value } : r)),
                            )
                          }
                        />
                        <input
                          className="wa-input"
                          style={{ padding: '6px 8px', fontSize: 12.5 }}
                          value={row.category}
                          placeholder="Category"
                          onChange={(e) =>
                            setScanned((prev) =>
                              prev.map((r) => (r.id === row.id ? { ...r, category: e.target.value } : r)),
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="wa-btn wa-btn-primary wa-btn-sm"
                    disabled={importingMenu}
                    onClick={saveScannedItems}
                  >
                    {importingMenu
                      ? 'Saving items...'
                      : `Add ${scanned.filter((r) => r.selected).length} scanned items`}
                  </button>
                </div>
              )}

              <form onSubmit={addCustomMenuItem} style={{ display: 'grid', gap: 8, paddingTop: 6, borderTop: '1px solid var(--w-border)' }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>Or add a custom item</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
                  <input
                    className="wa-input"
                    value={customItemName}
                    onChange={(e) => setCustomItemName(e.target.value)}
                    placeholder="Item name"
                  />
                  <input
                    type="number"
                    className="wa-input"
                    value={customItemPrice}
                    onChange={(e) => setCustomItemPrice(e.target.value)}
                    placeholder="₹ Price"
                    min={0}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="wa-input"
                    style={{ flex: 1 }}
                    value={customCat}
                    onChange={(e) => setCustomCat(e.target.value)}
                    placeholder="Category (e.g. Starters)"
                  />
                  <button type="submit" className="wa-btn wa-btn-secondary wa-btn-sm" disabled={busy}>
                    Add item
                  </button>
                </div>
              </form>

              {menuAddedCount > 0 && (
                <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--w-emerald-dark)' }}>
                  {menuAddedCount} item{menuAddedCount === 1 ? '' : 's'} added to your menu.
                </div>
              )}
              {error && (
                <div className="wa-badge wa-badge-danger" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
                  {error}
                </div>
              )}
              {info && (
                <div className="wa-badge wa-badge-emerald" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
                  {info}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className="wa-btn wa-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setError('')
                    setInfo('')
                    setOnboardStep(3)
                  }}
                >
                  Do it later
                </button>
                <button
                  type="button"
                  className="wa-btn wa-btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setError('')
                    setInfo('')
                    setOnboardStep(3)
                  }}
                >
                  Continue to loyalty
                </button>
              </div>
            </div>
          )}

          {onboardStep === 3 && (
            <form onSubmit={saveLoyaltyAndFinish} style={{ display: 'grid', gap: 12 }}>
              <div style={{ fontSize: 13, color: 'var(--w-ink-muted)' }}>
                Set your custom loyalty rules now, or tap <strong>Do it later</strong> to finish anytime in Settings.
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`wa-btn wa-btn-sm ${loyaltyMode === 'spend' ? 'wa-btn-primary' : 'wa-btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setLoyaltyMode('spend')}
                >
                  % of bill
                </button>
                <button
                  type="button"
                  className={`wa-btn wa-btn-sm ${loyaltyMode === 'visit' ? 'wa-btn-primary' : 'wa-btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setLoyaltyMode('visit')}
                >
                  Points per visit
                </button>
              </div>
              <label className="wa-field">
                <span className="wa-label">
                  {loyaltyMode === 'spend' ? 'Points as % of bill amount' : 'Points earned per visit'}
                </span>
                <input
                  type="number"
                  className="wa-input"
                  value={loyaltyPoints}
                  onChange={(e) => setLoyaltyPoints(e.target.value)}
                  min={1}
                  max={1000}
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">Custom reward name (optional)</span>
                <input
                  className="wa-input"
                  value={rewardTitle}
                  onChange={(e) => setRewardTitle(e.target.value)}
                  placeholder="e.g. Free dessert or ₹100 off"
                />
              </label>
              <label className="wa-field">
                <span className="wa-label">Points needed for reward</span>
                <input
                  type="number"
                  className="wa-input"
                  value={rewardPoints}
                  onChange={(e) => setRewardPoints(e.target.value)}
                  min={1}
                />
              </label>
              {loyaltyMode === 'spend' && (
                <div style={{ background: 'var(--w-emerald-soft)', padding: '10px 12px', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input
                    type="number"
                    className="wa-input"
                    style={{ maxWidth: 96, padding: '6px 10px' }}
                    value={testBill}
                    onChange={(e) => setTestBill(e.target.value)}
                  />
                  <span style={{ fontWeight: 600, color: 'var(--w-emerald-dark)' }}>
                    ₹{testBill || 0} bill → {previewEarned} pts
                  </span>
                </div>
              )}
              {error && (
                <div className="wa-badge wa-badge-danger" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
                  {error}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="wa-btn wa-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => onCreatedShop?.()}
                >
                  Do it later
                </button>
                <button type="submit" className="wa-btn wa-btn-primary" style={{ flex: 1 }} disabled={busy}>
                  {busy ? 'Saving...' : 'Save & finish'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="wa-auth-shell">
      <div className="wa-auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <img
            src="/images/lustre-logo.png"
            alt="Lustre"
            width={34}
            height={34}
            style={{ borderRadius: 9 }}
          />
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em' }}>Lustre</h1>
            <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
              Restaurant &amp; café web dashboard
            </div>
          </div>
        </div>

        <button
          type="button"
          className="wa-btn wa-btn-secondary wa-btn-full"
          onClick={handleGoogle}
          disabled={busy}
          style={{ marginBottom: 14 }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.2c1.9-1.7 3.1-4.3 3.1-7.5z" />
            <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.7A10 10 0 0 0 12 22z" />
            <path fill="#FBBC05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.9a10 10 0 0 0 0 8.8l3.3-2.7z" />
            <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 2.9 7.6l3.3 2.7C7 7.8 9.3 6 12 6z" />
          </svg>
          Continue with Google
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            color: 'var(--w-ink-muted)',
            fontSize: 12,
            marginBottom: 14,
          }}
        >
          <span style={{ flex: 1, height: 1, background: 'var(--w-border)' }} />
          or email
          <span style={{ flex: 1, height: 1, background: 'var(--w-border)' }} />
        </div>

        <form onSubmit={handleAuth} style={{ display: 'grid', gap: 12 }}>
          <label className="wa-field">
            <span className="wa-label">Email</span>
            <input
              type="email"
              className="wa-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@restaurant.com"
              required
            />
          </label>

          {mode !== 'reset' && (
            <label className="wa-field">
              <span className="wa-label">Password</span>
              <input
                type="password"
                className="wa-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                minLength={6}
              />
            </label>
          )}

          {error && (
            <div className="wa-badge wa-badge-danger" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
              {error}
            </div>
          )}
          {info && (
            <div className="wa-badge wa-badge-emerald" style={{ borderRadius: 10, padding: '8px 10px', whiteSpace: 'normal' }}>
              {info}
            </div>
          )}

          <button type="submit" className="wa-btn wa-btn-primary wa-btn-full" disabled={busy}>
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign in'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Send reset link'}
          </button>
        </form>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 14,
            fontSize: 12.5,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signup' ? 'login' : 'signup')
              setError('')
              setInfo('')
            }}
            style={{ background: 'none', border: 'none', color: 'var(--w-emerald)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            {mode === 'signup' ? 'Already have an account?' : 'Create an account'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'reset' ? 'login' : 'reset')
              setError('')
              setInfo('')
            }}
            style={{ background: 'none', border: 'none', color: 'var(--w-ink-muted)', cursor: 'pointer', padding: 0 }}
          >
            {mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}
          </button>
        </div>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--w-border)',
            display: 'flex',
            justifyContent: 'center',
            gap: 14,
            fontSize: 12,
          }}
        >
          <a href="/privacy" style={{ color: 'var(--w-ink-muted)', textDecoration: 'none' }}>
            Privacy notice
          </a>
          <a href="/terms" style={{ color: 'var(--w-ink-muted)', textDecoration: 'none' }}>
            Terms of use
          </a>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { ownerSupabase } from '../lib/ownerSupabase'
import { normalizePhone } from './helpers'

export default function AuthScreen({ onCreatedShop, userNeedsShop }) {
  const [mode, setMode] = useState('login') // login | signup | reset
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  // 1-step shop creation state when user is signed in without a shop
  const [shopName, setShopName] = useState('')
  const [businessType, setBusinessType] = useState('restaurant')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')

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
      const { error: err } = await ownerSupabase.rpc('create_shop_from_draft', {
        p_draft: {
          name: shopName.trim(),
          business_type: businessType,
          phone: cleanPhone,
          whatsapp_number: cleanPhone,
          address: city.trim(),
        },
      })
      if (err) throw err
      onCreatedShop?.()
    } catch (err) {
      setError(err?.message || 'Could not create your shop. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (userNeedsShop) {
    return (
      <div className="wa-auth-shell">
        <div className="wa-auth-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <img
              src="/images/lustre-logo.png"
              alt="Lustre"
              width={32}
              height={32}
              style={{ borderRadius: 8 }}
            />
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 700 }}>Set up your shop</h1>
              <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)' }}>
                Takes less than 30 seconds
              </div>
            </div>
          </div>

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
              <div className="wa-badge wa-badge-danger" style={{ borderRadius: 10, padding: '8px 10px' }}>
                {error}
              </div>
            )}
            <button type="submit" className="wa-btn wa-btn-primary wa-btn-full" disabled={busy}>
              {busy ? 'Creating shop...' : 'Create shop & open dashboard'}
            </button>
          </form>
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

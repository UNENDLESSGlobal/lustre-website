import QRCode from 'qrcode'

export const PUBLIC_BASE_URL = 'https://connectlustre.pages.dev'

export function getShopHandle(shop) {
  if (!shop) return ''
  const u = (shop.username || '').trim().toLowerCase()
  return u || shop.public_id || ''
}

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits[2])) {
    return `+${digits}`
  }
  return null
}

export function formatPhone(e164) {
  const s = String(e164 || '')
  if (s.startsWith('+91') && s.length === 13) {
    return `+91 ${s.slice(3, 8)} ${s.slice(8)}`
  }
  return s
}

export function utcToIst(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  const utcMs = d.getTime() + d.getTimezoneOffset() * 60000
  return new Date(utcMs + 5.5 * 3600000)
}

export function isSameIstDay(a, b) {
  const ia = utcToIst(a)
  const ib = utcToIst(b)
  return (
    ia.getFullYear() === ib.getFullYear() &&
    ia.getMonth() === ib.getMonth() &&
    ia.getDate() === ib.getDate()
  )
}

export function isBirthdayTodayIst(day, month) {
  if (!day || !month) return false
  const now = utcToIst(new Date())
  return now.getDate() === Number(day) && now.getMonth() + 1 === Number(month)
}

export function getPlanLabel(shop) {
  const plan = String(shop?.plan || 'free').trim().toLowerCase()
  if (plan === 'monthly') return 'Monthly Plan'
  if (plan === 'yearly') return 'Yearly Plan'
  if (plan === 'pro') return 'Pro Plan'
  return 'Free Plan'
}

export function isTrialExpired(shop) {
  if (!shop) return false
  const plan = String(shop.plan || 'free').trim().toLowerCase()
  if (plan === 'pro') {
    if (!shop.plan_expires_at) return false
    return new Date(shop.plan_expires_at).getTime() <= Date.now()
  }
  if (plan === 'monthly' || plan === 'yearly') {
    if (!shop.plan_expires_at) return true
    return new Date(shop.plan_expires_at).getTime() <= Date.now()
  }
  if (!shop.trial_ends_at) return false
  return new Date(shop.trial_ends_at).getTime() <= Date.now()
}

export function trialDaysLeft(shop) {
  if (!shop) return 0
  const plan = String(shop.plan || 'free').trim().toLowerCase()
  const target =
    plan === 'monthly' || plan === 'yearly' || (plan === 'pro' && shop.plan_expires_at)
      ? shop.plan_expires_at
      : shop.trial_ends_at
  if (!target) return plan === 'pro' ? 365 : 0
  const ms = new Date(target).getTime() - Date.now()
  return Math.max(0, Math.ceil(ms / 86400000))
}

export function planTotalDays(shop) {
  const plan = String(shop?.plan || 'free').trim().toLowerCase()
  if (plan === 'yearly') return 365
  return 30
}

export function generateIdempotencyKey(prefix = 'web') {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 14)
  return `${prefix}-${Date.now()}-${rand}`
}

export function calcSimplePoints(loyaltyConfig, amountInr) {
  const amt = Math.max(0, Math.trunc(Number(amountInr) || 0))
  if (amt <= 0) return 0
  const pts = loyaltyConfig?.points
  if (!pts) return Math.floor(amt * 0.05)

  const method = String(pts.simpleMethod || 'percentage').toLowerCase()
  if (method === 'slabs' && Array.isArray(pts.slabs) && pts.slabs.length > 0) {
    const sorted = [...pts.slabs].sort((a, b) => (a.min || 0) - (b.min || 0))
    for (const slab of sorted) {
      const min = Number(slab.min || 0)
      const max = slab.max == null ? Infinity : Number(slab.max)
      if (amt >= min && amt <= max) return Math.max(0, Math.trunc(Number(slab.points || 0)))
    }
    return 0
  }

  const pSlabs = Array.isArray(pts.percentSlabs) && pts.percentSlabs.length > 0
    ? [...pts.percentSlabs].sort((a, b) => (b.min || 0) - (a.min || 0))
    : [{ min: 0, percent: 5 }]
  const match = pSlabs.find((s) => amt >= Number(s.min || 0))
  if (!match) return 0
  return Math.max(0, Math.floor((amt * Number(match.percent || 0)) / 100))
}

export function formatSocialHandle(platform, rawInput) {
  let raw = String(rawInput || '').trim()
  if (!raw) return ''
  if (raw.startsWith('@') && !raw.includes('/')) return raw

  try {
    const candidate =
      raw.startsWith('http://') || raw.startsWith('https://')
        ? raw
        : raw.includes('.')
          ? `https://${raw}`
          : ''
    if (candidate) {
      const parsed = new URL(candidate)
      const segs = parsed.pathname.split('/').filter(Boolean)
      if (platform === 'instagram') {
        const s = segs[0]?.replace(/@/g, '') || ''
        return s ? `@${s}` : parsed.hostname.replace(/^www\./, '')
      }
      if (platform === 'facebook') {
        const s = segs[0] || ''
        if (!s || s.toLowerCase() === 'profile.php') return 'fb.com'
        return s.startsWith('@') ? s : `@${s}`
      }
      if (platform === 'youtube') {
        const s = segs[0] || ''
        if (s.startsWith('@')) return s
        if (segs.length >= 2 && ['c', 'channel', 'user'].includes(s)) return `@${segs[1]}`
        return s ? `@${s}` : 'YouTube'
      }
      const host = parsed.hostname.replace(/^www\./, '')
      return segs[0] && segs[0].length <= 24 ? `${host}/${segs[0]}` : host
    }
  } catch {
    // Fallback below
  }

  raw = raw.replace(/^\/+|\/+$/g, '')
  if (!raw) return ''
  return platform === 'other' ? raw : raw.startsWith('@') ? raw : `@${raw}`
}

export function extractSocialHandles(shop, website) {
  const out = []
  const seen = new Set()
  const add = (platform, raw) => {
    const handle = formatSocialHandle(platform, raw)
    if (!handle) return
    const key = `${platform}:${handle.toLowerCase()}`
    if (!seen.has(key)) {
      seen.add(key)
      out.push({ platform, handle })
    }
  }

  const simple = shop?.loyalty_config?.websiteSimple
  if (simple && typeof simple === 'object') {
    const t = simple.simpleToggles || {}
    if (t.instagram !== false) add('instagram', simple.instagramUrl)
    if (t.facebook !== false) add('facebook', simple.facebookUrl)
    if (t.otherSocial !== false) add('other', simple.otherSocialUrl)
  }

  const legacy =
    website?.published_config?.contact?.socialLinks ||
    website?.draft_config?.contact?.socialLinks
  if (legacy) {
    if (!out.some((h) => h.platform === 'instagram')) add('instagram', legacy.instagram)
    if (!out.some((h) => h.platform === 'facebook')) add('facebook', legacy.facebook)
    if (legacy.youtube) add('youtube', legacy.youtube)
  }

  return out.slice(0, 3)
}

export function parseBulkMenuText(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const items = []
  let currentGroup = 'Menu'

  for (const line of lines) {
    const match = line.match(/^(.*?)\s*(?:[-–—:|₹Rs.]+)\s*₹?\s*(\d{1,5})\s*(?:\/-)?$/i)
    if (match && match[1].trim()) {
      items.push({
        group: currentGroup,
        name: match[1].trim().replace(/[-–—:|]+$/, '').trim(),
        price: Number(match[2]),
      })
    } else if (line.length <= 40 && !/\d{3,}/.test(line)) {
      currentGroup = line.replace(/:$/, '').trim()
    }
  }
  return items
}

export async function generateQrDataUrl(text, width = 420) {
  return QRCode.toDataURL(text, {
    width,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#14201E', light: '#FFFFFF' },
  })
}

export function buildWaUri(phoneE164, message) {
  const digits = String(phoneE164 || '').replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message || '')}`
}

export function formatInr(val) {
  return `₹${Math.round(Number(val) || 0).toLocaleString('en-IN')}`
}

export function initials(name) {
  const parts = String(name || 'S')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'S'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

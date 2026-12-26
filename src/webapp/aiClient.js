// Backend-routed Lustre AI client (zero API keys stored in or sent from the browser).
import { ownerSupabase } from '../lib/ownerSupabase'

// Clean up any legacy client-side Gemini API key from older versions.
try {
  localStorage.removeItem('lustre_gemini_api_key_v1')
} catch {
  // ignore
}

async function getAccessToken() {
  if (!ownerSupabase) throw new Error('Please sign in to use Lustre AI.')
  const { data } = await ownerSupabase.auth.getSession()
  const token = data?.session?.access_token
  if (!token) throw new Error('Session expired. Please sign in again.')
  return token
}

function fileToCompressedBase64(file, maxDim = 1400, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        resolve({
          mime_type: 'image/jpeg',
          data_base64: dataUrl.split(',')[1] || '',
        })
      }
      img.onerror = () => reject(new Error('Could not read selected image.'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('Could not load image file.'))
    reader.readAsDataURL(file)
  })
}

export async function scanMenuPhotosBackend(shopId, fileList) {
  const files = Array.from(fileList || []).slice(0, 4)
  if (files.length === 0) throw new Error('Please select at least one menu photo.')
  const token = await getAccessToken()
  const photos = await Promise.all(files.map((f) => fileToCompressedBase64(f)))

  const res = await fetch('/api/ai/scan-menu', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ shop_id: shopId, photos }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body?.error || `Scan failed (HTTP ${res.status}).`)
  }
  const items = (Array.isArray(body.items) ? body.items : []).map((it, idx) => ({
    id: `scan_${Date.now()}_${idx}`,
    category: String(it.category || 'Menu').trim(),
    name: String(it.name || '').trim(),
    description: String(it.description || '').trim(),
    price: it.price != null ? String(Math.round(Number(it.price))) : '',
    veg_mark: it.veg_mark || 'veg',
    points_cost: it.points_cost ? String(it.points_cost) : '',
    variants: Array.isArray(it.variants) ? it.variants : [],
    needs_check: Boolean(it.needs_check || it.price == null),
    check_reason: String(it.check_reason || ''),
    selected: it.price != null,
  }))
  return {
    items,
    remainingToday: body.remaining_today,
    modelTag: body.model_tag || 'lustre-vision',
  }
}

export async function askLustreAi(shopId, question, history = [], days = undefined) {
  const token = await getAccessToken()
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      shop_id: shopId,
      question,
      history,
      ...(days ? { days } : {}),
    }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body?.error || `AI request failed (HTTP ${res.status}).`)
  }
  return {
    answer: String(body.answer || ''),
    charts: Array.isArray(body.charts) ? body.charts : [],
    kpis: Array.isArray(body.kpis) ? body.kpis : [],
    skill: String(body.skill || 'general'),
    cached: Boolean(body.cached),
    remainingToday: body.remaining_today,
    modelTag: String(body.model_tag || 'lustre-ai'),
  }
}

// Client-side Gemini Vision Menu Scanner — mirrors Flutter MenuScannerService.
// The owner's Gemini API key is stored ONLY in browser localStorage and sent
// directly from the browser to Google's Gemini API (never to Lustre servers).

const GEMINI_KEY_STORAGE = 'lustre_gemini_api_key_v1'
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta'
const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
]

export function getSavedGeminiKey() {
  try {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim()
  } catch {
    return ''
  }
}

export function saveGeminiKey(key) {
  try {
    const clean = String(key || '').trim()
    if (!clean) localStorage.removeItem(GEMINI_KEY_STORAGE)
    else localStorage.setItem(GEMINI_KEY_STORAGE, clean)
  } catch {
    // ignore storage errors
  }
}

export async function validateGeminiKey(apiKey) {
  const clean = String(apiKey || '').trim()
  if (!clean) return { ok: false, error: 'Please paste your Gemini API key.' }
  try {
    const res = await fetch(`${GEMINI_BASE}/models?pageSize=1`, {
      headers: { 'x-goog-api-key': clean },
    })
    if (res.ok) return { ok: true }
    const data = await res.json().catch(() => ({}))
    return {
      ok: false,
      error: data?.error?.message || `Key check failed (HTTP ${res.status}).`,
    }
  } catch {
    return { ok: false, error: 'Network error while validating key.' }
  }
}

async function fileToResizedBase64(file, maxDim = 1400, quality = 0.84) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read image file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file.'))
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
        ctx.drawImage(img, 0, 0, width, height)
        const dataUrl = canvas.toDataURL('image/jpeg', quality)
        const base64 = dataUrl.split(',')[1]
        resolve({ mimeType: 'image/jpeg', data: base64 })
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

const PROMPT =
  'Extract every food and drink item visible in these menu photos. ' +
  'Preserve item names EXACTLY as printed (English, Hindi, Bengali, or mixed). ' +
  'Never invent or guess any price, description, veg mark, or loyalty points. ' +
  'Only set veg_mark if a veg/non-veg/egg symbol or label is visibly printed. ' +
  'Only set points_cost if the menu itself visibly prints loyalty points for that item. ' +
  'Return strict JSON matching the schema.'

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          category: { type: 'STRING' },
          name: { type: 'STRING' },
          description: { type: 'STRING' },
          price: { type: 'NUMBER', nullable: true },
          veg_mark: {
            type: 'STRING',
            nullable: true,
            enum: ['veg', 'nonveg', 'egg'],
          },
          points_cost: { type: 'INTEGER', nullable: true },
          needs_check: { type: 'BOOLEAN' },
        },
        required: ['category', 'name'],
      },
    },
  },
  required: ['items'],
}

export async function scanMenuImages(apiKey, fileList) {
  const cleanKey = String(apiKey || '').trim()
  if (!cleanKey) throw new Error('Add your Gemini API key first in Settings → Gemini API key.')
  const files = Array.from(fileList || []).slice(0, 4)
  if (files.length === 0) throw new Error('Select at least one menu photo.')

  const parts = [{ text: PROMPT }]
  for (const file of files) {
    const inlineData = await fileToResizedBase64(file)
    parts.push({ inlineData })
  }

  let lastErr = null
  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(`${GEMINI_BASE}/models/${model}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey,
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.1,
          },
        }),
      })

      if (res.status === 404) {
        lastErr = new Error(`Model ${model} unavailable`)
        continue
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error?.message || `Gemini request failed (HTTP ${res.status}).`)
      }

      const data = await res.json()
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const parsed = JSON.parse(rawText)
      const items = (Array.isArray(parsed?.items) ? parsed.items : [])
        .filter((it) => it && String(it.name || '').trim())
        .map((it, idx) => ({
          id: `scan-${Date.now()}-${idx}`,
          category: String(it.category || 'Menu').trim() || 'Menu',
          name: String(it.name || '').trim(),
          description: String(it.description || '').trim(),
          price: typeof it.price === 'number' && Number.isFinite(it.price) ? Math.max(0, Math.round(it.price)) : '',
          veg_mark: ['veg', 'nonveg', 'egg'].includes(it.veg_mark) ? it.veg_mark : 'veg',
          points_cost: typeof it.points_cost === 'number' && it.points_cost > 0 ? Math.trunc(it.points_cost) : '',
          needs_check: Boolean(it.needs_check) || typeof it.price !== 'number',
          selected: true,
        }))
      return { items, modelUsed: model }
    } catch (err) {
      lastErr = err
      if (String(err?.message || '').includes('unavailable')) continue
      break
    }
  }
  throw lastErr || new Error('Could not scan menu photo. Please try again.')
}

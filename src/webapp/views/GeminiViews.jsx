import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  getSavedGeminiKey,
  saveGeminiKey,
  scanMenuImages,
  validateGeminiKey,
} from '../geminiScanner'
import { IconArrowLeft, IconExternal, IconKey, IconPlus, IconTrash } from '../icons'
import { PortalModal } from '../components/Motion'

export function GeminiKeyView() {
  const navigate = useNavigate()
  const { showToast } = useWebApp()
  const [key, setKey] = useState(() => getSavedGeminiKey())
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null) // null | { ok, msg }

  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    setStatus(null)
    const res = await validateGeminiKey(key)
    setBusy(false)
    if (!res.ok) {
      setStatus({ ok: false, msg: res.error })
      showToast(res.error, 'error')
      return
    }
    saveGeminiKey(key)
    setStatus({ ok: true, msg: 'Gemini API key verified and saved on this browser!' })
    showToast('Gemini API key saved!', 'success')
  }

  function handleClear() {
    saveGeminiKey('')
    setKey('')
    setStatus(null)
    showToast('Gemini API key removed from this browser.')
  }

  return (
    <div style={{ maxWidth: 660 }}>
      <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app/more')}>
        <IconArrowLeft size={15} /> Back
      </button>

      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Gemini API key</h1>
          <div className="wa-page-subtitle">
            Stored only on this browser — never uploaded to Lustre servers
          </div>
        </div>
      </div>

      <div className="wa-card" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="wa-icon-badge is-gold">
            <IconKey size={18} />
          </span>
          <div style={{ fontSize: 13.5, color: 'var(--w-ink-muted)' }}>
            Needed to add menu items by clicking/uploading a photo of your printed menu.
          </div>
        </div>

        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener noreferrer"
          className="wa-btn wa-btn-tonal wa-btn-sm"
          style={{ justifySelf: 'start' }}
        >
          Get a free Gemini key from Google AI Studio <IconExternal size={13} />
        </a>

        <form onSubmit={handleSave} style={{ display: 'grid', gap: 12 }}>
          <label className="wa-field">
            <span className="wa-label">Your Gemini API key</span>
            <input
              type="password"
              className="wa-input"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
            />
          </label>

          {status && (
            <div className={`wa-badge ${status.ok ? 'wa-badge-emerald' : 'wa-badge-danger'}`} style={{ whiteSpace: 'normal', padding: '8px 14px' }}>
              {status.msg}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" className="wa-btn wa-btn-primary" disabled={busy || !key.trim()}>
              {busy ? 'Checking key...' : 'Verify & save key'}
            </button>
            {key && (
              <button type="button" className="wa-btn wa-btn-danger-soft" onClick={handleClear}>
                Remove key
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

export function MenuScanModal({ open, onClose, onImported }) {
  const navigate = useNavigate()
  const { shop, categories, items, showToast } = useWebApp()
  const cameraRef = useRef(null)
  const uploadRef = useRef(null)
  const [files, setFiles] = useState([])
  const [scanning, setScanning] = useState(false)
  const [importing, setImporting] = useState(false)
  const [scanned, setScanned] = useState([])
  const [modelUsed, setModelUsed] = useState('')
  const [error, setError] = useState('')

  if (!open) return null

  const savedKey = getSavedGeminiKey()

  async function runScan(selectedFiles) {
    const list = Array.from(selectedFiles || files)
    if (list.length === 0) return
    setFiles(list)
    setError('')
    setScanning(true)
    try {
      const res = await scanMenuImages(savedKey, list)
      setScanned(res.items)
      setModelUsed(res.modelUsed)
      if (res.items.length === 0) {
        setError('No menu items detected. Try a clearer, well-lit photo.')
      }
    } catch (err) {
      setError(err?.message || 'Scan failed. Please check your Gemini key and try again.')
    } finally {
      setScanning(false)
    }
  }

  function updateRow(id, patch) {
    setScanned((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }

  function removeRow(id) {
    setScanned((prev) => prev.filter((r) => r.id !== id))
  }

  async function importSelected() {
    const chosen = scanned.filter((r) => r.selected && r.name.trim())
    if (chosen.length === 0) return
    setImporting(true)
    try {
      const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]))
      for (const row of chosen) {
        const key = row.category.trim().toLowerCase()
        if (key && !catByName.has(key)) {
          const { data: created } = await ownerSupabase
            .from('menu_categories')
            .insert({
              shop_id: shop.id,
              name: row.category.trim(),
              sort_order: catByName.size,
            })
            .select()
            .single()
          if (created) catByName.set(key, created.id)
        }
      }
      const inserts = chosen.map((row, idx) => {
        const pc = Math.max(0, Math.trunc(Number(row.points_cost) || 0))
        return {
          shop_id: shop.id,
          category_id: catByName.get(row.category.trim().toLowerCase()) || null,
          name: row.name.trim(),
          description: row.description.trim(),
          price: Math.max(0, Number(row.price) || 0),
          points_cost: pc > 0 ? pc : null,
          is_available: true,
          sort_order: items.length + idx,
          attrs: {
            veg: row.veg_mark || 'veg',
            points_cost: pc > 0 ? pc : null,
          },
        }
      })
      const { error: insErr } = await ownerSupabase.from('menu_items').insert(inserts)
      if (insErr) throw insErr
      showToast(`Imported ${chosen.length} menu items!`, 'success')
      setScanned([])
      setFiles([])
      onImported?.()
      onClose()
    } catch (err) {
      setError(err?.message || 'Could not import scanned items.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <PortalModal open={open} onClose={onClose} maxWidth={680}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontSize: 19 }}>Add menu by photo (Gemini AI)</h2>
          {modelUsed && <span className="wa-badge wa-badge-emerald">{modelUsed}</span>}
        </div>

        {!savedKey ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="wa-card wa-card-gold" style={{ padding: 14 }}>
              <strong>Add your Gemini API key first</strong>
              <p style={{ margin: '4px 0 0', fontSize: 13.5 }}>
                Your key stays safely in your browser and lets you turn menu photos into editable items in seconds.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="wa-btn wa-btn-secondary" onClick={onClose}>Cancel</button>
              <button
                type="button"
                className="wa-btn wa-btn-primary"
                onClick={() => {
                  onClose()
                  navigate('/app/gemini-key')
                }}
              >
                <IconKey size={15} /> Add Gemini API key
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                runScan(e.target.files)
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
                runScan(e.target.files)
                e.target.value = ''
              }}
            />

            {scanned.length === 0 ? (
              <div
                style={{
                  border: '2px dashed var(--w-border-strong)',
                  borderRadius: 24,
                  padding: '32px 20px',
                  textAlign: 'center',
                  background: 'var(--w-surface-alt)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 15.5, marginBottom: 6 }}>
                  {scanning ? 'Scanning your menu photo...' : 'Click or upload menu photos (up to 4)'}
                </div>
                <div style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginBottom: 16 }}>
                  Supports English, Hindi, and Bengali printed menus
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="wa-btn wa-btn-primary"
                    disabled={scanning}
                    onClick={() => cameraRef.current?.click()}
                  >
                    <IconPlus size={15} /> {scanning ? 'Analyzing...' : 'Take photo'}
                  </button>
                  <button
                    type="button"
                    className="wa-btn wa-btn-secondary"
                    disabled={scanning}
                    onClick={() => uploadRef.current?.click()}
                  >
                    {scanning ? 'Please wait...' : 'Upload photo'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                    Found {scanned.length} items — review &amp; edit before importing
                  </span>
                  <button type="button" className="wa-btn wa-btn-secondary wa-btn-sm" onClick={() => uploadRef.current?.click()}>
                    Scan another photo
                  </button>
                </div>

                <div style={{ maxHeight: 340, overflowY: 'auto', display: 'grid', gap: 8, paddingRight: 4 }}>
                  {scanned.map((row) => (
                    <div
                      key={row.id}
                      style={{
                        border: `1px solid ${row.needs_check ? 'var(--w-gold)' : 'var(--w-border)'}`,
                        borderRadius: 18,
                        padding: 10,
                        background: row.needs_check ? 'var(--w-gold-soft)' : 'var(--w-surface-alt)',
                        display: 'grid',
                        gridTemplateColumns: '24px 1.5fr 84px 1fr 34px',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={(e) => updateRow(row.id, { selected: e.target.checked })}
                      />
                      <input
                        className="wa-input"
                        style={{ padding: '6px 12px', fontSize: 13 }}
                        value={row.name}
                        onChange={(e) => updateRow(row.id, { name: e.target.value })}
                        placeholder="Item name"
                      />
                      <input
                        type="number"
                        className="wa-input"
                        style={{ padding: '6px 10px', fontSize: 13 }}
                        value={row.price}
                        onChange={(e) => updateRow(row.id, { price: e.target.value, needs_check: false })}
                        placeholder="₹"
                      />
                      <input
                        className="wa-input"
                        style={{ padding: '6px 12px', fontSize: 13 }}
                        value={row.category}
                        onChange={(e) => updateRow(row.id, { category: e.target.value })}
                        placeholder="Category"
                      />
                      <button
                        type="button"
                        className="wa-btn wa-btn-danger-soft wa-btn-sm"
                        style={{ padding: '6px 8px' }}
                        onClick={() => removeRow(row.id)}
                        aria-label="Remove"
                      >
                        <IconTrash size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {error && (
              <div className="wa-badge wa-badge-danger" style={{ whiteSpace: 'normal', padding: '8px 14px' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="wa-btn wa-btn-secondary" onClick={onClose}>Cancel</button>
              {scanned.length > 0 && (
                <button
                  type="button"
                  className="wa-btn wa-btn-primary"
                  disabled={importing}
                  onClick={importSelected}
                >
                  {importing
                    ? 'Importing...'
                    : `Import ${scanned.filter((r) => r.selected).length} items`}
                </button>
              )}
            </div>
          </div>
        )}
    </PortalModal>
  )
}

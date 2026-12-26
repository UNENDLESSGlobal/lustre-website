import { useRef, useState } from 'react'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import { scanMenuPhotosBackend } from '../aiClient'
import { IconPlus, IconTrash } from '../icons'
import { PortalModal } from '../components/Motion'

export function MenuScanModal({ open, onClose, onImported }) {
  const { shop, categories, items, showToast } = useWebApp()
  const cameraRef = useRef(null)
  const uploadRef = useRef(null)
  const [scanning, setScanning] = useState(false)
  const [importing, setImporting] = useState(false)
  const [scanned, setScanned] = useState([])
  const [remaining, setRemaining] = useState(null)
  const [error, setError] = useState('')

  if (!open) return null

  async function runScan(selectedFiles) {
    const list = Array.from(selectedFiles || [])
    if (list.length === 0) return
    setError('')
    setScanning(true)
    try {
      const res = await scanMenuPhotosBackend(shop.id, list)
      setScanned(res.items)
      if (typeof res.remainingToday === 'number') setRemaining(res.remainingToday)
      if (res.items.length === 0) {
        setError('No menu items detected. Try a clearer, well-lit photo.')
      }
    } catch (err) {
      setError(err?.message || 'Scan failed. Please try again in a moment.')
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
            ...(row.variants?.length ? { variants: row.variants } : {}),
          },
        }
      })
      const { error: insErr } = await ownerSupabase.from('menu_items').insert(inserts)
      if (insErr) throw insErr
      showToast(`Imported ${chosen.length} menu items!`, 'success')
      setScanned([])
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8 }}>
        <h2 style={{ fontSize: 19 }}>Add menu by photo (AI)</h2>
        {remaining != null && (
          <span className="wa-badge wa-badge-emerald">{remaining} scans left today</span>
        )}
      </div>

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
              {scanning ? 'Reading your menu photo...' : 'Click or upload menu photos (up to 4)'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginBottom: 16 }}>
              Built-in AI reads English, Hindi &amp; Bengali menus — no API key needed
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
    </PortalModal>
  )
}

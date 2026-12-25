import { useMemo, useState } from 'react'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import { formatInr, isTrialExpired, parseBulkMenuText } from '../helpers'
import { IconEdit, IconMenu, IconPlus, IconTrash } from '../icons'
import { FlyingTabs } from '../components/Motion'
import { MenuScanModal } from './GeminiViews'

export default function MenuView() {
  const { shop, categories, items, setItems, refreshMenu, showToast } = useWebApp()
  const [selectedCat, setSelectedCat] = useState('all')
  const [itemModal, setItemModal] = useState(null) // null | { mode, item }
  const [catModal, setCatModal] = useState(false)
  const [pasteModal, setPasteModal] = useState(false)
  const [scanModal, setScanModal] = useState(false)
  const [busy, setBusy] = useState(false)
  const expired = isTrialExpired(shop)

  // Item form
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [desc, setDesc] = useState('')
  const [pointsCost, setPointsCost] = useState('')
  const [veg, setVeg] = useState('veg')

  // Category & Paste forms
  const [catName, setCatName] = useState('')
  const [pasteText, setPasteText] = useState('')

  const visibleItems = useMemo(() => {
    if (selectedCat === 'all') return items
    return items.filter((i) => i.category_id === selectedCat)
  }, [items, selectedCat])

  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  )

  function openAddItem() {
    setName('')
    setPrice('')
    setCategoryId(selectedCat !== 'all' ? selectedCat : categories[0]?.id || '')
    setDesc('')
    setPointsCost('')
    setVeg('veg')
    setItemModal({ mode: 'add' })
  }

  function openEditItem(it) {
    setName(it.name || '')
    setPrice(String(Math.round(Number(it.price) || 0)))
    setCategoryId(it.category_id || '')
    setDesc(it.description || '')
    const pc = it.points_cost ?? it.attrs?.points_cost ?? ''
    setPointsCost(pc ? String(pc) : '')
    setVeg(it.attrs?.veg || 'veg')
    setItemModal({ mode: 'edit', item: it })
  }

  async function saveItem(e) {
    e.preventDefault()
    if (!name.trim()) return
    const pc = Math.max(0, Math.trunc(Number(pointsCost) || 0))
    const nextAttrs = {
      ...(itemModal?.item?.attrs || {}),
      veg,
      points_cost: pc > 0 ? pc : null,
    }
    setBusy(true)
    try {
      const payload = {
        shop_id: shop.id,
        category_id: categoryId || null,
        name: name.trim(),
        description: desc.trim(),
        price: Math.max(0, Number(price) || 0),
        points_cost: pc > 0 ? pc : null,
        attrs: nextAttrs,
      }
      if (itemModal?.mode === 'edit' && itemModal.item) {
        const { error } = await ownerSupabase
          .from('menu_items')
          .update(payload)
          .eq('id', itemModal.item.id)
        if (error) throw error
        showToast('Item updated.', 'success')
      } else {
        const { error } = await ownerSupabase
          .from('menu_items')
          .insert({ ...payload, is_available: true, sort_order: items.length })
        if (error) throw error
        showToast('Item added.', 'success')
      }
      setItemModal(null)
      await refreshMenu()
    } catch (err) {
      showToast(err?.message || 'Could not save item.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function toggleAvailable(it) {
    const next = !it.is_available
    // Optimistic UI update with rollback on failure
    setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, is_available: next } : x)))
    const { error } = await ownerSupabase
      .from('menu_items')
      .update({ is_available: next })
      .eq('id', it.id)
    if (error) {
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, is_available: !next } : x)))
      showToast(error.message || 'Could not update availability.', 'error')
    }
  }

  async function deleteItem(it) {
    if (!window.confirm(`Delete "${it.name}" from your menu?`)) return
    const { error } = await ownerSupabase.from('menu_items').delete().eq('id', it.id)
    if (error) {
      showToast(error.message, 'error')
      return
    }
    await refreshMenu()
    showToast('Item deleted.')
  }

  async function createCategory(e) {
    e.preventDefault()
    if (!catName.trim()) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase.from('menu_categories').insert({
        shop_id: shop.id,
        name: catName.trim(),
        sort_order: categories.length,
      })
      if (error) throw error
      setCatName('')
      setCatModal(false)
      await refreshMenu()
      showToast('Category created.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not create category.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function importPasteList(e) {
    e.preventDefault()
    const parsed = parseBulkMenuText(pasteText)
    if (parsed.length === 0) {
      showToast('No items found. Format like "Paneer Tikka - 240".', 'error')
      return
    }
    setBusy(true)
    try {
      const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]))
      for (const row of parsed) {
        const key = row.group.toLowerCase()
        if (!catByName.has(key)) {
          const { data: created } = await ownerSupabase
            .from('menu_categories')
            .insert({ shop_id: shop.id, name: row.group, sort_order: catByName.size })
            .select()
            .single()
          if (created) catByName.set(key, created.id)
        }
      }
      const inserts = parsed.map((row, idx) => ({
        shop_id: shop.id,
        category_id: catByName.get(row.group.toLowerCase()) || null,
        name: row.name,
        price: row.price,
        is_available: true,
        sort_order: items.length + idx,
        attrs: { veg: 'veg' },
      }))
      const { error } = await ownerSupabase.from('menu_items').insert(inserts)
      if (error) throw error
      setPasteText('')
      setPasteModal(false)
      await refreshMenu()
      showToast(`Imported ${parsed.length} menu items!`, 'success')
    } catch (err) {
      showToast(err?.message || 'Import failed.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="wa-page-header">
        <div>
          <h1 className="wa-page-title">Menu</h1>
          <div className="wa-page-subtitle">
            {items.length} items across {categories.length} categories
          </div>
        </div>
        {!expired && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setCatModal(true)}>
              + Category
            </button>
            <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setPasteModal(true)}>
              Paste list
            </button>
            <button type="button" className="wa-btn wa-btn-tonal" onClick={() => setScanModal(true)}>
              Add with AI photo
            </button>
            <button type="button" className="wa-btn wa-btn-primary" onClick={openAddItem}>
              <IconPlus size={15} /> Add item
            </button>
          </div>
        )}
      </div>

      {categories.length > 0 && (
        <div style={{ marginBottom: 14, overflowX: 'auto', paddingBottom: 4 }}>
          <FlyingTabs
            value={selectedCat}
            onChange={setSelectedCat}
            items={[
              { value: 'all', label: `All (${items.length})` },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="wa-card wa-empty">
          <IconMenu size={28} />
          <div className="wa-empty-title">No menu items yet</div>
          <div className="wa-empty-sub">Add items one by one or paste your full printed menu list.</div>
        </div>
      ) : (
        <div className="wa-card wa-card-flush">
          {visibleItems.map((it) => {
            const pc = Number(it.points_cost ?? it.attrs?.points_cost ?? 0)
            return (
              <div key={it.id} className="wa-list-row wa-list-row-static">
                {it.photo_url && (
                  <img
                    src={it.photo_url}
                    alt={it.name}
                    width={46}
                    height={46}
                    loading="lazy"
                    style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 14.5, opacity: it.is_available ? 1 : 0.55 }}>
                      {it.name}
                    </strong>
                    {pc > 0 && (
                      <span className="wa-badge wa-badge-gold">{pc} pts free</span>
                    )}
                    {!it.is_available && <span className="wa-badge">Sold out</span>}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--w-ink-muted)', marginTop: 2 }}>
                    {catMap.get(it.category_id) || 'Uncategorized'}
                    {it.description ? ` · ${it.description}` : ''}
                  </div>
                </div>
                <strong style={{ fontSize: 14.5, whiteSpace: 'nowrap' }}>{formatInr(it.price)}</strong>
                {!expired && (
                  <>
                    <label className="wa-switch" title={it.is_available ? 'Available' : 'Sold out'}>
                      <input type="checkbox" checked={Boolean(it.is_available)} onChange={() => toggleAvailable(it)} />
                      <span className="wa-switch-track" />
                    </label>
                    <button
                      type="button"
                      className="wa-btn wa-btn-secondary wa-btn-sm"
                      onClick={() => openEditItem(it)}
                      aria-label="Edit item"
                    >
                      <IconEdit size={14} />
                    </button>
                    <button
                      type="button"
                      className="wa-btn wa-btn-danger-soft wa-btn-sm"
                      onClick={() => deleteItem(it)}
                      aria-label="Delete item"
                    >
                      <IconTrash size={14} />
                    </button>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      {itemModal && (
        <div className="wa-modal-backdrop" onClick={() => setItemModal(null)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>
              {itemModal.mode === 'edit' ? 'Edit menu item' : 'Add menu item'}
            </h2>
            <form onSubmit={saveItem} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Item name</span>
                <input className="wa-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label className="wa-field">
                  <span className="wa-label">Price (₹)</span>
                  <input type="number" className="wa-input" value={price} onChange={(e) => setPrice(e.target.value)} min={0} required />
                </label>
                <label className="wa-field">
                  <span className="wa-label">Points for free item</span>
                  <input type="number" className="wa-input" value={pointsCost} onChange={(e) => setPointsCost(e.target.value)} placeholder="Optional" min={0} />
                </label>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label className="wa-field">
                  <span className="wa-label">Category</span>
                  <select className="wa-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Uncategorized</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="wa-field">
                  <span className="wa-label">Diet tag</span>
                  <select className="wa-select" value={veg} onChange={(e) => setVeg(e.target.value)}>
                    <option value="veg">Veg</option>
                    <option value="nonveg">Non-veg</option>
                    <option value="egg">Egg</option>
                  </select>
                </label>
              </div>
              <label className="wa-field">
                <span className="wa-label">Description (optional)</span>
                <textarea className="wa-textarea" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setItemModal(null)}>Cancel</button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Save item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {catModal && (
        <div className="wa-modal-backdrop" onClick={() => setCatModal(false)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>Create category</h2>
            <form onSubmit={createCategory} style={{ display: 'grid', gap: 12 }}>
              <label className="wa-field">
                <span className="wa-label">Category name</span>
                <input className="wa-input" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="e.g. Hot Beverages" required />
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setCatModal(false)}>Cancel</button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pasteModal && (
        <div className="wa-modal-backdrop" onClick={() => setPasteModal(false)}>
          <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, marginBottom: 6 }}>Paste menu list</h2>
            <p style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginTop: 0 }}>
              Add category headings and one item per line like <code>Cappuccino - 180</code>.
            </p>
            <form onSubmit={importPasteList} style={{ display: 'grid', gap: 12 }}>
              <textarea
                className="wa-textarea"
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Coffee\nEspresso - 120\nCappuccino - 180\n\nSnacks\nVeg Sandwich - 140'}
                required
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setPasteModal(false)}>Cancel</button>
                <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Import items</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MenuScanModal
        open={scanModal}
        onClose={() => setScanModal(false)}
        onImported={refreshMenu}
      />
    </div>
  )
}

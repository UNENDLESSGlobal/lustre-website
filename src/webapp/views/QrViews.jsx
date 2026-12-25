import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ownerSupabase } from '../../lib/ownerSupabase'
import { useWebApp } from '../WebAppContext'
import {
  PUBLIC_BASE_URL,
  extractSocialHandles,
  generateQrDataUrl,
  getShopHandle,
  isTrialExpired,
} from '../helpers'
import {
  IconArrowLeft,
  IconCopy,
  IconDownload,
  IconEdit,
  IconFacebook,
  IconGlobe,
  IconInstagram,
  IconPlus,
  IconPrint,
  IconYoutube,
} from '../icons'

function SocialIcon({ platform }) {
  if (platform === 'instagram') return <IconInstagram />
  if (platform === 'facebook') return <IconFacebook />
  if (platform === 'youtube') return <IconYoutube />
  return <IconGlobe size={13} />
}

function QrCardPreview({ shopName, badge, headline, url, qrDataUrl, socialHandles }) {
  return (
    <div className="wa-qr-card">
      <div className="wa-qr-bar" />
      <div className="wa-qr-body">
        {badge && <span className="wa-qr-badge">{badge}</span>}
        <div className="wa-qr-shop">{shopName}</div>
        <div className="wa-qr-headline">{headline}</div>
        <div className="wa-qr-frame">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={`QR for ${url}`} width={196} height={196} style={{ display: 'block', width: 196, height: 196 }} />
          ) : (
            <div style={{ width: 196, height: 196 }} className="wa-skel" />
          )}
        </div>
        {socialHandles.length > 0 && (
          <div className="wa-qr-socials">
            {socialHandles.map((s) => (
              <span key={`${s.platform}-${s.handle}`} className="wa-qr-social-item">
                <span style={{ color: '#0b6b5d', display: 'inline-flex' }}>
                  <SocialIcon platform={s.platform} />
                </span>
                {s.handle}
              </span>
            ))}
          </div>
        )}
        <div className="wa-qr-url">{url.replace(/^https:\/\//, '')}</div>
        <div className="wa-qr-footer">
          <div className="wa-qr-footer-brand">
            <img src="/images/lustre-logo.png" alt="Lustre" />
            Powered by Lustre
          </div>
          <div className="wa-qr-footer-url">connectlustre.pages.dev</div>
        </div>
      </div>
    </div>
  )
}

export function QrPosterView() {
  const navigate = useNavigate()
  const { shop, website, showToast } = useWebApp()
  const [purpose, setPurpose] = useState('rewards') // menu | rewards | website
  const [qrUrlData, setQrUrlData] = useState('')
  const handle = getShopHandle(shop)

  const targetUrl = useMemo(() => {
    if (!handle) return ''
    if (purpose === 'menu') return `${PUBLIC_BASE_URL}/${handle}/menu`
    if (purpose === 'website') return `${PUBLIC_BASE_URL}/${handle}`
    return `${PUBLIC_BASE_URL}/${handle}/join`
  }, [handle, purpose])

  const badge = purpose === 'menu' ? 'MENU' : purpose === 'website' ? 'WEBSITE' : 'REWARDS'
  const headline =
    purpose === 'menu'
      ? 'Scan to view menu & order'
      : purpose === 'website'
        ? 'Scan to visit our website'
        : 'Scan to join & earn rewards'
  const socialHandles = useMemo(() => extractSocialHandles(shop, website), [shop, website])

  useEffect(() => {
    if (!targetUrl) return
    let active = true
    generateQrDataUrl(targetUrl, 480).then((d) => {
      if (active) setQrUrlData(d)
    })
    return () => {
      active = false
    }
  }, [targetUrl])

  function copyLink() {
    navigator.clipboard?.writeText(targetUrl)
    showToast('Link copied!', 'success')
  }

  function downloadQr() {
    if (!qrUrlData) return
    const a = document.createElement('a')
    a.href = qrUrlData
    a.download = `${handle}-${purpose}-qr.png`
    a.click()
  }

  return (
    <div>
      <div className="wa-no-print">
        <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
          <IconArrowLeft size={15} /> Back to Home
        </button>
        <div className="wa-page-header">
          <div>
            <h1 className="wa-page-title">Show QR</h1>
            <div className="wa-page-subtitle">
              Menu QR has no table number · Rewards opens customer profile · Website opens your shop page
            </div>
          </div>
        </div>

        <div className="wa-tabs" style={{ marginBottom: 20 }}>
          {[
            ['menu', 'Menu'],
            ['rewards', 'Rewards'],
            ['website', 'Website'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`wa-tab ${purpose === k ? 'is-active' : ''}`}
              onClick={() => setPurpose(k)}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
          <QrCardPreview
            shopName={shop?.name || 'My Shop'}
            badge={badge}
            headline={headline}
            url={targetUrl}
            qrDataUrl={qrUrlData}
            socialHandles={socialHandles}
          />
          <div style={{ display: 'grid', gap: 10, minWidth: 220 }}>
            <button type="button" className="wa-btn wa-btn-primary" onClick={() => window.print()}>
              <IconPrint /> Print QR poster
            </button>
            <button type="button" className="wa-btn wa-btn-secondary" onClick={downloadQr}>
              <IconDownload /> Download QR PNG
            </button>
            <button type="button" className="wa-btn wa-btn-tonal" onClick={copyLink}>
              <IconCopy /> Copy link
            </button>
          </div>
        </div>
      </div>

      {/* Print view */}
      <div className="wa-print-only">
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '20mm' }}>
          <QrCardPreview
            shopName={shop?.name || 'My Shop'}
            badge={badge}
            headline={headline}
            url={targetUrl}
            qrDataUrl={qrUrlData}
            socialHandles={socialHandles}
          />
        </div>
      </div>
    </div>
  )
}

export function TableQrView() {
  const navigate = useNavigate()
  const { shop, website, tables, refreshTables, showToast } = useWebApp()
  const [count, setCount] = useState('5')
  const [busy, setBusy] = useState(false)
  const [qrMap, setQrMap] = useState({})
  const [addOpen, setAddOpen] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameLabel, setRenameLabel] = useState('')
  const [previewTable, setPreviewTable] = useState(null)
  const expired = isTrialExpired(shop)
  const handle = getShopHandle(shop)
  const socialHandles = useMemo(() => extractSocialHandles(shop, website), [shop, website])

  useEffect(() => {
    if (!handle || tables.length === 0) return
    let active = true
    Promise.all(
      tables.map(async (t) => [
        t.id,
        await generateQrDataUrl(`${PUBLIC_BASE_URL}/${handle}/t/${t.token}`, 360),
      ]),
    ).then((pairs) => {
      if (active) setQrMap(Object.fromEntries(pairs))
    })
    return () => {
      active = false
    }
  }, [tables, handle])

  async function generateTables(e) {
    e.preventDefault()
    const n = Math.trunc(Number(count) || 0)
    if (n < 1 || n > 100) {
      showToast('Enter a number between 1 and 100.', 'error')
      return
    }
    setBusy(true)
    try {
      const { error } = await ownerSupabase.rpc('ensure_shop_tables', {
        p_shop_id: shop.id,
        p_target_count: n,
      })
      if (error) throw error
      await refreshTables()
      showToast('Table QR codes ready.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not generate tables.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function addTable(e) {
    e.preventDefault()
    if (!newLabel.trim()) return
    setBusy(true)
    try {
      const nextSort = tables.length === 0 ? 1 : Math.max(...tables.map((t) => t.sort_order || 0)) + 1
      const { error } = await ownerSupabase.from('shop_tables').insert({
        shop_id: shop.id,
        label: newLabel.trim(),
        table_number: nextSort,
        sort_order: nextSort,
        enabled: true,
      })
      if (error) throw error
      setNewLabel('')
      setAddOpen(false)
      await refreshTables()
      showToast('Table added.', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not add table.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function renameTable(e) {
    e.preventDefault()
    if (!renameTarget || !renameLabel.trim()) return
    setBusy(true)
    try {
      const { error } = await ownerSupabase
        .from('shop_tables')
        .update({ label: renameLabel.trim() })
        .eq('id', renameTarget.id)
      if (error) throw error
      setRenameTarget(null)
      await refreshTables()
      showToast('Table renamed. Printed QR keeps working!', 'success')
    } catch (err) {
      showToast(err?.message || 'Could not rename table.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function toggleTable(t) {
    const { error } = await ownerSupabase
      .from('shop_tables')
      .update({ enabled: !t.enabled })
      .eq('id', t.id)
    if (error) showToast(error.message, 'error')
    else refreshTables()
  }

  const activeTables = tables.filter((t) => t.enabled)

  function renderTentFace(t, isBack) {
    const url = `${PUBLIC_BASE_URL}/${handle}/t/${t.token}`
    return (
      <div className={`wa-tent-face ${isBack ? 'is-back' : ''}`}>
        <div className="wa-tent-bar" />
        <div className="wa-tent-inner">
          <div>
            <div
              style={{
                display: 'inline-block',
                background: '#0b6b5d',
                color: '#fff',
                borderRadius: '999px',
                padding: '1.5mm 5mm',
                fontSize: '12.5pt',
                fontWeight: 700,
                letterSpacing: '0.8pt',
                textTransform: 'uppercase',
                marginBottom: '2.5mm',
              }}
            >
              {t.label}
            </div>
            <div style={{ fontFamily: 'Onest, sans-serif', fontSize: '15pt', fontWeight: 700, color: '#14201e', lineHeight: 1.15 }}>
              {shop?.name}
            </div>
            <div style={{ fontSize: '9.8pt', fontWeight: 700, color: '#0b6b5d', marginTop: '1mm' }}>
              Scan to view menu &amp; order
            </div>
          </div>

          <div style={{ padding: '2.2mm', border: '0.3mm solid #dce3df', borderRadius: '3mm', background: '#fff' }}>
            {qrMap[t.id] && (
              <img src={qrMap[t.id]} alt={t.label} style={{ width: '48mm', height: '48mm', display: 'block' }} />
            )}
          </div>

          <div style={{ width: '100%' }}>
            {socialHandles.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '3mm', fontSize: '7.2pt', fontWeight: 700, color: '#14201e', marginBottom: '1.4mm' }}>
                {socialHandles.map((s) => (
                  <span key={`${s.platform}-${s.handle}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '1mm' }}>
                    <span style={{ color: '#0b6b5d', display: 'inline-flex' }}>
                      <SocialIcon platform={s.platform} />
                    </span>
                    {s.handle}
                  </span>
                ))}
              </div>
            )}
            <div style={{ fontSize: '6.6pt', color: '#5a6965', marginBottom: '1.6mm' }}>
              {url.replace(/^https:\/\//, '')}
            </div>
            <div style={{ borderTop: '0.25mm solid #dce3df', paddingTop: '1.5mm' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '1.5mm', fontSize: '7.2pt', fontWeight: 700, color: '#14201e' }}>
                <img src="/images/lustre-logo.png" alt="Lustre" style={{ width: '3.6mm', height: '3.6mm', borderRadius: '0.8mm' }} />
                Powered by Lustre
              </div>
              <div style={{ fontSize: '6.4pt', fontWeight: 700, color: '#0b6b5d' }}>
                connectlustre.pages.dev
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="wa-no-print">
        <button type="button" className="wa-back-btn" style={{ marginBottom: 14 }} onClick={() => navigate('/app')}>
          <IconArrowLeft size={15} /> Back to Home
        </button>
        <div className="wa-page-header">
          <div>
            <h1 className="wa-page-title">Table QR codes</h1>
            <div className="wa-page-subtitle">
              Adding or renaming tables never changes existing QR codes
            </div>
          </div>
        </div>

        <div className="wa-card" style={{ marginBottom: 14 }}>
          <form onSubmit={generateTables} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <label className="wa-field" style={{ flex: '1 1 200px', maxWidth: 260 }}>
              <span className="wa-label">Number of tables</span>
              <input
                type="number"
                className="wa-input"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                min={1}
                max={100}
                readOnly={expired}
              />
            </label>
            <button type="submit" className="wa-btn wa-btn-primary" disabled={busy || expired}>
              Generate
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <button
            type="button"
            className="wa-btn wa-btn-primary"
            disabled={expired || activeTables.length === 0}
            onClick={() => window.print()}
          >
            <IconPrint /> Print ({activeTables.length})
          </button>
          <button
            type="button"
            className="wa-btn wa-btn-secondary"
            disabled={expired || busy}
            onClick={() => setAddOpen(true)}
          >
            <IconPlus /> Add table
          </button>
        </div>

        {tables.length === 0 ? (
          <div className="wa-card wa-empty">
            <div className="wa-empty-title">No tables yet</div>
            <div className="wa-empty-sub">Enter the number of tables above and click Generate.</div>
          </div>
        ) : (
          <div className="wa-grid-2">
            {tables.map((t) => (
              <div
                key={t.id}
                className="wa-card"
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, cursor: 'pointer' }}
                onClick={() => setPreviewTable(t)}
              >
                <div style={{ padding: 4, background: '#fff', borderRadius: 8, border: '1px solid var(--w-border)', flexShrink: 0 }}>
                  {qrMap[t.id] ? (
                    <img src={qrMap[t.id]} alt={t.label} width={52} height={52} style={{ display: 'block', width: 52, height: 52 }} />
                  ) : (
                    <div style={{ width: 52, height: 52 }} className="wa-skel" />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong>{t.label}</strong>
                    <span className={`wa-badge ${t.enabled ? 'wa-badge-emerald' : ''}`}>
                      {t.enabled ? 'On' : 'Off'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--w-ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    /{handle}/t/{t.token}
                  </div>
                </div>
                {!expired && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="wa-btn wa-btn-secondary wa-btn-sm"
                      onClick={() => {
                        setRenameTarget(t)
                        setRenameLabel(t.label)
                      }}
                      aria-label="Rename table"
                    >
                      <IconEdit size={14} />
                    </button>
                    <label className="wa-switch">
                      <input type="checkbox" checked={Boolean(t.enabled)} onChange={() => toggleTable(t)} />
                      <span className="wa-switch-track" />
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {addOpen && (
          <div className="wa-modal-backdrop" onClick={() => setAddOpen(false)}>
            <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
              <h2 style={{ fontSize: 18, marginBottom: 12 }}>Add table</h2>
              <form onSubmit={addTable} style={{ display: 'grid', gap: 12 }}>
                <label className="wa-field">
                  <span className="wa-label">Table name (e.g. Terrace 2)</span>
                  <input className="wa-input" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} required />
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setAddOpen(false)}>Cancel</button>
                  <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Add</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {renameTarget && (
          <div className="wa-modal-backdrop" onClick={() => setRenameTarget(null)}>
            <div className="wa-modal" onClick={(e) => e.stopPropagation()}>
              <h2 style={{ fontSize: 18, marginBottom: 6 }}>Rename table</h2>
              <p style={{ fontSize: 13, color: 'var(--w-ink-muted)', marginTop: 0 }}>
                The printed QR code keeps working and updates the table name on new orders and WhatsApp messages.
              </p>
              <form onSubmit={renameTable} style={{ display: 'grid', gap: 12 }}>
                <label className="wa-field">
                  <span className="wa-label">Table label</span>
                  <input className="wa-input" value={renameLabel} onChange={(e) => setRenameLabel(e.target.value)} required />
                </label>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="wa-btn wa-btn-secondary" onClick={() => setRenameTarget(null)}>Cancel</button>
                  <button type="submit" className="wa-btn wa-btn-primary" disabled={busy}>Save</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {previewTable && (
          <div className="wa-modal-backdrop" onClick={() => setPreviewTable(null)}>
            <div className="wa-modal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }} onClick={(e) => e.stopPropagation()}>
              <QrCardPreview
                shopName={shop?.name || 'My Shop'}
                badge={previewTable.label}
                headline="Scan to view menu & order"
                url={`${PUBLIC_BASE_URL}/${handle}/t/${previewTable.token}`}
                qrDataUrl={qrMap[previewTable.id]}
                socialHandles={socialHandles}
              />
              <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                <button
                  type="button"
                  className="wa-btn wa-btn-tonal"
                  style={{ flex: 1 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(`${PUBLIC_BASE_URL}/${handle}/t/${previewTable.token}`)
                    showToast('Table link copied!', 'success')
                  }}
                >
                  <IconCopy /> Copy link
                </button>
                <button type="button" className="wa-btn wa-btn-secondary" style={{ flex: 1 }} onClick={() => setPreviewTable(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* A4 multi-page Table Tent print layout */}
      <div className="wa-print-only">
        <div className="wa-tent-grid">
          {activeTables.map((t) => (
            <div key={t.id} className="wa-tent">
              {renderTentFace(t, true)}
              <div className="wa-tent-fold">- - - FOLD HERE - - -</div>
              {renderTentFace(t, false)}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

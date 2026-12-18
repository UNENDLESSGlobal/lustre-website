import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import {
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_DOWNLOAD_PAGE_URL,
  LUSTRE_RELEASE,
} from '../lib/downloadConfig'

export function DownloadExperiencePanel({
  initialArch = 'arm64-v8a',
  mirrorPending = false,
  onClose,
}) {
  const [archId, setArchId] = useState(
    LUSTRE_RELEASE.variants.some((v) => v.id === initialArch)
      ? initialArch
      : 'arm64-v8a',
  )
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copiedSha, setCopiedSha] = useState(false)

  const selected =
    LUSTRE_RELEASE.variants.find((v) => v.id === archId) ??
    LUSTRE_RELEASE.variants[0]

  useEffect(() => {
    let active = true
    const targetUrl =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? `${window.location.origin}/download?arch=${encodeURIComponent(archId)}`
        : `${LUSTRE_DOWNLOAD_PAGE_URL}?arch=${encodeURIComponent(archId)}`
    QRCode.toDataURL(targetUrl, {
      margin: 1,
      width: 176,
      color: { dark: '#080c12', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [archId])

  const copySha = async () => {
    try {
      await navigator.clipboard.writeText(selected.sha256)
      setCopiedSha(true)
      setTimeout(() => setCopiedSha(false), 2000)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          marginBottom: 18,
        }}
      >
        <div>
          <span className="l-eyebrow" style={{ marginBottom: 6 }}>
            <span className="l-eyebrow-plus">+</span> ANDROID RELEASE · V{LUSTRE_RELEASE.version} (BUILD{' '}
            {LUSTRE_RELEASE.buildNumber})
          </span>
          <h2 className="l-h3" style={{ margin: 0 }}>
            Download Lustre for Android
          </h2>
          <p className="l-card-body" style={{ marginTop: 6 }}>
            Signed production APK for shop owners · {LUSTRE_RELEASE.minAndroid} · Package{' '}
            <code style={{ color: '#fff', fontSize: 12 }}>{LUSTRE_RELEASE.packageId}</code>
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download modal"
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(255,255,255,0.05)',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 18,
              flexShrink: 0,
            }}
          >
            ×
          </button>
        )}
      </div>

      {mirrorPending && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 14px',
            borderRadius: 12,
            border: '1px solid rgba(226, 154, 94, 0.4)',
            background: 'rgba(226, 154, 94, 0.1)',
            color: '#f5cfa8',
            fontSize: 13.5,
            lineHeight: 1.5,
          }}
        >
          Release binary hosting for <strong>{selected.filename}</strong> is awaiting final upload.
          You can still download the verified release checksums below or email{' '}
          <a href={`mailto:${LUSTRE_CONTACT_EMAIL}`} style={{ color: '#fff' }}>
            {LUSTRE_CONTACT_EMAIL}
          </a>{' '}
          for direct tester delivery.
        </div>
      )}

      {/* Architecture selector */}
      <div style={{ display: 'grid', gap: 8, marginBottom: 18 }}>
        {LUSTRE_RELEASE.variants.map((variant) => {
          const active = variant.id === selected.id
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => setArchId(variant.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 12,
                border: active
                  ? '1px solid rgba(255, 255, 255, 0.42)'
                  : '1px solid rgba(255, 255, 255, 0.08)',
                background: active ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                color: '#fff',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{variant.label}</div>
                <div style={{ fontSize: 12, color: '#99a0b0', marginTop: 2 }}>
                  {variant.filename}
                </div>
              </div>
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: active ? '#fff' : '#99a0b0',
                  whiteSpace: 'nowrap',
                }}
              >
                {variant.size}
              </span>
            </button>
          )
        })}
      </div>

      {/* Download Actions + QR Handoff */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          gap: 16,
          alignItems: 'center',
          padding: 16,
          borderRadius: 14,
          border: '1px solid rgba(255,255,255,0.08)',
          background: 'rgba(255,255,255,0.03)',
        }}
      >
        <div style={{ display: 'grid', gap: 10 }}>
          <a
            href={selected.downloadPath}
            download={selected.filename}
            className="l-btn l-btn-primary"
            style={{ width: '100%' }}
          >
            Download {selected.shortLabel} APK ({selected.size})
          </a>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={LUSTRE_RELEASE.checksumsFile}
              download="lustre-v1.1.1-checksums.txt"
              className="l-btn l-btn-outline"
              style={{ flex: 1, minHeight: 38, fontSize: 13 }}
            >
              SHA-256 Checksums
            </a>
            <button
              type="button"
              onClick={copySha}
              className="l-btn l-btn-outline"
              style={{ minHeight: 38, fontSize: 13 }}
            >
              {copiedSha ? 'Copied SHA-256' : 'Copy SHA-256'}
            </button>
          </div>
        </div>

        {qrDataUrl && (
          <div style={{ textAlign: 'center' }}>
            <img
              src={qrDataUrl}
              alt="Scan with phone to open Lustre Android download"
              width={104}
              height={104}
              style={{ borderRadius: 10, display: 'block', background: '#fff', padding: 4 }}
            />
            <span style={{ fontSize: 11, color: '#99a0b0', display: 'block', marginTop: 6 }}>
              Scan on Android
            </span>
          </div>
        )}
      </div>

      {/* Quick install steps */}
      <div
        style={{
          marginTop: 16,
          paddingTop: 14,
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'grid',
          gap: 6,
          fontSize: 13,
          color: '#99a0b0',
        }}
      >
        <div>
          <strong style={{ color: '#fff' }}>1.</strong> Tap Download APK on your Android phone (or
          scan the QR code above).
        </div>
        <div>
          <strong style={{ color: '#fff' }}>2.</strong> Open the downloaded file and allow installs
          from your browser if prompted.
        </div>
        <div>
          <strong style={{ color: '#fff' }}>3.</strong> Sign in with Google or Email, claim{' '}
          <code style={{ color: '#fff' }}>uselustre.pages.dev/yourshop</code>, and publish free.
        </div>
      </div>
    </div>
  )
}

export default function DownloadModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="l-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Download Lustre for Android"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="l-modal-card">
        <DownloadExperiencePanel onClose={onClose} />
      </div>
    </div>
  )
}

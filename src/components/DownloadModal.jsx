import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import {
  APK_DOWNLOAD_URL,
  hasApkDownloadUrl,
  LUSTRE_CONTACT_EMAIL,
  LUSTRE_CONTACT_WHATSAPP,
  LUSTRE_CONTACT_WHATSAPP_URL,
  LUSTRE_RELEASE,
} from '../lib/downloadConfig'

export function DownloadExperiencePanel({ onClose }) {
  const available = hasApkDownloadUrl()
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    if (!available) return undefined
    let active = true
    QRCode.toDataURL(APK_DOWNLOAD_URL, {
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
  }, [available])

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
            <span className="l-eyebrow-plus">+</span> ANDROID APP
          </span>
          <h2 className="l-h3" style={{ margin: 0 }}>
            Download Lustre for Android
          </h2>
          <p className="l-card-body" style={{ marginTop: 6 }}>
            {LUSTRE_RELEASE.minAndroid} · Package{' '}
            <code style={{ color: '#fff', fontSize: 12 }}>{LUSTRE_RELEASE.packageId}</code>
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download dialog"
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

      {available ? (
        <div className="l-download-action-box">
          <div style={{ display: 'grid', gap: 10 }}>
            <a
              href={APK_DOWNLOAD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="l-btn l-btn-primary"
              style={{ width: '100%', textAlign: 'center', padding: '10px 16px' }}
            >
              Download app (Android APK)
            </a>
            <p className="l-card-body" style={{ fontSize: 13, margin: 0 }}>
              Open the downloaded file on your Android phone and allow installs from your browser
              if prompted.
            </p>
          </div>
          {qrDataUrl && (
            <div style={{ textAlign: 'center' }}>
              <img
                src={qrDataUrl}
                alt="Scan with your Android phone to download Lustre"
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
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="l-btn l-btn-primary"
            style={{ width: '100%', opacity: 0.65, cursor: 'not-allowed' }}
          >
            Download coming soon
          </button>
          <p className="l-card-body" style={{ margin: 0, fontSize: 14 }}>
            The Android APK download link will be added here soon. In the meantime, contact us on{' '}
            <a
              href={LUSTRE_CONTACT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#fff', textDecoration: 'underline' }}
            >
              WhatsApp ({LUSTRE_CONTACT_WHATSAPP})
            </a>{' '}
            or email{' '}
            <a
              href={`mailto:${LUSTRE_CONTACT_EMAIL}`}
              style={{ color: '#fff', textDecoration: 'underline' }}
            >
              {LUSTRE_CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>
      )}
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

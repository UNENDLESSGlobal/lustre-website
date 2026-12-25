import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Pill-shaped segmented tabs with a GPU-accelerated "flying" highlight capsule
 * that measures the selected tab's real offset & width and glides smoothly
 * using spring physics. Supports arbitrary labels & variable widths.
 */
export function FlyingTabs({ items, value, onChange, className = '', fullWidth = false }) {
  const trackRef = useRef(null)
  const btnRefs = useRef(new Map())
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false })

  const measure = () => {
    const track = trackRef.current
    const el = btnRefs.current.get(value)
    if (!track || !el) return
    setPill({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    })
  }

  useLayoutEffect(() => {
    measure()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items.length])

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !trackRef.current) return
    const ro = new ResizeObserver(() => measure())
    ro.observe(trackRef.current)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <div
      ref={trackRef}
      role="tablist"
      className={`wa-flying-tabs ${fullWidth ? 'is-full' : ''} ${className}`}
    >
      <div
        className="wa-flying-pill"
        aria-hidden="true"
        style={{
          transform: `translate3d(${pill.left}px, 0, 0)`,
          width: pill.width,
          opacity: pill.ready ? 1 : 0,
        }}
      />
      {items.map((item) => {
        const key = typeof item === 'object' ? item.value : item
        const label = typeof item === 'object' ? item.label : item
        const active = value === key
        return (
          <button
            key={key}
            ref={(node) => {
              if (node) btnRefs.current.set(key, node)
              else btnRefs.current.delete(key)
            }}
            type="button"
            role="tab"
            aria-selected={active}
            className={`wa-flying-tab ${active ? 'is-active' : ''}`}
            onClick={() => onChange(key)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Origin-aware sliding popover/dropdown menu that smoothly expands out of the
 * trigger region where it was clicked and collapses back in on close.
 */
export function AnchoredPopover({
  open,
  onClose,
  trigger,
  placement = 'top-left', // 'top-left' | 'bottom-right' | 'bottom-left'
  children,
  className = '',
}) {
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        onClose?.()
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  return (
    <div ref={wrapRef} className={`wa-popover-wrap ${className}`}>
      {trigger}
      <div
        className={`wa-popover is-${placement} ${open ? 'is-open' : ''}`}
        aria-hidden={!open}
      >
        {children}
      </div>
    </div>
  )
}

/**
 * Viewport-centered modal rendered into #wa-modal-root (outside any transformed
 * route container) so `position: fixed` always centers reliably over the viewport.
 */
export function PortalModal({ open = true, onClose, maxWidth = 520, style, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null
  const target = document.getElementById('wa-modal-root') || document.body
  return createPortal(
    <div className="wa-modal-backdrop" onClick={onClose}>
      <div
        className="wa-modal"
        style={{ maxWidth, ...style }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>,
    target,
  )
}

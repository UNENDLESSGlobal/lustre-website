export default function LoadingState({ message = 'Loading...', fullScreen = true }) {
  return (
    <div
      className={fullScreen ? 'lustre-status-shell' : 'lustre-inline-loading'}
      role="status"
      aria-live="polite"
    >
      <div className="lustre-loading-card">
        <div className="lustre-spinner" aria-hidden="true" />
        <span>{message}</span>
      </div>
    </div>
  )
}

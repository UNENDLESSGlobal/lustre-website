import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    // Keep visible diagnostics in console for debugging
    console.error('Lustre UI ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return typeof this.props.fallback === 'function'
          ? this.props.fallback(this.state.error)
          : this.props.fallback
      }

      const message =
        this.state.error?.message || 'An unexpected error occurred while rendering this page.'

      return (
        <div className="lustre-status-shell">
          <div className="lustre-status-card" role="alert">
            <span className="lustre-status-pill">Something went wrong</span>
            <h1>We hit a snag loading Lustre</h1>
            <p className="lustre-status-muted">{message}</p>
            <div className="lustre-status-actions">
              <button
                type="button"
                className="lustre-btn"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
              <a className="lustre-btn lustre-btn-secondary" href="/">
                Go to home
              </a>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

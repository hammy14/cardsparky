import React from 'react'

/**
 * Generic error boundary. Wrap around a page/section so a render error in one
 * area doesn't blank out the whole app. Shows a friendly fallback with a
 * "Try again" button that resets the boundary, plus a Reload option.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    // Log for debugging; hook up to a reporting service later if desired.
    console.error('ErrorBoundary caught an error:', error, info)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            margin: '2rem auto',
            maxWidth: 520,
            textAlign: 'center',
            padding: '2rem',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            background: 'var(--card)',
          }}
        >
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>⚠️</div>
          <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem' }}>Something went wrong</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '0 0 1rem' }}>
            This section hit an unexpected error. Your data is safe — you can try again.
          </p>
          {this.state.error?.message && (
            <pre style={{
              textAlign: 'left', fontSize: '0.72rem', color: 'var(--red)',
              background: 'rgba(229,62,62,0.06)', padding: '0.5rem 0.75rem',
              borderRadius: 6, overflow: 'auto', marginBottom: '1rem',
            }}>{this.state.error.message}</pre>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button className="btn-primary" onClick={this.handleReset}>Try again</button>
            <button className="btn-cancel" onClick={() => window.location.reload()}>Reload page</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

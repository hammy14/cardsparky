import { useState, useEffect } from 'react'
import { API } from '../config/api'

/**
 * Alerts Panel Component
 * Task 1604: Price Spike/Drop Alerts
 * Displays price spike/drop alerts for the user's cards
 */
export default function AlertsPanel({ owner, onAlertDismiss }) {
  const [alerts, setAlerts] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all') // all, spike, drop, high

  useEffect(() => {
    fetchAlerts()
    // Refresh alerts every 5 minutes
    const interval = setInterval(fetchAlerts, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [owner])

  async function fetchAlerts() {
    setLoading(true)
    setError(null)
    
    try {
      const response = await fetch(`${API.BASE}/api/mycards/alerts`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch alerts')
      }

      setAlerts(data.alerts || [])
      setStats(data.stats || {})
    } catch (err) {
      console.error('Error fetching alerts:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function dismissAlert(alertId) {
    try {
      const response = await fetch(`${API.BASE}/api/mycards/alerts/${alertId}/dismiss`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner })
      })

      if (response.ok) {
        setAlerts(alerts.filter(a => a.ID !== alertId))
        onAlertDismiss?.(alertId)
      }
    } catch (err) {
      console.error('Error dismissing alert:', err)
    }
  }

  function getAlertColor(severity) {
    switch (severity) {
      case 'high':
        return 'var(--red)'
      case 'medium':
        return 'var(--orange)'
      default:
        return 'var(--blue)'
    }
  }

  function getAlertIcon(type) {
    switch (type) {
      case 'spike':
        return '📈'
      case 'drop':
        return '📉'
      default:
        return '⚠️'
    }
  }

  function filterAlerts() {
    if (filter === 'all') return alerts
    if (filter === 'spike') return alerts.filter(a => a.AlertType === 'spike')
    if (filter === 'drop') return alerts.filter(a => a.AlertType === 'drop')
    if (filter === 'high') return alerts.filter(a => a.Severity === 'high')
    return alerts
  }

  const filteredAlerts = filterAlerts()

  return (
    <div style={{
      padding: '1rem',
      background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      marginBottom: '1rem'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem'
      }}>
        <div>
          <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1rem', fontWeight: 600, color: 'var(--text)' }}>
            🔔 Price Alerts
          </h3>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Monitor price spikes and drops on your cards
          </p>
        </div>
        <button
          onClick={fetchAlerts}
          disabled={loading}
          style={{
            padding: '0.5rem 1rem',
            background: 'var(--blue)',
            color: 'white',
            border: 'none',
            borderRadius: 'var(--radius)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1
          }}
        >
          {loading ? '⏳' : '🔄'} Refresh
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem'
        }}>
          <div style={{
            padding: '0.5rem',
            background: 'rgba(2,113,235,0.1)',
            border: '1px solid rgba(2,113,235,0.2)',
            borderRadius: 'var(--radius)',
            textAlign: 'center',
            fontSize: '0.8rem'
          }}>
            <div style={{ fontWeight: 600, color: 'var(--blue)' }}>
              {stats.active_alerts || 0}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
              Active
            </div>
          </div>
          <div style={{
            padding: '0.5rem',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 'var(--radius)',
            textAlign: 'center',
            fontSize: '0.8rem'
          }}>
            <div style={{ fontWeight: 600, color: 'var(--red)' }}>
              {stats.high_severity || 0}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
              High Severity
            </div>
          </div>
          <div style={{
            padding: '0.5rem',
            background: 'rgba(16,185,129,0.1)',
            border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 'var(--radius)',
            textAlign: 'center',
            fontSize: '0.8rem'
          }}>
            <div style={{ fontWeight: 600, color: 'var(--green)' }}>
              {stats.spike_alerts || 0}
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
              Spikes
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        marginBottom: '1rem',
        flexWrap: 'wrap'
      }}>
        {['all', 'spike', 'drop', 'high'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '0.4rem 0.8rem',
              background: filter === f ? 'var(--blue)' : 'var(--gray-100)',
              color: filter === f ? 'white' : 'var(--text)',
              border: 'none',
              borderRadius: 'var(--radius)',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'capitalize'
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {loading && (
        <div style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.85rem',
          padding: '1rem'
        }}>
          ⏳ Loading alerts...
        </div>
      )}

      {/* Error State */}
      {error && (
        <div style={{
          padding: '0.75rem',
          background: 'rgba(229,62,62,0.1)',
          border: '1px solid rgba(229,62,62,0.3)',
          borderRadius: 'var(--radius)',
          fontSize: '0.8rem',
          color: 'var(--red)',
          marginBottom: '1rem'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Alerts List */}
      {!loading && filteredAlerts.length > 0 && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          {filteredAlerts.map(alert => (
            <div
              key={alert.ID}
              style={{
                padding: '0.75rem',
                background: 'var(--gray-50)',
                border: `1px solid ${getAlertColor(alert.Severity)}`,
                borderLeft: `4px solid ${getAlertColor(alert.Severity)}`,
                borderRadius: 'var(--radius)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'start',
                fontSize: '0.8rem'
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: '0.25rem',
                  fontWeight: 600,
                  color: 'var(--text)'
                }}>
                  <span>{getAlertIcon(alert.AlertType)}</span>
                  <span>{alert.Name} #{alert.Number}</span>
                  <span style={{
                    fontSize: '0.7rem',
                    color: getAlertColor(alert.Severity),
                    fontWeight: 700
                  }}>
                    {alert.PercentChange > 0 ? '+' : ''}{alert.PercentChange}%
                  </span>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {alert.Message}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '0.25rem' }}>
                  {new Date(alert.CreatedAt).toLocaleString()}
                </div>
              </div>
              <button
                onClick={() => dismissAlert(alert.ID)}
                style={{
                  padding: '0.3rem 0.6rem',
                  background: 'none',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  marginLeft: '0.5rem',
                  whiteSpace: 'nowrap'
                }}
              >
                Dismiss
              </button>
            </div>
          ))}
        </div>
      )}

      {/* No Alerts */}
      {!loading && filteredAlerts.length === 0 && (
        <div style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.85rem',
          padding: '1rem'
        }}>
          ✓ No alerts for this filter
        </div>
      )}
    </div>
  )
}

import useCountUp from '../hooks/useCountUp'
import Sparkline from './Sparkline'

export function SkeletonKpis({ count = 4 }) {
  return (
    <div className="skeleton-kpi-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton skeleton-kpi" />
      ))}
    </div>
  )
}

export function SkeletonTable({ rows = 8, cols = 4 }) {
  const widths = ['40%', '20%', '25%', '15%', '30%', '22%', '18%', '28%']
  return (
    <div className="skeleton-table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton-row">
          {Array.from({ length: cols }).map((_, j) => (
            <div
              key={j}
              className="skeleton skeleton-cell"
              style={{ flex: j === 0 ? 2 : 1, opacity: 1 - i * 0.07, width: widths[(i + j) % widths.length] }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// Animated KPI card — counts up when value changes.
// Supports an icon chip, subtitle, signed money formatting, a trend line,
// an optional sparkline, and click-to-filter behaviour.
export function AnimatedKpiCard({
  label, rawValue, prefix = '', suffix = '', accent, isFloat = false,
  sparkline, icon, subtitle, signed = false, trend, hero = false,
  onClick, active = false,
}) {
  const counted = useCountUp(isFloat ? Math.round(rawValue) : rawValue)

  let display
  if (isFloat) {
    const money = '$' + Math.abs(Number(rawValue)).toLocaleString(undefined, { maximumFractionDigits: 0 })
    display = signed ? (Number(rawValue) >= 0 ? '+' : '−') + money : (Number(rawValue) < 0 ? '−' + money : money)
  } else {
    display = suffix ? `${counted}${suffix}` : counted.toLocaleString()
  }
  display = prefix + display

  const clickable = typeof onClick === 'function'
  const cls = ['kpi-card', hero && 'kpi-card--hero', clickable && 'kpi-card--clickable', active && 'kpi-card--active']
    .filter(Boolean).join(' ')

  return (
    <div
      className={cls}
      onClick={onClick}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick() } }) : undefined}
      title={clickable ? `Filter by ${label}` : undefined}
    >
      <div className="kpi-accent" style={{ background: accent }} />
      <div className="kpi-content" style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          {icon && (
            <span
              className="kpi-icon"
              aria-hidden="true"
              style={{ background: `color-mix(in srgb, ${accent} 16%, transparent)`, color: accent }}
            >{icon}</span>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.4rem' }}>
              <span className="kpi-value">{display}</span>
              {sparkline && <Sparkline values={sparkline} color={accent} />}
            </div>
            <span className="kpi-label">{label}</span>
            {subtitle && <span className="kpi-subtitle">{subtitle}</span>}
          </div>
        </div>
        {trend && (
          <span className="kpi-trend" style={{ color: trend.positive ? 'var(--green)' : 'var(--red)' }}>
            {trend.positive ? '▲' : '▼'} {trend.text}
          </span>
        )}
      </div>
    </div>
  )
}

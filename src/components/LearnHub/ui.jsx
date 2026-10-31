// Shared Learn Hub UI primitives: Callout, DifficultyBadge, ReadTimePill.
// All colors use CSS variables so they work in light and dark themes.

const CALLOUT_STYLES = {
  tip:     { icon: '💡', color: 'var(--green)',  bg: 'rgba(3,194,82,0.08)' },
  note:    { icon: 'ℹ️', color: 'var(--blue)',   bg: 'rgba(2,113,235,0.08)' },
  warning: { icon: '⚠️', color: 'var(--orange)', bg: 'rgba(255,152,0,0.10)' },
  danger:  { icon: '🚫', color: 'var(--red)',    bg: 'rgba(229,62,62,0.10)' },
}

export function Callout({ type = 'note', title, children }) {
  const s = CALLOUT_STYLES[type] || CALLOUT_STYLES.note
  return (
    <div role="note" style={{ display: 'flex', gap: '0.6rem', padding: '0.75rem 1rem', background: s.bg, border: `1px solid ${s.color}`, borderRadius: 'var(--radius)', margin: '1rem 0' }}>
      <span aria-hidden="true" style={{ fontSize: '1.1rem', lineHeight: 1.3 }}>{s.icon}</span>
      <div style={{ fontSize: '0.9rem' }}>
        {title && <div style={{ fontWeight: 700, color: s.color, marginBottom: '0.2rem' }}>{title}</div>}
        <div style={{ color: 'var(--text)' }}>{children}</div>
      </div>
    </div>
  )
}

const LEVEL_COLOR = { Beginner: 'var(--green)', Intermediate: 'var(--orange)', Expert: 'var(--purple)' }

export function DifficultyBadge({ level }) {
  if (!level || level === 'All') return null
  const color = LEVEL_COLOR[level] || 'var(--blue)'
  return (
    <span style={{
      display: 'inline-block', padding: '0.12rem 0.5rem', borderRadius: '999px',
      fontSize: '0.62rem', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase',
      color, background: `color-mix(in srgb, ${color} 14%, transparent)`,
      border: `1px solid color-mix(in srgb, ${color} 35%, transparent)`, whiteSpace: 'nowrap', lineHeight: 1.4,
    }}>{level}</span>
  )
}

export function ReadTimePill({ minutes }) {
  if (!minutes) return null
  return <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>⏱ {minutes} min read</span>
}

export default { Callout, DifficultyBadge, ReadTimePill }

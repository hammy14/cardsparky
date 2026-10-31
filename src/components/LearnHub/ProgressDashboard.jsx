import { PageHeader } from '../MainLayout'
import { getStats, getBadges } from './learnProgress'

export default function ProgressDashboard({ navigateToSection } = {}) {
  const stats = getStats()
  const badges = getBadges()
  const earned = badges.filter(b => b.earned).length

  return (
    <div>
      <PageHeader title="🎖️ My Achievements" subtitle="Your learning progress, streaks, and badges." />

      {/* Stats */}
      <div className="kpi-grid" style={{ marginBottom: '1.5rem' }}>
        {[
          { label: 'Level', value: stats.level, accent: 'var(--purple)' },
          { label: 'Points', value: stats.points, accent: 'var(--blue)' },
          { label: 'Lessons done', value: stats.completed, accent: 'var(--green)' },
          { label: 'Day streak', value: `🔥 ${stats.streak}`, accent: 'var(--orange)' },
          { label: 'Badges', value: `${earned}/${badges.length}`, accent: 'var(--blue)' },
        ].map(k => (
          <div key={k.label} className="kpi-card" style={{ position: 'relative' }}>
            <div className="kpi-accent" style={{ background: k.accent }} />
            <div className="kpi-content">
              <span className="kpi-value">{k.value}</span>
              <span className="kpi-label">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Level progress */}
      <div className="opp-section" style={{ marginBottom: '1.5rem', padding: '1rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
          <span>Level {stats.level}</span>
          <span>{stats.toNext} more {stats.toNext === 1 ? 'lesson' : 'lessons'} to level {stats.level + 1}</span>
        </div>
        <div style={{ height: 10, background: 'var(--gray-200)', borderRadius: 5, overflow: 'hidden' }}>
          <div style={{ width: `${stats.levelPct}%`, height: '100%', background: 'var(--purple)', transition: 'width 0.4s' }} />
        </div>
        {stats.completed === 0 && (
          <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Complete lessons in a <button onClick={() => navigateToSection && navigateToSection('learning-paths')} style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', padding: 0, fontWeight: 600 }}>Learning Path</button> to earn points and badges.
          </div>
        )}
      </div>

      {/* Badges */}
      <div className="opp-section">
        <div className="opp-header"><h3>Badges</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '0.75rem', padding: '1rem 1.5rem' }}>
          {badges.map(b => (
            <div key={b.id} title={b.desc}
              style={{ textAlign: 'center', padding: '1rem 0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', opacity: b.earned ? 1 : 0.45, background: b.earned ? 'rgba(3,194,82,0.06)' : 'var(--card)' }}>
              <div style={{ fontSize: '2rem' }}>{b.earned ? b.icon : '🔒'}</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', marginTop: '0.3rem' }}>{b.name}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{b.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

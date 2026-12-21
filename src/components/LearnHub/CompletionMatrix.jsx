import { useEffect, useState } from 'react'
import { PageHeader } from '../MainLayout'
import { getCompleted } from './learnProgress'

// A clickable grid of every Learn Hub section, grouped by category, showing
// which are complete. Categories are passed in from the shell (avoids a
// circular import with the registry). Click a cell to open that section.
export default function CompletionMatrix({ categoriesWithSections = [], navigateToSection } = {}) {
  const [completed, setCompleted] = useState(() => new Set(getCompleted()))

  // Re-read when progress changes elsewhere (mark-on-read, path toggles, sync).
  useEffect(() => {
    const refresh = () => setCompleted(new Set(getCompleted()))
    window.addEventListener('cs-learn-progress', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cs-learn-progress', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const all = categoriesWithSections.flatMap(c => c.sections)
  const doneCount = all.filter(s => completed.has(s.key)).length
  const pct = all.length ? Math.round((doneCount / all.length) * 100) : 0

  return (
    <div>
      <PageHeader title="🧮 Progress Matrix" subtitle="Everything in the Learn Hub and what you've completed. Click any item to open it." />

      <div style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
          <span>{doneCount} of {all.length} complete</span><span>{pct}%</span>
        </div>
        <div style={{ height: 10, background: 'var(--gray-200)', borderRadius: 5, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? 'var(--green)' : 'var(--blue)', transition: 'width 0.4s' }} />
        </div>
      </div>

      {categoriesWithSections.map(cat => {
        const done = cat.sections.filter(s => completed.has(s.key)).length
        return (
          <div key={cat.key} className="opp-section" style={{ marginBottom: '1.25rem' }}>
            <div className="opp-header">
              <h3>{cat.icon} {cat.label}</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{done}/{cat.sections.length}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.6rem', padding: '1rem 1.5rem' }}>
              {cat.sections.map(s => {
                const isDone = completed.has(s.key)
                return (
                  <button key={s.key} onClick={() => navigateToSection && navigateToSection(s.key)}
                    title={isDone ? 'Completed — open' : 'Not started — open'}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.6rem', textAlign: 'left', cursor: 'pointer',
                      padding: '0.6rem 0.8rem', borderRadius: 'var(--radius)',
                      border: `1px solid ${isDone ? 'var(--green)' : 'var(--border)'}`,
                      background: isDone ? 'rgba(16,185,129,0.07)' : 'var(--card)',
                    }}>
                    <span style={{
                      width: 22, height: 22, borderRadius: '50%', flexShrink: 0, fontSize: '0.75rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: isDone ? 'var(--green)' : 'transparent', color: isDone ? '#fff' : 'var(--text-muted)',
                      border: isDone ? 'none' : '2px solid var(--border)',
                    }}>{isDone ? '✓' : ''}</span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

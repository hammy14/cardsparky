import { useState, useEffect } from 'react'
import { PageHeader } from '../MainLayout'
import { getCompleted, markComplete, unmarkComplete } from './learnProgress'

// Ordered learning journeys. Steps reference registry section keys.
// Titles are inlined to avoid importing learnRegistry (prevents a circular import).
const PATHS = [
  {
    key: 'beginner-expert', icon: '🚀', title: 'Beginner → Expert',
    description: 'The full journey from your first card to advanced strategy.',
    steps: [
      { key: 'collecting-101', title: 'Card Collecting 101' },
      { key: 'beginner-roadmap', title: 'Beginner Roadmap' },
      { key: 'track-cardsparky', title: 'Track Your Cards with CardSparky' },
      { key: 'grading-hub', title: 'Grading Hub' },
      { key: 'pricing-tutorial', title: 'How to Price a Card' },
      { key: 'buying-checklist', title: 'Buying Checklist' },
      { key: 'flipping-hub', title: 'Flipping Hub' },
      { key: 'investment-goals', title: 'Investment Goals' },
    ],
  },
  {
    key: 'collector', icon: '🃏', title: 'Collector Track',
    description: 'Build and care for a collection you love.',
    steps: [
      { key: 'collecting-101', title: 'Card Collecting 101' },
      { key: 'niche-selection', title: 'Choosing Your Niche' },
      { key: 'product-guide', title: 'Product Guide by Sport' },
      { key: 'grading-hub', title: 'Grading Hub' },
      { key: 'care-storage', title: 'Care & Storage' },
      { key: 'glossary', title: 'Card Glossary' },
    ],
  },
  {
    key: 'flipper', icon: '💰', title: 'Flipper / Seller Track',
    description: 'Turn cards into profit — side hustle to full time.',
    steps: [
      { key: 'pricing-tutorial', title: 'How to Price a Card' },
      { key: 'marketplace-guide', title: 'Marketplace Guide' },
      { key: 'flipping-hub', title: 'Flipping Hub' },
      { key: 'roi-calculator', title: 'ROI Calculator' },
      { key: 'timing-guide', title: 'Timing the Market' },
      { key: 'selling-strategy', title: 'Selling Strategy' },
      { key: 'taxes', title: 'Taxes & Recordkeeping' },
    ],
  },
  {
    key: 'monetization', icon: '💵', title: 'Side-Hustle → Full-Time',
    description: 'Build a card business from extra cash to full income.',
    steps: [
      { key: 'where-to-sell', title: 'Where to Sell Your Cards' },
      { key: 'sell-on-ebay', title: 'Sell on eBay to Make Money' },
      { key: 'flipping-hub', title: 'Flipping Hub' },
      { key: 'roi-calculator', title: 'ROI Calculator' },
      { key: 'monetization-track', title: 'Monetization: Side-Hustle → Full-Time' },
      { key: 'taxes', title: 'Taxes & Recordkeeping' },
    ],
  },
]

export default function LearningPaths({ navigateToSection } = {}) {
  const [completed, setCompleted] = useState(() => new Set(getCompleted()))
  const [openPath, setOpenPath] = useState(null)

  // Reflect progress changed elsewhere (mark-on-read, server sync).
  useEffect(() => {
    const refresh = () => setCompleted(new Set(getCompleted()))
    window.addEventListener('cs-learn-progress', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('cs-learn-progress', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  // Write through the shared store so completions persist server-side too.
  function toggle(key) {
    if (completed.has(key)) unmarkComplete(key); else markComplete(key)
    setCompleted(new Set(getCompleted()))
  }

  const path = PATHS.find(p => p.key === openPath)

  if (path) {
    const doneCount = path.steps.filter(s => completed.has(s.key)).length
    const pct = Math.round((doneCount / path.steps.length) * 100)
    const nextStep = path.steps.find(s => !completed.has(s.key))
    return (
      <div>
        <button onClick={() => setOpenPath(null)} style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', padding: 0, marginBottom: '0.75rem' }}>← All paths</button>
        <PageHeader title={`${path.icon} ${path.title}`} subtitle={path.description} />
        <div style={{ margin: '0 0 1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            <span>{doneCount} of {path.steps.length} complete</span><span>{pct}%</span>
          </div>
          <div style={{ height: 8, background: 'var(--gray-200)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)', transition: 'width 0.4s' }} />
          </div>
          {nextStep && navigateToSection && (
            <button className="btn-save" style={{ marginTop: '0.75rem' }} onClick={() => navigateToSection(nextStep.key)}>
              ▶ Continue: {nextStep.title}
            </button>
          )}
        </div>
        <div className="opp-section">
          <ol style={{ margin: 0, padding: '0.5rem 0', listStyle: 'none' }}>
            {path.steps.map((s, i) => {
              const done = completed.has(s.key)
              return (
                <li key={s.key} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.7rem 1.5rem', borderBottom: '1px solid var(--border)' }}>
                  <button onClick={() => toggle(s.key)} title={done ? 'Mark incomplete' : 'Mark complete'} aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                    style={{ width: 26, height: 26, borderRadius: '50%', border: `2px solid ${done ? 'var(--green)' : 'var(--border)'}`, background: done ? 'var(--green)' : 'transparent', color: 'white', cursor: 'pointer', flexShrink: 0 }}>
                    {done ? '✓' : ''}
                  </button>
                  <span style={{ flexShrink: 0, color: 'var(--text-muted)', fontSize: '0.8rem', width: 20 }}>{i + 1}.</span>
                  <button onClick={() => navigateToSection && navigateToSection(s.key)}
                    style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', textAlign: 'left', fontWeight: 600, flex: 1 }}>
                    {s.title}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="🧭 Learning Paths" subtitle="Follow a guided journey and track your progress." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '1rem' }}>
        {PATHS.map(p => {
          const doneCount = p.steps.filter(s => completed.has(s.key)).length
          const pct = Math.round((doneCount / p.steps.length) * 100)
          return (
            <button key={p.key} onClick={() => setOpenPath(p.key)} className="opp-section"
              style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border)', padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 700 }}>{p.icon} {p.title}</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{p.description}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.steps.length} steps · {pct}% complete</span>
              <div style={{ height: 6, background: 'var(--gray-200)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? 'var(--green)' : 'var(--blue)' }} />
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

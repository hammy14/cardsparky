import { useState } from 'react'
import BeginnerMistakesPage from '../../pages/BeginnerMistakesPage'
import RiskWarningsPage from '../../pages/RiskWarningsPage'

// Consolidates beginner mistakes and investment risk warnings into one place.
const TABS = [
  { key: 'mistakes', label: 'Beginner Mistakes' },
  { key: 'risks', label: 'Risk Warnings' },
]

export default function MistakesRisksHub() {
  const [tab, setTab] = useState('mistakes')
  return (
    <div>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }} aria-label="Mistakes and risks sections">
        {TABS.map(t => (
          <button key={t.key} className={`sub-tab ${tab === t.key ? 'sub-tab-active' : ''}`} onClick={() => setTab(t.key)} aria-current={tab === t.key ? 'page' : undefined}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'mistakes' && <BeginnerMistakesPage />}
      {tab === 'risks' && <RiskWarningsPage />}
    </div>
  )
}

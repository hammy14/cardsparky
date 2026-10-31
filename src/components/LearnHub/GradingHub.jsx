import { useState } from 'react'
import ConditionGuide from '../ConditionGuide'
import ImperfectionGuide from '../ImperfectionGuide'
import Grading101ExpandedPage from '../../pages/Grading101ExpandedPage'
import GradingDistributionPage from '../../pages/GradingDistributionPage'
import GradingCompaniesCompare from './GradingCompaniesCompare'
import { Callout } from './ui'

// Canonical Grading Hub — the single authoritative grading experience.
// Composes the previously-scattered grading content into one set of sub-tabs.
const TABS = [
  { key: 'overview',   label: 'Overview' },
  { key: 'condition',  label: 'Condition Scale' },
  { key: 'compare',    label: 'Compare Companies' },
  { key: 'companies',  label: 'Company Details' },
  { key: 'imperfections', label: 'Imperfections' },
  { key: 'population', label: 'Population & Value' },
]

function Overview() {
  return (
    <div className="opp-section" style={{ padding: '1.25rem 1.5rem', maxWidth: 820 }}>
      <h2 style={{ marginTop: 0 }}>🏅 Card Grading — The Complete Picture</h2>
      <p>Grading is the process of having a third-party company evaluate a card's condition and authenticity, then seal it in a tamper-evident holder ("slab") with a numeric grade. A higher grade can dramatically increase a card's value and liquidity.</p>
      <h3>The 1–10 scale</h3>
      <p>Most graders use a 1–10 scale where 10 = Gem Mint and 1 = Poor. Grades consider four core factors: <strong>centering, corners, edges, and surface</strong>. Some graders (e.g., BGS) also assign subgrades for each factor.</p>
      <h3>Should you grade a card?</h3>
      <Callout type="tip" title="Grade only when the math works">
        Grade when the graded value clearly exceeds the raw value plus grading + shipping cost. High-value, low-population, vintage, and condition-sensitive cards (sharp corners, clean surface) are the best candidates.
      </Callout>
      <p style={{ marginTop: '1rem', color: 'var(--text-muted)' }}>Use the tabs above for the condition scale, a company-by-company comparison, common imperfections that lower grades, and how grade populations affect value.</p>
    </div>
  )
}

export default function GradingHub({ navigateToSection } = {}) {
  const [tab, setTab] = useState('overview')
  return (
    <div>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }} aria-label="Grading Hub sections">
        {TABS.map(t => (
          <button
            key={t.key}
            className={`sub-tab ${tab === t.key ? 'sub-tab-active' : ''}`}
            onClick={() => setTab(t.key)}
            aria-current={tab === t.key ? 'page' : undefined}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'overview' && <Overview />}
      {tab === 'condition' && <ConditionGuide />}
      {tab === 'compare' && <GradingCompaniesCompare />}
      {tab === 'companies' && <Grading101ExpandedPage />}
      {tab === 'imperfections' && <ImperfectionGuide />}
      {tab === 'population' && <GradingDistributionPage />}
    </div>
  )
}

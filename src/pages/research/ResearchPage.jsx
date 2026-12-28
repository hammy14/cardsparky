import { useState } from 'react'
import { sports, categories } from '../../config/sports'
import SportPage from './SportPage'
import SetCatalogSync from './SetCatalogSync'
import SetCardImporter from './SetCardImporter'
import { useUserPrefs } from '../../hooks/useUserPrefs'
import { PageHeader, Breadcrumb } from '../../components/MainLayout'

export default function ResearchPage() {
  const [selectedSport, setSelectedSport] = useState(null)
  const [showSync, setShowSync] = useState(false)
  const [showImporter, setShowImporter] = useState(false)
  // addRecent still fires on select so server-side recent-views tracking is
  // preserved, even though this page no longer renders a Recently Viewed block.
  const { addRecent } = useUserPrefs()

  function handleSelectSport(key) {
    addRecent(key)
    setSelectedSport(key)
  }

  if (showSync) {
    return (
      <div>
        <Breadcrumb crumbs={[
          { label: 'Research', onClick: () => setShowSync(false) },
          { label: 'Set Catalog Sync' },
        ]} />
        <SetCatalogSync onBack={() => setShowSync(false)} />
      </div>
    )
  }

  if (showImporter) {
    return (
      <div>
        <Breadcrumb crumbs={[
          { label: 'Research', onClick: () => setShowImporter(false) },
          { label: 'Set-card Importer' },
        ]} />
        <SetCardImporter onBack={() => setShowImporter(false)} />
      </div>
    )
  }

  if (selectedSport) {
    const sport = sports[selectedSport]
    return (
      <div>
        <Breadcrumb crumbs={[
          { label: 'Research', onClick: () => setSelectedSport(null) },
          { label: sport.label },
        ]} />
        <SportPage sport={sport} onBack={() => setSelectedSport(null)} />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Research"
        subtitle="Browse and update card set data by sport"
        action={<span style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn--secondary btn--sm" onClick={() => setShowImporter(true)}>📥 Set-card Importer</button>
          <button className="btn btn--primary btn--sm" onClick={() => setShowSync(true)}>🔄 Set Catalog Sync</button>
        </span>}
      />

      {Object.entries(categories).map(([category, keys]) => (
        <div key={category} style={{ marginBottom: '1.25rem' }}>
          <h3 style={{ marginBottom: '0.5rem' }}>{category}</h3>
          <div className="research-sport-grid">
            {keys.map(key => <SportCard key={key} sportKey={key} onSelect={handleSelectSport} />)}
          </div>
        </div>
      ))}
    </div>
  )
}

function SportCard({ sportKey, onSelect }) {
  const sport = sports[sportKey]
  return (
    <button
      className="research-sport-card"
      onClick={() => onSelect(sportKey)}
    >
      <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>{sport.icon}</span>
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{sport.label}</span>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{sport.db}</span>
      </span>
    </button>
  )
}

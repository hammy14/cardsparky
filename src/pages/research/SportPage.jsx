import { useState, lazy, Suspense } from 'react'
import { useAuth } from '../../context/AuthContext'
import Summary from './Summary'
import NumbersUpdate from './NumbersUpdate'
import SetEditor from './SetEditor'
import SetCards from './SetCards'
import SetFinder from './SetFinder'
import YearSummary from './YearSummary'
import CardListUpdate from './CardListUpdate'
import BulkUpdate from './BulkUpdate'
// Lazy so the sizeable xlsx library only loads when an admin opens this tab.
const PriceGuideImport = lazy(() => import('./PriceGuideImport'))

const SUB_PAGES = [
  { key: 'summary',    label: 'Summary' },
  { key: 'set-finder', label: 'Set Finder', adminOnly: true },
  { key: 'tcdb',       label: 'TCDB', adminOnly: true },
  { key: 'numbers',    label: 'Numbers Update', adminOnly: true },
  { key: 'set-editor', label: 'Set Editor', adminOnly: true },
  { key: 'set-cards',  label: 'Cards in Set', adminOnly: true },
  { key: 'price-guide', label: 'Price Guide Import', adminOnly: true },
  { key: 'year',       label: 'Year Summary' },
  { key: 'card-list',  label: 'Card List Update', adminOnly: true },
  { key: 'bulk',       label: 'Bulk Update', adminOnly: true },
]

export default function SportPage({ sport, onBack }) {
  const { currentUser } = useAuth()
  const isAdmin = currentUser?.role === 'admin'
  const [activePage, setActivePage] = useState('summary')

  // Filter pages based on user role (Task 1649)
  const availablePages = isAdmin ? SUB_PAGES : SUB_PAGES.filter(p => !p.adminOnly)

  return (
    <div className="page-content">
      <h2>{sport.icon} {sport.label}</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
        Database: {sport.db} · Table: {sport.table}
      </p>
      {!isAdmin && (
        <div style={{ background: 'rgba(2,113,235,0.1)', border: '1px solid rgba(2,113,235,0.3)', borderRadius: '4px', padding: '0.75rem', marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--blue)' }}>
          📊 Standard User View - Data updates restricted to administrators
        </div>
      )}
      <nav className="sub-tabs">
        {onBack && (
          <button className="sub-tab" onClick={onBack}>← Back to Research</button>
        )}
        {availablePages.map(p => (
          <button
            key={p.key}
            className={`sub-tab ${activePage === p.key ? 'sub-tab-active' : ''}`}
            onClick={() => setActivePage(p.key)}
          >
            {p.label}
          </button>
        ))}
      </nav>
      <div style={{ marginTop: '1.5rem' }}>
        {activePage === 'summary'    && <Summary sport={sport} />}
        {activePage === 'set-finder' && isAdmin && <SetFinder sport={sport} />}
        {activePage === 'tcdb'       && isAdmin && <SetFinder sport={sport} variant="tcdb" />}
        {activePage === 'numbers'    && isAdmin && <NumbersUpdate sport={sport} />}
        {activePage === 'set-editor' && isAdmin && <SetEditor sport={sport} />}
        {activePage === 'set-cards'  && isAdmin && <SetCards sport={sport} />}
        {activePage === 'price-guide' && isAdmin && (
          <Suspense fallback={<p style={{ color: 'var(--text-muted)' }}>Loading…</p>}>
            <PriceGuideImport sport={sport} />
          </Suspense>
        )}
        {activePage === 'year'       && <YearSummary sport={sport} />}
        {activePage === 'card-list'  && isAdmin && <CardListUpdate sport={sport} />}
        {activePage === 'bulk'       && isAdmin && <BulkUpdate sport={sport} />}
        {activePage !== 'summary' && activePage !== 'year' && !isAdmin && (
          <div className="opp-empty">
            ⛔ Data updates are restricted to administrators only
          </div>
        )}
      </div>
    </div>
  )
}

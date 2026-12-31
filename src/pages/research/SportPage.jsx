import { useState, useRef, lazy, Suspense } from 'react'
import { useAuth } from '../../context/AuthContext'
import Summary from './Summary'
import NumbersUpdate from './NumbersUpdate'
import SetEditor from './SetEditor'
import SetCards from './SetCards'
import SetFinder from './SetFinder'
import YearSummary from './YearSummary'
import CardListUpdate from './CardListUpdate'
import BulkUpdate from './BulkUpdate'
import ResearchTour from './ResearchTour'
// Lazy so the sizeable xlsx library only loads when an admin opens this tab.
const PriceGuideImport = lazy(() => import('./PriceGuideImport'))

const SUB_PAGES = [
  { key: 'summary',    label: 'Summary',
    desc: 'A high-level health view of this sport: KPIs (total sets, total cards, catalogued %, card-list %, avg cards/set), per-category aggregates, checkbox completion progress, and a Card Type breakdown.' },
  { key: 'set-finder', label: 'Set Finder', adminOnly: true,
    desc: 'The main workbench to find and edit sets inline — year, brand, manufacturer, card type, the three status flags, card list, TCDB and release date all save as you go. Use the Set Finder / TCDB view toggle, add single or bulk sets, and pull/review catalog cards.' },
  { key: 'numbers',    label: 'Numbers Update', adminOnly: true,
    desc: 'Edit per-set card attributes: Total Cards plus Memorabilia, Rookie, Autograph and Serial counts. You can also research a set or delete it here.' },
  { key: 'set-editor', label: 'Set Editor', adminOnly: true,
    desc: 'Curate the Card Type, Set Type and Manufacturer/Brand fields and their completion statuses for each set in one pass.' },
  { key: 'set-cards',  label: 'Cards in Set', adminOnly: true,
    desc: 'Browse the actual cards catalogued for a set with SCP/PriceCharting and eBay prices. Do per-card price or eBay lookups, update all prices in the set, and refresh eBay for the page.' },
  { key: 'price-guide', label: 'Price Guide Import', adminOnly: true,
    desc: 'Build this sport’s card catalog from a PriceCharting price-guide export: upload the CSV, review it in a spreadsheet (add the set_id), then upload it back to import the cards.' },
  { key: 'year',       label: 'Year Summary',
    desc: 'A per-year rollup for the sport: set counts, total cards, total value, and % complete for each field (Catalogued, Card List, Card Type, Set Type, Mfg/Brand), colour-coded by decade.' },
  { key: 'card-list',  label: 'Card List Update', adminOnly: true,
    desc: 'Mark which sets have their checklist / card list done, and see which still need one.' },
  { key: 'bulk',       label: 'Bulk Update', adminOnly: true,
    desc: 'Import or export sets with a CSV template (blank cells are left unchanged; re-imports are safe), track per-year progress, and delete sets by ID.' },
]

export default function SportPage({ sport, onBack }) {
  const { currentUser } = useAuth()
  const isAdmin = currentUser?.role === 'admin'
  const [activePage, setActivePage] = useState('summary')
  const [tourOn, setTourOn] = useState(false)
  const navRef = useRef(null)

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
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
        {/* While the tour runs, lift the tab bar above the dim backdrop and ring
            it so the active tab the tour is describing stays bright and visible.
            pointer-events:none keeps navigation driven by the tour's Next/Back. */}
        <nav ref={navRef} className="sub-tabs" style={{
          flex: 1, marginBottom: 0,
          ...(tourOn ? { position: 'relative', zIndex: 4002, pointerEvents: 'none', background: 'var(--card)', borderRadius: 8, padding: '0.35rem', boxShadow: '0 0 0 2px var(--blue)' } : {}),
        }}>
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
        {!tourOn && (
          <button className="btn-save" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}
            onClick={() => setTourOn(true)} title="Walk through each tab in Research">
            🧭 Take a Tour
          </button>
        )}
      </div>

      {tourOn && (
        <ResearchTour
          steps={availablePages}
          anchorRef={navRef}
          onGoTo={setActivePage}
          onClose={() => setTourOn(false)}
        />
      )}
      <div style={{ marginTop: '1.5rem' }}>
        {activePage === 'summary'    && <Summary sport={sport} />}
        {activePage === 'set-finder' && isAdmin && <SetFinder sport={sport} />}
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

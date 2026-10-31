import { useState } from 'react'
import StorageProtectionGuidePage from '../../pages/StorageProtectionGuidePage'
import ShippingSuppliesPage from '../../pages/ShippingSuppliesPage'
import ImperfectionGuide from '../ImperfectionGuide'

// Consolidates storage, protection, shipping supplies, and the imperfection
// reference into one Care & Storage hub.
const TABS = [
  { key: 'storage', label: 'Storage & Protection' },
  { key: 'shipping', label: 'Shipping Supplies' },
  { key: 'defects', label: 'Imperfections Reference' },
]

export default function CareStorageHub() {
  const [tab, setTab] = useState('storage')
  return (
    <div>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }} aria-label="Care and storage sections">
        {TABS.map(t => (
          <button key={t.key} className={`sub-tab ${tab === t.key ? 'sub-tab-active' : ''}`} onClick={() => setTab(t.key)} aria-current={tab === t.key ? 'page' : undefined}>
            {t.label}
          </button>
        ))}
      </nav>
      {tab === 'storage' && <StorageProtectionGuidePage />}
      {tab === 'shipping' && <ShippingSuppliesPage />}
      {tab === 'defects' && <ImperfectionGuide />}
    </div>
  )
}

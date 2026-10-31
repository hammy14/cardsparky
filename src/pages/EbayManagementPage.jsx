import { useState } from 'react';
import EbayConnect from '../components/ebay/EbayConnect';
import EbayDashboard from '../components/ebay/EbayDashboard';
import InventoryManager from '../components/ebay/InventoryManager';
import ListingManager from '../components/ebay/ListingManager';
import OrderManager from '../components/ebay/OrderManager';
import PricingManager from '../components/ebay/PricingManager';
import './EbayManagementPage.css';

const EBAY_TABS = [
  { key: 'dashboard', label: '📊 Dashboard', component: EbayDashboard },
  { key: 'inventory', label: '📦 Inventory', component: InventoryManager },
  { key: 'listings', label: '📝 Listings', component: ListingManager },
  { key: 'orders', label: '🛒 Orders', component: OrderManager },
  { key: 'pricing', label: '💰 Pricing', component: PricingManager },
];

export default function EbayManagementPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const ActiveComponent = EBAY_TABS.find(t => t.key === activeTab)?.component;

  return (
    <div className="ebay-management-page">
      <div className="ebay-header">
        <h1>eBay Management Center</h1>
        <p>Manage your eBay inventory, listings, orders, and pricing</p>
      </div>

      <EbayConnect />

      <nav className="ebay-tabs">
        {EBAY_TABS.map(tab => (
          <button
            key={tab.key}
            className={`ebay-tab ${activeTab === tab.key ? 'ebay-tab-active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="ebay-content">
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  );
}

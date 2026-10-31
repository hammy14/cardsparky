/**
 * eBay Dashboard Component
 * Main dashboard for managing all eBay operations
 */

import React, { useState } from 'react'
import InventoryManager from './InventoryManager'
import ListingManager from './ListingManager'
import OrderManager from './OrderManager'
import PricingManager from './PricingManager'
import './EbayDashboard.css'

const EbayDashboard = () => {
  const [activeTab, setActiveTab] = useState('inventory')

  const tabs = [
    {
      id: 'inventory',
      label: '📦 Inventory',
      icon: '📦',
      component: InventoryManager
    },
    {
      id: 'listings',
      label: '📋 Listings',
      icon: '📋',
      component: ListingManager
    },
    {
      id: 'orders',
      label: '📊 Orders',
      icon: '📊',
      component: OrderManager
    },
    {
      id: 'pricing',
      label: '💰 Pricing',
      icon: '💰',
      component: PricingManager
    }
  ]

  const activeTabData = tabs.find(tab => tab.id === activeTab)
  const ActiveComponent = activeTabData?.component

  return (
    <div className="ebay-dashboard">
      <div className="dashboard-header">
        <div className="header-content">
          <h1>eBay Management Dashboard</h1>
          <p className="subtitle">Manage inventory, listings, orders, and pricing</p>
        </div>
      </div>

      <div className="dashboard-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="dashboard-content">
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  )
}

export default EbayDashboard

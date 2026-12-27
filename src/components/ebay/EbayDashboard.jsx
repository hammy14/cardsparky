/**
 * eBay Dashboard — overview summary (task #2365)
 *
 * Previously this component re-rendered its own tab bar for the same four
 * managers the parent (EbayManagementPage) already shows, creating a confusing
 * "tabs inside tabs" duplicate. It is now a real summary: connection state plus
 * KPIs composed from the live /inventory/stats and /orders/stats endpoints.
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import './EbayDashboard.css'

const fcur = n => '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const EbayDashboard = () => {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [connected, setConnected] = useState(null)
  const [inventory, setInventory] = useState(null)
  const [orders, setOrders] = useState(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!owner) { setLoading(false); return }
      setLoading(true)
      setError(null)
      try {
        const q = `owner=${encodeURIComponent(owner)}`
        // Connection status first — the other calls only matter if connected.
        const statusRes = await fetch(`/api/ebay/oauth/status?${q}`)
        const status = statusRes.ok ? await statusRes.json() : {}
        if (!active) return
        const isConnected = Boolean(status.connected ?? status.isConnected)
        setConnected(isConnected)

        if (isConnected) {
          const [invRes, ordRes] = await Promise.all([
            fetch(`/api/ebay/inventory/stats?${q}`),
            fetch(`/api/ebay/orders/stats/30?${q}`),
          ])
          if (!active) return
          setInventory(invRes.ok ? await invRes.json() : null)
          setOrders(ordRes.ok ? await ordRes.json() : null)
        }
      } catch (err) {
        if (active) setError(err.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [owner])

  const openOrders = orders?.ordersByStatus
    ? Object.entries(orders.ordersByStatus)
        .filter(([s]) => !/complete|fulfilled|shipped|delivered|cancel/i.test(s))
        .reduce((sum, [, n]) => sum + n, 0)
    : 0

  const kpis = [
    { label: 'Active listings', value: inventory ? Number(inventory.totalItems ?? 0).toLocaleString() : '—' },
    { label: 'Items in stock', value: inventory ? Number(inventory.totalQuantity ?? 0).toLocaleString() : '—' },
    { label: 'Open orders', value: orders ? openOrders.toLocaleString() : '—' },
    { label: 'Orders (30 days)', value: orders ? Number(orders.totalOrders ?? 0).toLocaleString() : '—' },
    { label: 'Sales (30 days)', value: orders ? fcur(orders.totalRevenue) : '—' },
  ]

  return (
    <div className="ebay-dashboard">
      <div className="dashboard-header" style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', padding: '1rem 1.15rem', marginBottom: '1rem', borderRadius: 14, background: 'linear-gradient(135deg, var(--card, #fff), var(--bg-soft, #f4f6fb))', border: '1px solid var(--border, #e3e6ef)' }}>
        <div aria-hidden="true" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--brand, #1b2a6b)', color: '#fff', fontWeight: 800, fontSize: '1.15rem', letterSpacing: '-0.02em' }}>eB</div>
        <div className="header-content" style={{ lineHeight: 1.2 }}>
          <h1 style={{ margin: 0, fontSize: '1.3rem' }}>eBay Overview</h1>
          <p className="subtitle" style={{ margin: '0.15rem 0 0', color: 'var(--text-muted, #6b7280)', fontSize: '0.85rem' }}>Your selling activity at a glance</p>
        </div>
      </div>

      {!owner ? (
        <div className="ebay-dash-empty">Sign in to view your eBay overview.</div>
      ) : loading ? (
        <div className="ebay-dash-empty">Loading your eBay overview…</div>
      ) : error ? (
        <div className="ebay-dash-error">⚠️ {error}</div>
      ) : connected === false ? (
        <div className="ebay-dash-empty">
          <div className="ebay-dash-empty-icon">🔗</div>
          <h3>eBay not connected</h3>
          <p>Connect your eBay account above to see listings, orders, and sales here.</p>
        </div>
      ) : (
        <>
          <div className="ebay-kpi-grid">
            {kpis.map(k => (
              <div key={k.label} className="kpi-card ebay-kpi">
                <div className="ebay-kpi-value">{k.value}</div>
                <div className="ebay-kpi-label">{k.label}</div>
              </div>
            ))}
          </div>

          {inventory?.lowStockItems?.length > 0 && (
            <div className="ebay-dash-section">
              <h3>Needs attention — low stock</h3>
              <ul className="ebay-attention-list">
                {inventory.lowStockItems.slice(0, 8).map((item, i) => (
                  <li key={item.sku || i}>
                    <span className="attn-sku">{item.sku}</span>
                    <span className="attn-qty">{item.quantity ?? 0} left</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="ebay-dash-foot">
            Use the tabs above to manage Inventory, Listings, Orders, and Pricing.
          </p>
        </>
      )}
    </div>
  )
}

export default EbayDashboard

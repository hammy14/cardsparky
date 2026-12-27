/**
 * eBay Order Manager Component
 * Manages orders, fulfillments, and order tracking
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import './OrderManager.css'

const OrderManager = () => {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''
  const q = () => `owner=${encodeURIComponent(owner)}`
  const [orders, setOrders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [notConnected, setNotConnected] = useState(false)
  const [view, setView] = useState('list') // 'list', 'details', 'stats'
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')

  // Fulfillment form state
  const [fulfillmentForm, setFulfillmentForm] = useState({
    trackingNumber: '',
    carrier: 'UPS',
    shippedDate: new Date().toISOString().split('T')[0],
    estimatedDeliveryDate: ''
  })

  // Fetch orders
  const fetchOrders = async () => {
    if (!owner) { setOrders([]); return }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/orders?${q()}`)
      if (response.status === 409) { setNotConnected(true); setOrders([]); return }
      if (!response.ok) throw new Error('Failed to fetch orders')
      setNotConnected(false)
      const data = await response.json()
      setOrders(data.orders || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch order statistics
  const fetchStats = async () => {
    if (!owner) { setStats(null); return }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/orders/stats/30?${q()}`)
      if (response.status === 409) { setNotConnected(true); setStats(null); return }
      if (!response.ok) throw new Error('Failed to fetch statistics')
      setNotConnected(false)
      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load data on component mount (and when the signed-in owner resolves)
  useEffect(() => {
    fetchOrders()
    fetchStats()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner])

  // Get order details
  const handleViewDetails = async (orderId) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/orders/${orderId}?${q()}`)
      if (!response.ok) throw new Error('Failed to fetch order details')
      const data = await response.json()
      setSelectedOrder(data.order)
      setView('details')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Create fulfillment
  const handleCreateFulfillment = async (e) => {
    e.preventDefault()
    if (!selectedOrder) return

    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/orders/${selectedOrder.orderId}/fulfillment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fulfillmentForm, owner })
      })
      if (!response.ok) throw new Error('Failed to create fulfillment')

      setFulfillmentForm({
        trackingNumber: '',
        carrier: 'UPS',
        shippedDate: new Date().toISOString().split('T')[0],
        estimatedDeliveryDate: ''
      })
      
      // Refresh order details
      await handleViewDetails(selectedOrder.orderId)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFulfillmentForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // Filter orders
  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.orderId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.buyerUsername?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = filterStatus === 'ALL' || order.orderStatus === filterStatus
    return matchesSearch && matchesStatus
  })

  return (
    <div className="order-manager">
      <div className="order-header" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem' }}>
        <div className="header-actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => {
              setView('stats')
              fetchStats()
            }}
          >
            Statistics
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={fetchOrders}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {notConnected && (
        <div className="alert alert-info" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span>Connect your eBay seller account to see your orders and statistics.</span>
          <a className="btn btn-primary" href={`/api/ebay/oauth/login?owner=${encodeURIComponent(owner)}`}>Connect eBay</a>
        </div>
      )}

      {view === 'list' && (
        <div className="order-list-view">
          <div className="filters">
            <input
              type="text"
              placeholder="Search by Order ID or Buyer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <div className="loading">Loading orders...</div>
          ) : (
            <div className="orders-table">
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Buyer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Fulfillment</th>
                    <th>Payment</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="no-data">No orders found</td>
                    </tr>
                  ) : (
                    filteredOrders.map(order => (
                      <tr key={order.orderId}>
                        <td className="order-id">{order.orderId}</td>
                        <td className="buyer">{order.buyerUsername || 'Unknown'}</td>
                        <td className="total">${order.totalAmount?.toFixed(2) || '0.00'}</td>
                        <td className="status">
                          <span className={`badge ${order.orderStatus?.toLowerCase()}`}>
                            {order.orderStatus}
                          </span>
                        </td>
                        <td className="fulfillment">
                          <span className={`badge ${order.fulfillmentStatus?.toLowerCase()}`}>
                            {order.fulfillmentStatus}
                          </span>
                        </td>
                        <td className="payment">
                          <span className={`badge ${order.paymentStatus?.toLowerCase()}`}>
                            {order.paymentStatus}
                          </span>
                        </td>
                        <td className="created">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="actions">
                          <button
                            className="btn btn-sm btn-info"
                            onClick={() => handleViewDetails(order.orderId)}
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {view === 'details' && selectedOrder && (
        <div className="order-details-view">
          <button
            className="btn btn-secondary"
            onClick={() => setView('list')}
          >
            ← Back to Orders
          </button>

          <div className="order-details-container">
            <div className="order-info">
              <h2>Order #{selectedOrder.orderId}</h2>
              
              <div className="info-grid">
                <div className="info-card">
                  <h3>Order Status</h3>
                  <div className="info-content">
                    <div className="info-row">
                      <span className="label">Status:</span>
                      <span className={`badge ${selectedOrder.orderStatus?.toLowerCase()}`}>
                        {selectedOrder.orderStatus}
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="label">Fulfillment:</span>
                      <span className={`badge ${selectedOrder.fulfillmentStatus?.toLowerCase()}`}>
                        {selectedOrder.fulfillmentStatus}
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="label">Payment:</span>
                      <span className={`badge ${selectedOrder.paymentStatus?.toLowerCase()}`}>
                        {selectedOrder.paymentStatus}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="info-card">
                  <h3>Buyer Information</h3>
                  <div className="info-content">
                    <div className="info-row">
                      <span className="label">Username:</span>
                      <span className="value">{selectedOrder.buyerUsername || 'Unknown'}</span>
                    </div>
                    <div className="info-row">
                      <span className="label">Buyer ID:</span>
                      <span className="value">{selectedOrder.buyerId || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div className="info-card">
                  <h3>Order Total</h3>
                  <div className="info-content">
                    <div className="total-amount">
                      ${selectedOrder.totalAmount?.toFixed(2) || '0.00'}
                    </div>
                    <div className="info-row">
                      <span className="label">Currency:</span>
                      <span className="value">{selectedOrder.currency || 'USD'}</span>
                    </div>
                  </div>
                </div>

                <div className="info-card">
                  <h3>Dates</h3>
                  <div className="info-content">
                    <div className="info-row">
                      <span className="label">Created:</span>
                      <span className="value">
                        {new Date(selectedOrder.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="info-row">
                      <span className="label">Last Modified:</span>
                      <span className="value">
                        {selectedOrder.lastModifiedAt 
                          ? new Date(selectedOrder.lastModifiedAt).toLocaleString()
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {selectedOrder.lineItems && selectedOrder.lineItems.length > 0 && (
                <div className="line-items">
                  <h3>Line Items</h3>
                  <table>
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.lineItems.map((item, idx) => (
                        <tr key={idx}>
                          <td>{item.title || 'Unknown Item'}</td>
                          <td>{item.quantity || 1}</td>
                          <td>${item.price?.toFixed(2) || '0.00'}</td>
                          <td>${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="fulfillment-section">
              <h3>Create Fulfillment</h3>
              <form onSubmit={handleCreateFulfillment} className="fulfillment-form">
                <div className="form-group">
                  <label>Tracking Number *</label>
                  <input
                    type="text"
                    name="trackingNumber"
                    value={fulfillmentForm.trackingNumber}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., 1Z999AA10123456784"
                  />
                </div>

                <div className="form-group">
                  <label>Carrier *</label>
                  <select
                    name="carrier"
                    value={fulfillmentForm.carrier}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="UPS">UPS</option>
                    <option value="FedEx">FedEx</option>
                    <option value="USPS">USPS</option>
                    <option value="DHL">DHL</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Shipped Date</label>
                  <input
                    type="date"
                    name="shippedDate"
                    value={fulfillmentForm.shippedDate}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="form-group">
                  <label>Estimated Delivery Date</label>
                  <input
                    type="date"
                    name="estimatedDeliveryDate"
                    value={fulfillmentForm.estimatedDeliveryDate}
                    onChange={handleInputChange}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Creating...' : 'Create Fulfillment'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {view === 'stats' && stats && (
        <div className="order-stats-view">
          <button
            className="btn btn-secondary"
            onClick={() => setView('list')}
          >
            ← Back to Orders
          </button>

          <h2>Order Statistics (Last 30 Days)</h2>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Orders</div>
              <div className="stat-value">{stats.totalOrders}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Total Revenue</div>
              <div className="stat-value">${stats.totalRevenue?.toFixed(2)}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Average Order Value</div>
              <div className="stat-value">${stats.averageOrderValue?.toFixed(2)}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Unique Buyers</div>
              <div className="stat-value">
                {Object.keys(stats.ordersByBuyer || {}).length}
              </div>
            </div>
          </div>

          <div className="stats-details">
            <div className="detail-section">
              <h3>Orders by Status</h3>
              <div className="status-breakdown">
                {Object.entries(stats.ordersByStatus || {}).map(([status, count]) => (
                  <div key={status} className="breakdown-row">
                    <span className="label">{status}</span>
                    <div className="bar-container">
                      <div
                        className="bar"
                        style={{
                          width: `${(count / stats.totalOrders) * 100}%`
                        }}
                      />
                    </div>
                    <span className="count">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="detail-section">
              <h3>Top Buyers</h3>
              <table>
                <thead>
                  <tr>
                    <th>Buyer</th>
                    <th>Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(stats.ordersByBuyer || {})
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([buyer, count]) => (
                      <tr key={buyer}>
                        <td>{buyer}</td>
                        <td className="count">{count}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrderManager

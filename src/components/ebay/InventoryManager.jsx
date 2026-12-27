/**
 * eBay Inventory Manager Component
 * Manages inventory items with CRUD operations, bulk actions, and statistics
 */

import React, { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import './InventoryManager.css'

const InventoryManager = () => {
  const { currentUser } = useAuth()
  const owner = currentUser?.owner ?? currentUser?.name ?? ''
  const q = () => `owner=${encodeURIComponent(owner)}`
  const [inventory, setInventory] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [notConnected, setNotConnected] = useState(false)
  const [view, setView] = useState('list') // 'list', 'create', 'edit', 'stats'
  const [selectedItem, setSelectedItem] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCondition, setFilterCondition] = useState('ALL')

  // Form state
  const [formData, setFormData] = useState({
    sku: '',
    title: '',
    description: '',
    quantity: 0,
    condition: 'NEW',
    category: '',
    price: 0,
    imageUrls: [],
    aspects: {}
  })

  // Fetch inventory items
  const fetchInventory = async () => {
    if (!owner) { setInventory([]); return }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/inventory?${q()}`)
      if (response.status === 409) { setNotConnected(true); setInventory([]); return }
      if (!response.ok) throw new Error('Failed to fetch inventory')
      setNotConnected(false)
      const data = await response.json()
      setInventory(data.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch inventory statistics
  const fetchStats = async () => {
    if (!owner) { setStats(null); return }
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/inventory/stats?${q()}`)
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
    fetchInventory()
    fetchStats()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner])

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'price' ? parseFloat(value) : value
    }))
  }

  // Create new inventory item
  const handleCreate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/ebay/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, owner })
      })
      if (!response.ok) throw new Error('Failed to create inventory item')
      
      setFormData({
        sku: '',
        title: '',
        description: '',
        quantity: 0,
        condition: 'NEW',
        category: '',
        price: 0,
        imageUrls: [],
        aspects: {}
      })
      setView('list')
      fetchInventory()
      fetchStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Update inventory item
  const handleUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/inventory/${selectedItem.sku}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, owner })
      })
      if (!response.ok) throw new Error('Failed to update inventory item')
      
      setView('list')
      setSelectedItem(null)
      fetchInventory()
      fetchStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Delete inventory item
  const handleDelete = async (sku) => {
    if (!window.confirm(`Delete item ${sku}?`)) return
    
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/inventory/${sku}?${q()}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete inventory item')
      
      fetchInventory()
      fetchStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Update quantity
  const handleUpdateQuantity = async (sku, newQuantity) => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/ebay/inventory/${sku}/quantity`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: newQuantity, owner })
      })
      if (!response.ok) throw new Error('Failed to update quantity')
      
      fetchInventory()
      fetchStats()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Edit item
  const handleEdit = (item) => {
    setSelectedItem(item)
    setFormData(item)
    setView('edit')
  }

  // Filter inventory
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.title.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCondition = filterCondition === 'ALL' || item.item_condition === filterCondition
    return matchesSearch && matchesCondition
  })

  return (
    <div className="inventory-manager">
      <div className="inventory-header" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.5rem', marginBottom: '0.9rem' }}>
        <div className="header-actions" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => {
              setView('create')
              setFormData({
                sku: '',
                title: '',
                description: '',
                quantity: 0,
                condition: 'NEW',
                category: '',
                price: 0,
                imageUrls: [],
                aspects: {}
              })
            }}
          >
            + Add Item
          </button>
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
            onClick={fetchInventory}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {notConnected && (
        <div className="alert alert-info" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
          <span>Connect your eBay seller account to manage inventory and see statistics.</span>
          <a className="btn btn-primary" href={`/api/ebay/oauth/login?owner=${encodeURIComponent(owner)}`}>Connect eBay</a>
        </div>
      )}

      {view === 'list' && (
        <div className="inventory-list-view">
          <div className="filters">
            <input
              type="text"
              placeholder="Search by SKU or title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select
              value={filterCondition}
              onChange={(e) => setFilterCondition(e.target.value)}
              className="filter-select"
            >
              <option value="ALL">All Conditions</option>
              <option value="NEW">New</option>
              <option value="USED">Used</option>
              <option value="REFURBISHED">Refurbished</option>
            </select>
          </div>

          {loading ? (
            <div className="loading">Loading inventory...</div>
          ) : (
            <div className="inventory-table">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Title</th>
                    <th>Quantity</th>
                    <th>Condition</th>
                    <th>Price</th>
                    <th>Category</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="no-data">No inventory items found</td>
                    </tr>
                  ) : (
                    filteredInventory.map(item => (
                      <tr key={item.sku}>
                        <td className="sku">{item.sku}</td>
                        <td className="title">{item.title}</td>
                        <td className="quantity">
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleUpdateQuantity(item.sku, parseInt(e.target.value))}
                            className="quantity-input"
                            min="0"
                          />
                        </td>
                        <td className="condition">{item.item_condition}</td>
                        <td className="price">${item.price?.toFixed(2) || '0.00'}</td>
                        <td className="category">{item.category || '-'}</td>
                        <td className="actions">
                          <button
                            className="btn btn-sm btn-info"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDelete(item.sku)}
                          >
                            Delete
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

      {view === 'create' && (
        <div className="inventory-form-view">
          <h2>Create New Inventory Item</h2>
          <form onSubmit={handleCreate} className="inventory-form">
            <div className="form-group">
              <label>SKU *</label>
              <input
                type="text"
                name="sku"
                value={formData.sku}
                onChange={handleInputChange}
                required
                placeholder="e.g., SKU-001"
              />
            </div>

            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                placeholder="Product title"
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Product description"
                rows="4"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Price *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label>Condition</label>
                <select
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                >
                  <option value="NEW">New</option>
                  <option value="USED">Used</option>
                  <option value="REFURBISHED">Refurbished</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                placeholder="e.g., Sports Cards"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Creating...' : 'Create Item'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setView('list')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'edit' && selectedItem && (
        <div className="inventory-form-view">
          <h2>Edit Inventory Item: {selectedItem.sku}</h2>
          <form onSubmit={handleUpdate} className="inventory-form">
            <div className="form-group">
              <label>SKU (Read-only)</label>
              <input
                type="text"
                value={formData.sku}
                disabled
              />
            </div>

            <div className="form-group">
              <label>Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="4"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  required
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Price *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="form-group">
                <label>Condition</label>
                <select
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                >
                  <option value="NEW">New</option>
                  <option value="USED">Used</option>
                  <option value="REFURBISHED">Refurbished</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Updating...' : 'Update Item'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setView('list')
                  setSelectedItem(null)
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {view === 'stats' && stats && (
        <div className="inventory-stats-view">
          <h2>Inventory Statistics</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Items</div>
              <div className="stat-value">{stats.totalItems}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Total Quantity</div>
              <div className="stat-value">{stats.totalQuantity}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Low Stock Items</div>
              <div className="stat-value">{stats.lowStockItems?.length || 0}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Conditions</div>
              <div className="stat-details">
                {Object.entries(stats.itemsByCondition || {}).map(([condition, count]) => (
                  <div key={condition} className="stat-detail-row">
                    <span>{condition}</span>
                    <span className="count">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {stats.lowStockItems && stats.lowStockItems.length > 0 && (
            <div className="low-stock-section">
              <h3>⚠️ Low Stock Items (&lt; 5 units)</h3>
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lowStockItems.map(item => (
                    <tr key={item.sku}>
                      <td>{item.sku}</td>
                      <td className="low-quantity">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            className="btn btn-secondary"
            onClick={() => setView('list')}
          >
            Back to List
          </button>
        </div>
      )}
    </div>
  )
}

export default InventoryManager

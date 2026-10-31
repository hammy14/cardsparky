/**
 * Inventory Management Component
 * Task 1328: Inventory management UI
 */

import React, { useState, useEffect } from 'react';
import inventoryService from '../services/inventoryService';
import '../styles/inventoryManagement.css';

const InventoryManagement = () => {
  const [activeTab, setActiveTab] = useState('inventory');
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [formData, setFormData] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    inventoryService.initialize();
    loadData();
  }, []);

  const loadData = () => {
    setItems(inventoryService.getAllItems());
    setLocations(inventoryService.getAllLocations());
    setCategories(inventoryService.getAllCategories());
    setAlerts(inventoryService.getAlerts());
    setStats(inventoryService.getInventoryStats());
  };

  const handleOpenModal = (type) => {
    setModalType(type);
    setFormData({});
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({});
  };

  const handleFormChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleAddItem = async () => {
    setLoading(true);
    try {
      const item = inventoryService.addItem(`item_${Date.now()}`, formData);
      setItems([...items, item]);
      setMessage('Item added successfully');
      loadData();
      handleCloseModal();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQuantity) => {
    setLoading(true);
    try {
      const item = inventoryService.updateItemQuantity(itemId, newQuantity, 'manual_adjustment');
      setItems(items.map(i => i.id === itemId ? item : i));
      setMessage('Quantity updated successfully');
      loadData();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleMoveItem = async (itemId, toLocation, quantity) => {
    setLoading(true);
    try {
      const item = inventoryService.getItem(itemId);
      const movedItem = inventoryService.moveItem(itemId, item.location, toLocation, quantity);
      setItems(items.map(i => i.id === itemId ? movedItem : i));
      setMessage('Item moved successfully');
      loadData();
    } catch (error) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResolveAlert = (alertId) => {
    inventoryService.resolveAlert(alertId);
    setAlerts(inventoryService.getAlerts());
    setMessage('Alert resolved');
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
  };

  const filteredItems = searchQuery
    ? inventoryService.searchItems(searchQuery)
    : items;

  const renderInventoryTab = () => (
    <div className="inventory-section">
      <div className="section-header">
        <h2>Inventory Items</h2>
        <div className="header-actions">
          <input
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="search-input"
          />
          <button
            className="btn btn-primary"
            onClick={() => handleOpenModal('add_item')}
          >
            Add Item
          </button>
        </div>
      </div>

      <div className="items-list">
        {filteredItems.length === 0 ? (
          <p className="empty-state">No items found</p>
        ) : (
          <table className="items-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Location</th>
                <th>Unit Cost</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item.id} className={item.quantity <= item.reorderLevel ? 'low-stock' : ''}>
                  <td>{item.name}</td>
                  <td>{item.sku}</td>
                  <td>{item.category}</td>
                  <td>
                    <span className="quantity">{item.quantity}</span>
                  </td>
                  <td>{item.location}</td>
                  <td>${item.unitCost.toFixed(2)}</td>
                  <td>
                    {item.quantity === 0 && <span className="status-badge out-of-stock">Out of Stock</span>}
                    {item.quantity > 0 && item.quantity <= item.reorderLevel && (
                      <span className="status-badge low-stock">Low Stock</span>
                    )}
                    {item.quantity > item.reorderLevel && (
                      <span className="status-badge in-stock">In Stock</span>
                    )}
                  </td>
                  <td className="actions">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        setFormData({ itemId: item.id, quantity: item.quantity });
                        handleOpenModal('update_quantity');
                      }}
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const renderLocationsTab = () => (
    <div className="locations-section">
      <h2>Storage Locations</h2>
      <div className="locations-grid">
        {locations.map(location => (
          <div key={location.id} className="location-card">
            <h3>{location.name}</h3>
            <div className="location-info">
              <p>Current Stock: {location.currentStock} items</p>
              <p>Capacity: {location.capacity} items</p>
              <div className="capacity-bar">
                <div
                  className="capacity-fill"
                  style={{
                    width: `${(location.currentStock / location.capacity) * 100}%`
                  }}
                />
              </div>
              <p className="capacity-text">
                {Math.round((location.currentStock / location.capacity) * 100)}% full
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAlertsTab = () => (
    <div className="alerts-section">
      <h2>Inventory Alerts</h2>
      {alerts.length === 0 ? (
        <p className="empty-state">No active alerts</p>
      ) : (
        <div className="alerts-list">
          {alerts.map(alert => (
            <div key={alert.id} className="alert-card">
              <div className="alert-header">
                <h3>{alert.itemName}</h3>
                <span className="alert-type">{alert.type}</span>
              </div>
              <div className="alert-details">
                <p>Current Quantity: {alert.currentQuantity}</p>
                <p>Reorder Level: {alert.reorderLevel}</p>
                <p>Suggested Reorder: {alert.reorderQuantity} units</p>
              </div>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => handleResolveAlert(alert.id)}
              >
                Resolve
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStatsTab = () => (
    <div className="stats-section">
      <h2>Inventory Statistics</h2>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Items</h3>
            <p className="stat-value">{stats.totalItems}</p>
          </div>
          <div className="stat-card">
            <h3>Total Quantity</h3>
            <p className="stat-value">{stats.totalQuantity}</p>
          </div>
          <div className="stat-card">
            <h3>Inventory Value</h3>
            <p className="stat-value">${stats.totalValue.toFixed(2)}</p>
          </div>
          <div className="stat-card">
            <h3>Low Stock Items</h3>
            <p className="stat-value warning">{stats.lowStockCount}</p>
          </div>
          <div className="stat-card">
            <h3>Out of Stock</h3>
            <p className="stat-value danger">{stats.outOfStockCount}</p>
          </div>

          <div className="stat-card full-width">
            <h3>By Category</h3>
            <div className="category-breakdown">
              {Object.entries(stats.byCategory).map(([category, data]) => (
                <div key={category} className="category-item">
                  <span>{category}: {data.quantity} units (${data.value.toFixed(2)})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderModal = () => {
    if (!showModal) return null;

    return (
      <div className="modal-overlay" onClick={handleCloseModal}>
        <div className="modal-content" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>
              {modalType === 'add_item' && 'Add New Item'}
              {modalType === 'update_quantity' && 'Update Quantity'}
            </h2>
            <button className="close-btn" onClick={handleCloseModal}>×</button>
          </div>

          <div className="modal-body">
            {modalType === 'add_item' && (
              <>
                <div className="form-group">
                  <label>Item Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleFormChange}
                    placeholder="Enter item name"
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    name="category"
                    value={formData.category || ''}
                    onChange={handleFormChange}
                  >
                    <option value="">Select category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Quantity</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity || 0}
                    onChange={handleFormChange}
                    placeholder="Enter quantity"
                  />
                </div>
                <div className="form-group">
                  <label>Unit Cost</label>
                  <input
                    type="number"
                    name="unitCost"
                    value={formData.unitCost || 0}
                    onChange={handleFormChange}
                    placeholder="Enter unit cost"
                    step="0.01"
                  />
                </div>
                <div className="form-group">
                  <label>Selling Price</label>
                  <input
                    type="number"
                    name="sellingPrice"
                    value={formData.sellingPrice || 0}
                    onChange={handleFormChange}
                    placeholder="Enter selling price"
                    step="0.01"
                  />
                </div>
                <div className="form-group">
                  <label>Reorder Level</label>
                  <input
                    type="number"
                    name="reorderLevel"
                    value={formData.reorderLevel || 10}
                    onChange={handleFormChange}
                    placeholder="Enter reorder level"
                  />
                </div>
              </>
            )}

            {modalType === 'update_quantity' && (
              <>
                <div className="form-group">
                  <label>New Quantity</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity || 0}
                    onChange={handleFormChange}
                    placeholder="Enter new quantity"
                  />
                </div>
              </>
            )}
          </div>

          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={handleCloseModal}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (modalType === 'add_item') handleAddItem();
                else if (modalType === 'update_quantity') {
                  handleUpdateQuantity(formData.itemId, formData.quantity);
                  handleCloseModal();
                }
              }}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="inventory-management-container">
      <div className="inventory-header">
        <h1>Inventory Management</h1>
        {message && (
          <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}
      </div>

      <div className="inventory-tabs">
        <button
          className={`tab-btn ${activeTab === 'inventory' ? 'active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          Items
        </button>
        <button
          className={`tab-btn ${activeTab === 'locations' ? 'active' : ''}`}
          onClick={() => setActiveTab('locations')}
        >
          Locations
        </button>
        <button
          className={`tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setActiveTab('alerts')}
        >
          Alerts
        </button>
        <button
          className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          Statistics
        </button>
      </div>

      <div className="inventory-content">
        {activeTab === 'inventory' && renderInventoryTab()}
        {activeTab === 'locations' && renderLocationsTab()}
        {activeTab === 'alerts' && renderAlertsTab()}
        {activeTab === 'stats' && renderStatsTab()}
      </div>

      {renderModal()}
    </div>
  );
};

export default InventoryManagement;

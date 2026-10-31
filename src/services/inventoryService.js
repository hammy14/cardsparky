/**
 * Inventory Management Service
 * Task 1328: Inventory management
 */

class InventoryService {
  constructor() {
    this.inventory = new Map();
    this.transactions = [];
    this.alerts = new Map();
    this.categories = new Map();
    this.locations = new Map();
  }

  /**
   * Initialize inventory service
   */
  initialize() {
    this._initializeDefaultCategories();
    this._initializeDefaultLocations();
  }

  /**
   * Initialize default categories
   */
  _initializeDefaultCategories() {
    const categories = [
      { id: 'sports', name: 'Sports Cards', description: 'Trading cards for sports' },
      { id: 'pokemon', name: 'Pokémon', description: 'Pokémon trading cards' },
      { id: 'magic', name: 'Magic: The Gathering', description: 'MTG cards' },
      { id: 'yugioh', name: 'Yu-Gi-Oh!', description: 'Yu-Gi-Oh! trading cards' },
      { id: 'other', name: 'Other', description: 'Other trading cards' }
    ];

    categories.forEach(cat => {
      this.categories.set(cat.id, cat);
    });
  }

  /**
   * Initialize default locations
   */
  _initializeDefaultLocations() {
    const locations = [
      { id: 'warehouse', name: 'Main Warehouse', capacity: 10000 },
      { id: 'store', name: 'Retail Store', capacity: 1000 },
      { id: 'office', name: 'Office Storage', capacity: 500 }
    ];

    locations.forEach(loc => {
      this.locations.set(loc.id, { ...loc, currentStock: 0 });
    });
  }

  /**
   * Add item to inventory
   */
  addItem(itemId, itemData) {
    const item = {
      id: itemId,
      name: itemData.name,
      category: itemData.category || 'other',
      sku: itemData.sku || this._generateSKU(),
      quantity: itemData.quantity || 0,
      reorderLevel: itemData.reorderLevel || 10,
      reorderQuantity: itemData.reorderQuantity || 50,
      unitCost: itemData.unitCost || 0,
      sellingPrice: itemData.sellingPrice || 0,
      location: itemData.location || 'warehouse',
      condition: itemData.condition || 'new',
      grading: itemData.grading || null,
      supplier: itemData.supplier || null,
      lastRestocked: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.inventory.set(itemId, item);
    this._updateLocationStock(item.location, item.quantity);

    return item;
  }

  /**
   * Update item quantity
   */
  updateItemQuantity(itemId, quantity, reason = 'adjustment') {
    const item = this.inventory.get(itemId);
    if (!item) {
      throw new Error('Item not found');
    }

    const oldQuantity = item.quantity;
    item.quantity = quantity;
    item.updatedAt = new Date().toISOString();

    this.inventory.set(itemId, item);

    // Record transaction
    this._recordTransaction({
      itemId,
      type: 'quantity_update',
      oldQuantity,
      newQuantity: quantity,
      reason,
      timestamp: new Date().toISOString()
    });

    // Check reorder level
    this._checkReorderLevel(itemId);

    return item;
  }

  /**
   * Increase item quantity
   */
  increaseQuantity(itemId, amount, reason = 'restock') {
    const item = this.inventory.get(itemId);
    if (!item) {
      throw new Error('Item not found');
    }

    return this.updateItemQuantity(itemId, item.quantity + amount, reason);
  }

  /**
   * Decrease item quantity
   */
  decreaseQuantity(itemId, amount, reason = 'sale') {
    const item = this.inventory.get(itemId);
    if (!item) {
      throw new Error('Item not found');
    }

    if (item.quantity < amount) {
      throw new Error('Insufficient inventory');
    }

    return this.updateItemQuantity(itemId, item.quantity - amount, reason);
  }

  /**
   * Move item between locations
   */
  moveItem(itemId, fromLocation, toLocation, quantity) {
    const item = this.inventory.get(itemId);
    if (!item) {
      throw new Error('Item not found');
    }

    if (item.quantity < quantity) {
      throw new Error('Insufficient quantity to move');
    }

    item.location = toLocation;
    item.updatedAt = new Date().toISOString();
    this.inventory.set(itemId, item);

    // Update location stocks
    this._updateLocationStock(fromLocation, -quantity);
    this._updateLocationStock(toLocation, quantity);

    // Record transaction
    this._recordTransaction({
      itemId,
      type: 'location_transfer',
      fromLocation,
      toLocation,
      quantity,
      timestamp: new Date().toISOString()
    });

    return item;
  }

  /**
   * Get item
   */
  getItem(itemId) {
    return this.inventory.get(itemId);
  }

  /**
   * Get all items
   */
  getAllItems() {
    return Array.from(this.inventory.values());
  }

  /**
   * Get items by category
   */
  getItemsByCategory(category) {
    const items = [];
    this.inventory.forEach(item => {
      if (item.category === category) {
        items.push(item);
      }
    });
    return items;
  }

  /**
   * Get items by location
   */
  getItemsByLocation(location) {
    const items = [];
    this.inventory.forEach(item => {
      if (item.location === location) {
        items.push(item);
      }
    });
    return items;
  }

  /**
   * Get low stock items
   */
  getLowStockItems() {
    const lowStockItems = [];
    this.inventory.forEach(item => {
      if (item.quantity <= item.reorderLevel) {
        lowStockItems.push(item);
      }
    });
    return lowStockItems;
  }

  /**
   * Get inventory value
   */
  getInventoryValue() {
    let totalValue = 0;
    this.inventory.forEach(item => {
      totalValue += item.quantity * item.unitCost;
    });
    return totalValue;
  }

  /**
   * Get inventory statistics
   */
  getInventoryStats() {
    const stats = {
      totalItems: this.inventory.size,
      totalQuantity: 0,
      totalValue: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      byCategory: {},
      byLocation: {}
    };

    this.inventory.forEach(item => {
      stats.totalQuantity += item.quantity;
      stats.totalValue += item.quantity * item.unitCost;

      if (item.quantity <= item.reorderLevel) {
        stats.lowStockCount++;
      }

      if (item.quantity === 0) {
        stats.outOfStockCount++;
      }

      // By category
      if (!stats.byCategory[item.category]) {
        stats.byCategory[item.category] = { count: 0, quantity: 0, value: 0 };
      }
      stats.byCategory[item.category].count++;
      stats.byCategory[item.category].quantity += item.quantity;
      stats.byCategory[item.category].value += item.quantity * item.unitCost;

      // By location
      if (!stats.byLocation[item.location]) {
        stats.byLocation[item.location] = { count: 0, quantity: 0, value: 0 };
      }
      stats.byLocation[item.location].count++;
      stats.byLocation[item.location].quantity += item.quantity;
      stats.byLocation[item.location].value += item.quantity * item.unitCost;
    });

    return stats;
  }

  /**
   * Check reorder level
   */
  _checkReorderLevel(itemId) {
    const item = this.inventory.get(itemId);
    if (!item) return;

    if (item.quantity <= item.reorderLevel) {
      const alertId = `reorder_${itemId}`;
      this.alerts.set(alertId, {
        id: alertId,
        type: 'reorder',
        itemId,
        itemName: item.name,
        currentQuantity: item.quantity,
        reorderLevel: item.reorderLevel,
        reorderQuantity: item.reorderQuantity,
        createdAt: new Date().toISOString(),
        resolved: false
      });
    }
  }

  /**
   * Get alerts
   */
  getAlerts() {
    const alerts = [];
    this.alerts.forEach(alert => {
      if (!alert.resolved) {
        alerts.push(alert);
      }
    });
    return alerts;
  }

  /**
   * Resolve alert
   */
  resolveAlert(alertId) {
    const alert = this.alerts.get(alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = new Date().toISOString();
      this.alerts.set(alertId, alert);
    }
    return alert;
  }

  /**
   * Record transaction
   */
  _recordTransaction(transaction) {
    this.transactions.push({
      ...transaction,
      id: this._generateTransactionId()
    });
  }

  /**
   * Get transactions
   */
  getTransactions(itemId = null, limit = 100) {
    let transactions = this.transactions;

    if (itemId) {
      transactions = transactions.filter(t => t.itemId === itemId);
    }

    return transactions.slice(-limit);
  }

  /**
   * Update location stock
   */
  _updateLocationStock(locationId, quantity) {
    const location = this.locations.get(locationId);
    if (location) {
      location.currentStock += quantity;
      this.locations.set(locationId, location);
    }
  }

  /**
   * Get location
   */
  getLocation(locationId) {
    return this.locations.get(locationId);
  }

  /**
   * Get all locations
   */
  getAllLocations() {
    return Array.from(this.locations.values());
  }

  /**
   * Get category
   */
  getCategory(categoryId) {
    return this.categories.get(categoryId);
  }

  /**
   * Get all categories
   */
  getAllCategories() {
    return Array.from(this.categories.values());
  }

  /**
   * Generate SKU
   */
  _generateSKU() {
    return `SKU-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  /**
   * Generate transaction ID
   */
  _generateTransactionId() {
    return `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
  }

  /**
   * Export inventory report
   */
  exportInventoryReport() {
    return {
      exportedAt: new Date().toISOString(),
      stats: this.getInventoryStats(),
      items: this.getAllItems(),
      alerts: this.getAlerts(),
      transactions: this.transactions.slice(-50)
    };
  }

  /**
   * Search items
   */
  searchItems(query) {
    const results = [];
    const lowerQuery = query.toLowerCase();

    this.inventory.forEach(item => {
      if (
        item.name.toLowerCase().includes(lowerQuery) ||
        item.sku.toLowerCase().includes(lowerQuery) ||
        (item.category && item.category.toLowerCase().includes(lowerQuery))
      ) {
        results.push(item);
      }
    });

    return results;
  }
}

export default new InventoryService();

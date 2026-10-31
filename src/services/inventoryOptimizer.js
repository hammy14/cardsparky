/**
 * Inventory Optimizer Service (Task 892)
 * Manages multi-warehouse inventory and optimization
 */

class InventoryOptimizer {
  constructor() {
    this.warehouses = new Map()
    this.stockLevels = new Map()
    this.reorderPoints = new Map()
    this.forecasts = []
  }

  /**
   * Create warehouse
   */
  createWarehouse(warehouseData = {}) {
    try {
      if (!warehouseData.name) throw new Error('Warehouse name is required')

      const warehouseId = `wh_${Date.now()}`
      const warehouse = {
        warehouseId,
        name: warehouseData.name,
        location: warehouseData.location,
        capacity: warehouseData.capacity || 10000,
        currentStock: 0,
        createdAt: new Date().toISOString()
      }

      this.warehouses.set(warehouseId, warehouse)
      return { success: true, warehouse }
    } catch (err) {
      console.error('[Inventory] Warehouse creation error:', err)
      throw err
    }
  }

  /**
   * Update stock level
   */
  updateStockLevel(itemId, warehouseId, quantity) {
    try {
      if (!itemId) throw new Error('Item ID is required')
      if (!warehouseId) throw new Error('Warehouse ID is required')

      const key = `${itemId}_${warehouseId}`
      const stockLevel = {
        itemId,
        warehouseId,
        quantity,
        lastUpdated: new Date().toISOString()
      }

      this.stockLevels.set(key, stockLevel)
      return { success: true, stockLevel }
    } catch (err) {
      console.error('[Inventory] Stock update error:', err)
      throw err
    }
  }

  /**
   * Set reorder point
   */
  setReorderPoint(itemId, reorderQuantity, leadTime = 7) {
    try {
      if (!itemId) throw new Error('Item ID is required')

      const reorderPoint = {
        itemId,
        reorderQuantity,
        leadTime,
        createdAt: new Date().toISOString()
      }

      this.reorderPoints.set(itemId, reorderPoint)
      return { success: true, reorderPoint }
    } catch (err) {
      console.error('[Inventory] Reorder point error:', err)
      throw err
    }
  }

  /**
   * Forecast inventory
   */
  forecastInventory(itemId, historicalData = []) {
    try {
      if (!itemId) throw new Error('Item ID is required')

      const forecast = {
        itemId,
        forecastedAt: new Date().toISOString(),
        predictions: []
      }

      if (historicalData.length > 0) {
        const avgDaily = historicalData.reduce((sum, d) => sum + (d.quantity || 0), 0) / historicalData.length
        
        for (let i = 1; i <= 30; i++) {
          forecast.predictions.push({
            day: i,
            predictedQuantity: Math.round(avgDaily * i),
            confidence: 85 - (i * 0.5)
          })
        }
      }

      this.forecasts.push(forecast)
      return { success: true, forecast }
    } catch (err) {
      console.error('[Inventory] Forecast error:', err)
      throw err
    }
  }

  /**
   * Optimize inventory
   */
  optimizeInventory(items = []) {
    try {
      const optimization = {
        optimizedAt: new Date().toISOString(),
        recommendations: []
      }

      items.forEach(item => {
        const reorderPoint = this.reorderPoints.get(item.itemId)
        if (reorderPoint && item.quantity < reorderPoint.reorderQuantity) {
          optimization.recommendations.push({
            itemId: item.itemId,
            action: 'REORDER',
            recommendedQuantity: reorderPoint.reorderQuantity * 2,
            reason: 'Below reorder point'
          })
        }

        if (item.quantity > item.maxCapacity * 0.9) {
          optimization.recommendations.push({
            itemId: item.itemId,
            action: 'REDUCE',
            recommendedQuantity: Math.floor(item.maxCapacity * 0.7),
            reason: 'Approaching capacity'
          })
        }
      })

      return { success: true, optimization }
    } catch (err) {
      console.error('[Inventory] Optimization error:', err)
      throw err
    }
  }

  /**
   * Get all warehouses
   */
  getAllWarehouses() {
    return Array.from(this.warehouses.values())
  }

  /**
   * Get stock levels
   */
  getStockLevels(itemId) {
    const levels = []
    this.stockLevels.forEach((level, key) => {
      if (level.itemId === itemId) {
        levels.push(level)
      }
    })
    return levels
  }

  /**
   * Clear inventory data
   */
  clearInventoryData() {
    this.warehouses.clear()
    this.stockLevels.clear()
    this.reorderPoints.clear()
    this.forecasts = []
  }
}

export default InventoryOptimizer

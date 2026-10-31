/**
 * eBay Inventory Management Service
 * Handles inventory sync, SKU management, and stock level adjustments
 */

import EbayApiClient from './ebayClient.js'

class EbayInventoryService {
  constructor(oauth, userId) {
    if (!userId) throw new Error('EbayInventoryService requires a userId (per-user eBay connection)')
    this.client = new EbayApiClient(oauth, { userId })
    this.userId = userId
    this.syncLog = []
  }

  /**
   * Get all inventory items
   */
  async getInventoryItems(options = {}) {
    try {
      const items = await this.client.getInventoryItems(options)
      return {
        success: true,
        items: items.inventoryItems || [],
        total: items.total || 0,
      }
    } catch (err) {
      console.error('[eBay Inventory] Error fetching items:', err)
      throw err
    }
  }

  /**
   * Get inventory item by SKU
   */
  async getInventoryItem(sku) {
    try {
      const item = await this.client.getInventoryItem(sku)
      return {
        success: true,
        item,
      }
    } catch (err) {
      console.error(`[eBay Inventory] Error fetching item ${sku}:`, err)
      throw err
    }
  }

  /**
   * Create inventory item
   */
  async createInventoryItem(sku, itemData) {
    try {
      // Validate required fields
      if (!sku) throw new Error('SKU is required')
      if (!itemData.title) throw new Error('Title is required')
      if (!itemData.description) throw new Error('Description is required')

      const payload = {
        sku,
        title: itemData.title,
        description: itemData.description,
        availability: {
          shipToLocationAvailability: [
            {
              quantity: itemData.quantity || 1,
              locationKey: 'DEFAULT',
            },
          ],
        },
        condition: itemData.condition || 'NEW',
        product: {
          title: itemData.title,
          description: itemData.description,
          aspects: itemData.aspects || {},
          imageUrls: itemData.imageUrls || [],
        },
        ...itemData,
      }

      const result = await this.client.createInventoryItem(sku, payload)

      this._logSync('CREATE', sku, 'success', result)

      return {
        success: true,
        sku,
        message: 'Inventory item created successfully',
        result,
      }
    } catch (err) {
      this._logSync('CREATE', sku, 'error', err.message)
      console.error(`[eBay Inventory] Error creating item ${sku}:`, err)
      throw err
    }
  }

  /**
   * Update inventory item
   */
  async updateInventoryItem(sku, itemData) {
    try {
      if (!sku) throw new Error('SKU is required')

      const payload = {
        sku,
        ...itemData,
      }

      const result = await this.client.updateInventoryItem(sku, payload)

      this._logSync('UPDATE', sku, 'success', result)

      return {
        success: true,
        sku,
        message: 'Inventory item updated successfully',
        result,
      }
    } catch (err) {
      this._logSync('UPDATE', sku, 'error', err.message)
      console.error(`[eBay Inventory] Error updating item ${sku}:`, err)
      throw err
    }
  }

  /**
   * Update inventory quantity
   */
  async updateInventoryQuantity(sku, quantity) {
    try {
      if (!sku) throw new Error('SKU is required')
      if (quantity === undefined || quantity === null) throw new Error('Quantity is required')

      const payload = {
        availability: {
          shipToLocationAvailability: [
            {
              quantity: Math.max(0, quantity),
              locationKey: 'DEFAULT',
            },
          ],
        },
      }

      const result = await this.client.updateInventoryItem(sku, payload)

      this._logSync('UPDATE_QUANTITY', sku, 'success', `Quantity: ${quantity}`)

      return {
        success: true,
        sku,
        quantity,
        message: 'Inventory quantity updated successfully',
      }
    } catch (err) {
      this._logSync('UPDATE_QUANTITY', sku, 'error', err.message)
      console.error(`[eBay Inventory] Error updating quantity for ${sku}:`, err)
      throw err
    }
  }

  /**
   * Delete inventory item
   */
  async deleteInventoryItem(sku) {
    try {
      if (!sku) throw new Error('SKU is required')

      await this.client.deleteInventoryItem(sku)

      this._logSync('DELETE', sku, 'success', 'Item deleted')

      return {
        success: true,
        sku,
        message: 'Inventory item deleted successfully',
      }
    } catch (err) {
      this._logSync('DELETE', sku, 'error', err.message)
      console.error(`[eBay Inventory] Error deleting item ${sku}:`, err)
      throw err
    }
  }

  /**
   * Bulk create inventory items
   */
  async bulkCreateInventoryItems(items) {
    const results = {
      successful: [],
      failed: [],
      total: items.length,
    }

    for (const item of items) {
      try {
        const result = await this.createInventoryItem(item.sku, item)
        results.successful.push({
          sku: item.sku,
          result,
        })
      } catch (err) {
        results.failed.push({
          sku: item.sku,
          error: err.message,
        })
      }
    }

    return results
  }

  /**
   * Bulk update inventory quantities
   */
  async bulkUpdateInventoryQuantities(updates) {
    const results = {
      successful: [],
      failed: [],
      total: updates.length,
    }

    for (const update of updates) {
      try {
        const result = await this.updateInventoryQuantity(update.sku, update.quantity)
        results.successful.push(result)
      } catch (err) {
        results.failed.push({
          sku: update.sku,
          error: err.message,
        })
      }
    }

    return results
  }

  /**
   * Sync inventory from local database to eBay
   */
  async syncInventoryToEbay(localInventory) {
    const syncResults = {
      created: [],
      updated: [],
      deleted: [],
      errors: [],
      startTime: new Date().toISOString(),
    }

    try {
      // Get current eBay inventory
      const ebayInventory = await this.getInventoryItems({ limit: 100 })
      const ebaySKUs = new Set(ebayInventory.items.map(item => item.sku))

      // Process local inventory
      for (const localItem of localInventory) {
        try {
          if (ebaySKUs.has(localItem.sku)) {
            // Update existing
            await this.updateInventoryItem(localItem.sku, localItem)
            syncResults.updated.push(localItem.sku)
          } else {
            // Create new
            await this.createInventoryItem(localItem.sku, localItem)
            syncResults.created.push(localItem.sku)
          }
        } catch (err) {
          syncResults.errors.push({
            sku: localItem.sku,
            error: err.message,
          })
        }
      }

      syncResults.endTime = new Date().toISOString()
      return syncResults
    } catch (err) {
      console.error('[eBay Inventory] Sync error:', err)
      throw err
    }
  }

  /**
   * Get inventory statistics
   */
  async getInventoryStats() {
    try {
      const items = await this.getInventoryItems({ limit: 100 })
      
      const stats = {
        totalItems: items.total,
        totalQuantity: 0,
        itemsByCondition: {},
        lowStockItems: [],
      }

      for (const item of items.items) {
        const quantity = item.availability?.shipToLocationAvailability?.[0]?.quantity || 0
        stats.totalQuantity += quantity

        const condition = item.condition || 'UNKNOWN'
        stats.itemsByCondition[condition] = (stats.itemsByCondition[condition] || 0) + 1

        if (quantity < 5) {
          stats.lowStockItems.push({
            sku: item.sku,
            quantity,
          })
        }
      }

      return stats
    } catch (err) {
      console.error('[eBay Inventory] Error getting stats:', err)
      throw err
    }
  }

  /**
   * Log sync operation
   */
  _logSync(operation, sku, status, details) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      operation,
      sku,
      status,
      details,
    }

    this.syncLog.push(logEntry)

    // Keep only last 100 logs
    if (this.syncLog.length > 100) {
      this.syncLog.shift()
    }

    console.log(`[eBay Inventory] ${operation} ${sku}: ${status}`)
  }

  /**
   * Get sync log
   */
  getSyncLog(limit = 10) {
    return this.syncLog.slice(-limit)
  }

  /**
   * Clear sync log
   */
  clearSyncLog() {
    this.syncLog = []
  }
}

export default EbayInventoryService

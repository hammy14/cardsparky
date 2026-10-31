/**
 * eBay Webhooks Service (Task 888)
 * Manages webhook registration, event handling, and real-time inventory sync
 */

class EbayWebhooksService {
  constructor() {
    this.webhooks = new Map()
    this.events = []
    this.eventLog = []
    this.syncLog = []
    this.conflicts = []
  }

  /**
   * Register webhook
   */
  registerWebhook(webhookData = {}) {
    try {
      if (!webhookData.endpointUrl) throw new Error('Endpoint URL is required')
      if (!webhookData.eventTypes || !Array.isArray(webhookData.eventTypes)) {
        throw new Error('Event types array is required')
      }

      const webhookId = `webhook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const webhook = {
        webhookId,
        endpointUrl: webhookData.endpointUrl,
        eventTypes: webhookData.eventTypes,
        status: 'active',
        registeredAt: new Date().toISOString(),
        lastEventAt: null,
        eventCount: 0,
        failureCount: 0
      }

      this.webhooks.set(webhookId, webhook)
      this._logEvent('WEBHOOK_REGISTERED', webhookId, 'success')

      return { success: true, webhook }
    } catch (err) {
      console.error('[Webhooks] Registration error:', err)
      throw err
    }
  }

  /**
   * Unregister webhook
   */
  unregisterWebhook(webhookId) {
    try {
      if (!webhookId) throw new Error('Webhook ID is required')
      if (!this.webhooks.has(webhookId)) throw new Error('Webhook not found')

      this.webhooks.delete(webhookId)
      this._logEvent('WEBHOOK_UNREGISTERED', webhookId, 'success')

      return { success: true, message: 'Webhook unregistered' }
    } catch (err) {
      console.error('[Webhooks] Unregistration error:', err)
      throw err
    }
  }

  /**
   * Get webhook
   */
  getWebhook(webhookId) {
    const webhook = this.webhooks.get(webhookId)
    if (!webhook) throw new Error('Webhook not found')
    return webhook
  }

  /**
   * Get all webhooks
   */
  getAllWebhooks() {
    return Array.from(this.webhooks.values())
  }

  /**
   * Handle webhook event
   */
  handleWebhookEvent(webhookId, eventData) {
    try {
      if (!webhookId) throw new Error('Webhook ID is required')
      if (!eventData) throw new Error('Event data is required')

      const webhook = this.getWebhook(webhookId)

      // Check if event type is registered
      if (!webhook.eventTypes.includes(eventData.eventType)) {
        throw new Error(`Event type ${eventData.eventType} not registered`)
      }

      // Deduplicate events
      if (this._isDuplicateEvent(eventData)) {
        return { success: true, message: 'Duplicate event ignored' }
      }

      // Process event
      const processedEvent = {
        webhookId,
        eventId: eventData.eventId || `event_${Date.now()}`,
        eventType: eventData.eventType,
        eventData,
        processedAt: new Date().toISOString(),
        status: 'processed'
      }

      this.events.push(processedEvent)
      this.eventLog.push(processedEvent)

      // Update webhook
      webhook.lastEventAt = new Date().toISOString()
      webhook.eventCount++

      // Handle specific event types
      this._handleEventType(eventData.eventType, eventData)

      this._logEvent('EVENT_PROCESSED', webhookId, 'success', eventData.eventType)

      return { success: true, event: processedEvent }
    } catch (err) {
      console.error('[Webhooks] Event handling error:', err)
      throw err
    }
  }

  /**
   * Handle specific event types
   */
  _handleEventType(eventType, eventData) {
    switch (eventType) {
      case 'INVENTORY_CHANGE':
        this._handleInventoryChange(eventData)
        break
      case 'PRICE_CHANGE':
        this._handlePriceChange(eventData)
        break
      case 'ORDER_CREATED':
        this._handleOrderCreated(eventData)
        break
      case 'LISTING_ENDED':
        this._handleListingEnded(eventData)
        break
      default:
        console.log(`[Webhooks] Unknown event type: ${eventType}`)
    }
  }

  /**
   * Handle inventory change event
   */
  _handleInventoryChange(eventData) {
    const { itemId, quantity, previousQuantity } = eventData
    if (quantity < 0) {
      this.conflicts.push({
        itemId,
        conflictType: 'NEGATIVE_INVENTORY',
        ebayQuantity: quantity,
        localQuantity: previousQuantity,
        detectedAt: new Date().toISOString(),
        resolved: false
      })
    }
  }

  /**
   * Handle price change event
   */
  _handlePriceChange(eventData) {
    console.log(`[Webhooks] Price changed for item ${eventData.itemId}`)
  }

  /**
   * Handle order created event
   */
  _handleOrderCreated(eventData) {
    console.log(`[Webhooks] Order created: ${eventData.orderId}`)
  }

  /**
   * Handle listing ended event
   */
  _handleListingEnded(eventData) {
    console.log(`[Webhooks] Listing ended: ${eventData.itemId}`)
  }

  /**
   * Check for duplicate events
   */
  _isDuplicateEvent(eventData) {
    const recentEvents = this.events.slice(-100)
    return recentEvents.some(e => 
      e.eventId === eventData.eventId && 
      e.eventType === eventData.eventType &&
      (Date.now() - new Date(e.processedAt).getTime()) < 5000
    )
  }

  /**
   * Sync inventory
   */
  syncInventory(syncType = 'automatic') {
    try {
      const syncRecord = {
        syncId: `sync_${Date.now()}`,
        syncType,
        itemsSynced: 0,
        itemsUpdated: 0,
        itemsFailed: 0,
        startTime: new Date().toISOString(),
        status: 'in_progress'
      }

      // Simulate sync process
      const itemsToSync = this.events.filter(e => e.eventType === 'INVENTORY_CHANGE')
      syncRecord.itemsSynced = itemsToSync.length
      syncRecord.itemsUpdated = Math.floor(itemsToSync.length * 0.95)
      syncRecord.itemsFailed = itemsToSync.length - syncRecord.itemsUpdated

      syncRecord.endTime = new Date().toISOString()
      syncRecord.durationMs = new Date(syncRecord.endTime) - new Date(syncRecord.startTime)
      syncRecord.status = syncRecord.itemsFailed === 0 ? 'success' : 'partial'

      this.syncLog.push(syncRecord)
      this._logEvent('INVENTORY_SYNC', syncRecord.syncId, syncRecord.status)

      return { success: true, sync: syncRecord }
    } catch (err) {
      console.error('[Webhooks] Sync error:', err)
      throw err
    }
  }

  /**
   * Get sync status
   */
  getSyncStatus() {
    const lastSync = this.syncLog[this.syncLog.length - 1]
    return {
      lastSync: lastSync || null,
      totalSyncs: this.syncLog.length,
      totalEvents: this.events.length,
      conflicts: this.conflicts.filter(c => !c.resolved).length,
      status: lastSync?.status || 'never_synced'
    }
  }

  /**
   * Get conflicts
   */
  getConflicts() {
    return this.conflicts.filter(c => !c.resolved)
  }

  /**
   * Resolve conflict
   */
  resolveConflict(conflictId, resolution) {
    try {
      const conflict = this.conflicts.find(c => c.itemId === conflictId)
      if (!conflict) throw new Error('Conflict not found')

      conflict.resolved = true
      conflict.resolution = resolution
      conflict.resolvedAt = new Date().toISOString()

      return { success: true, conflict }
    } catch (err) {
      console.error('[Webhooks] Conflict resolution error:', err)
      throw err
    }
  }

  /**
   * Get event log
   */
  getEventLog(limit = 100) {
    return this.eventLog.slice(-limit)
  }

  /**
   * Get sync log
   */
  getSyncLog(limit = 50) {
    return this.syncLog.slice(-limit)
  }

  /**
   * Log event
   */
  _logEvent(eventType, reference, status, details = null) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      eventType,
      reference,
      status,
      details
    }
    this.eventLog.push(logEntry)
    if (this.eventLog.length > 1000) {
      this.eventLog.shift()
    }
  }

  /**
   * Clear data
   */
  clearData() {
    this.webhooks.clear()
    this.events = []
    this.eventLog = []
    this.syncLog = []
    this.conflicts = []
  }
}

export default EbayWebhooksService

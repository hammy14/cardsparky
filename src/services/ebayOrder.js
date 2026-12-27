/**
 * eBay Order Management Service
 * Handles order fetching, tracking, fulfillment, and cancellations
 */

import EbayApiClient from './ebayClient.js'

class EbayOrderService {
  constructor(oauth, userId) {
    if (!userId) throw new Error('EbayOrderService requires a userId (per-user eBay connection)')
    this.client = new EbayApiClient(oauth, { userId })
    this.userId = userId
    this.orderCache = new Map()
    this.operationLog = []
  }

  /**
   * Get all orders
   */
  async getOrders(options = {}) {
    try {
      const orders = await this.client.getOrders(options)

      return {
        success: true,
        orders: orders.orders || [],
        total: orders.total || 0,
        pageSize: orders.pageSize || 0,
        offset: orders.offset || 0,
      }
    } catch (err) {
      console.error('[eBay Order] Error fetching orders:', err)
      throw err
    }
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId) {
    try {
      if (!orderId) throw new Error('Order ID is required')

      const order = await this.client.getOrder(orderId)

      // Cache order
      this.orderCache.set(orderId, {
        data: order,
        cachedAt: new Date().toISOString(),
      })

      return {
        success: true,
        order,
      }
    } catch (err) {
      console.error(`[eBay Order] Error fetching order ${orderId}:`, err)
      throw err
    }
  }

  /**
   * Get order status
   */
  async getOrderStatus(orderId) {
    try {
      const order = await this.getOrder(orderId)

      return {
        success: true,
        orderId,
        status: order.order.orderStatus,
        fulfillmentStatus: order.order.fulfillmentStatus,
        paymentStatus: order.order.paymentStatus,
        createdAt: order.order.creationDate,
        lastModified: order.order.lastModifiedDate,
      }
    } catch (err) {
      console.error(`[eBay Order] Error getting status for ${orderId}:`, err)
      throw err
    }
  }

  /**
   * Create shipping fulfillment
   */
  async createShippingFulfillment(orderId, fulfillmentData) {
    try {
      if (!orderId) throw new Error('Order ID is required')
      if (!fulfillmentData.trackingNumber) throw new Error('Tracking number is required')
      if (!fulfillmentData.carrier) throw new Error('Carrier is required')

      const payload = {
        lineItems: fulfillmentData.lineItems || [],
        trackingNumber: fulfillmentData.trackingNumber,
        carrier: fulfillmentData.carrier,
        shippedDate: fulfillmentData.shippedDate || new Date().toISOString(),
        estimatedDeliveryDate: fulfillmentData.estimatedDeliveryDate,
      }

      const result = await this.client.createShippingFulfillment(orderId, payload)

      this._logOperation('CREATE_FULFILLMENT', orderId, 'success', `Tracking: ${fulfillmentData.trackingNumber}`)

      return {
        success: true,
        orderId,
        fulfillmentId: result.fulfillmentId,
        result,
      }
    } catch (err) {
      this._logOperation('CREATE_FULFILLMENT', orderId, 'error', err.message)
      console.error(`[eBay Order] Error creating fulfillment for ${orderId}:`, err)
      throw err
    }
  }

  /**
   * Get shipping fulfillments
   */
  async getShippingFulfillments(orderId) {
    try {
      if (!orderId) throw new Error('Order ID is required')

      const fulfillments = await this.client.getShippingFulfillments(orderId)

      return {
        success: true,
        orderId,
        fulfillments: fulfillments.fulfillments || [],
      }
    } catch (err) {
      console.error(`[eBay Order] Error getting fulfillments for ${orderId}:`, err)
      throw err
    }
  }

  /**
   * Get orders by status
   */
  async getOrdersByStatus(status, options = {}) {
    try {
      const validStatuses = ['ACTIVE', 'COMPLETED', 'CANCELLED', 'ALL']
      if (!validStatuses.includes(status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
      }

      const orders = await this.getOrders({
        ...options,
        filter: `orderStatus:${status}`,
      })

      return {
        success: true,
        status,
        orders: orders.orders,
        total: orders.total,
      }
    } catch (err) {
      console.error(`[eBay Order] Error getting orders by status ${status}:`, err)
      throw err
    }
  }

  /**
   * Get orders by date range
   */
  async getOrdersByDateRange(startDate, endDate, options = {}) {
    try {
      if (!startDate || !endDate) {
        throw new Error('Start date and end date are required')
      }

      // eBay Fulfillment API filter field is lowercase `creationdate`
      // (camelCase `creationDate` returns HTTP 400 invalid filter).
      const orders = await this.getOrders({
        ...options,
        filter: `creationdate:[${startDate}..${endDate}]`,
      })

      return {
        success: true,
        startDate,
        endDate,
        orders: orders.orders,
        total: orders.total,
      }
    } catch (err) {
      console.error('[eBay Order] Error getting orders by date range:', err)
      throw err
    }
  }

  /**
   * Get order summary
   */
  async getOrderSummary(orderId) {
    try {
      const order = await this.getOrder(orderId)
      const fulfillments = await this.getShippingFulfillments(orderId)

      return {
        success: true,
        orderId,
        summary: {
          status: order.order.orderStatus,
          buyer: order.order.buyer,
          total: order.order.pricingSummary?.total,
          currency: order.order.pricingSummary?.currency,
          lineItems: order.order.lineItems?.length || 0,
          fulfillments: fulfillments.fulfillments?.length || 0,
          createdAt: order.order.creationDate,
          lastModified: order.order.lastModifiedDate,
        },
      }
    } catch (err) {
      console.error(`[eBay Order] Error getting summary for ${orderId}:`, err)
      throw err
    }
  }

  /**
   * Bulk create fulfillments
   */
  async bulkCreateFulfillments(fulfillments) {
    const results = {
      successful: [],
      failed: [],
      total: fulfillments.length,
    }

    for (const fulfillment of fulfillments) {
      try {
        const result = await this.createShippingFulfillment(
          fulfillment.orderId,
          fulfillment
        )
        results.successful.push({
          orderId: fulfillment.orderId,
          fulfillmentId: result.fulfillmentId,
        })
      } catch (err) {
        results.failed.push({
          orderId: fulfillment.orderId,
          error: err.message,
        })
      }
    }

    return results
  }

  /**
   * Get order statistics
   */
  async getOrderStats(days = 30) {
    try {
      const endDate = new Date()
      const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)

      const orders = await this.getOrdersByDateRange(
        startDate.toISOString(),
        endDate.toISOString(),
        { limit: 100 }
      )

      const stats = {
        period: `${days} days`,
        totalOrders: orders.total,
        totalRevenue: 0,
        averageOrderValue: 0,
        ordersByStatus: {},
        ordersByBuyer: {},
      }

      for (const order of orders.orders) {
        const status = order.orderStatus || 'UNKNOWN'
        stats.ordersByStatus[status] = (stats.ordersByStatus[status] || 0) + 1

        const buyerId = order.buyer?.username || 'UNKNOWN'
        stats.ordersByBuyer[buyerId] = (stats.ordersByBuyer[buyerId] || 0) + 1

        const total = parseFloat(order.pricingSummary?.total || 0)
        stats.totalRevenue += total
      }

      stats.averageOrderValue = stats.totalOrders > 0 ? stats.totalRevenue / stats.totalOrders : 0

      return stats
    } catch (err) {
      console.error('[eBay Order] Error getting stats:', err)
      throw err
    }
  }

  /**
   * Log operation
   */
  _logOperation(operation, reference, status, details = '') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      operation,
      reference,
      status,
      details,
    }

    this.operationLog.push(logEntry)

    // Keep only last 100 logs
    if (this.operationLog.length > 100) {
      this.operationLog.shift()
    }

    console.log(`[eBay Order] ${operation} ${reference}: ${status}`)
  }

  /**
   * Get operation log
   */
  getOperationLog(limit = 10) {
    return this.operationLog.slice(-limit)
  }

  /**
   * Clear operation log
   */
  clearOperationLog() {
    this.operationLog = []
  }

  /**
   * Clear order cache
   */
  clearOrderCache() {
    this.orderCache.clear()
  }
}

export default EbayOrderService

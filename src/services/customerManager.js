/**
 * Customer Manager Service (Task 893)
 * Manages customer profiles, loyalty, and communications
 */

class CustomerManager {
  constructor() {
    this.customers = new Map()
    this.purchaseHistory = []
    this.loyaltyPoints = new Map()
    this.communications = []
  }

  /**
   * Create customer profile
   */
  createCustomerProfile(customerData = {}) {
    try {
      if (!customerData.email) throw new Error('Email is required')

      const customerId = `cust_${Date.now()}`
      const profile = {
        customerId,
        email: customerData.email,
        name: customerData.name,
        phone: customerData.phone,
        address: customerData.address,
        totalPurchases: 0,
        totalSpent: 0,
        averageRating: 0,
        createdAt: new Date().toISOString(),
        lastPurchaseAt: null
      }

      this.customers.set(customerId, profile)
      this.loyaltyPoints.set(customerId, { customerId, points: 0 })
      return { success: true, profile }
    } catch (err) {
      console.error('[Customer] Profile creation error:', err)
      throw err
    }
  }

  /**
   * Get customer profile
   */
  getCustomerProfile(customerId) {
    const profile = this.customers.get(customerId)
    if (!profile) throw new Error('Customer not found')
    return profile
  }

  /**
   * Record purchase
   */
  recordPurchase(customerId, purchaseData = {}) {
    try {
      const customer = this.getCustomerProfile(customerId)

      const purchase = {
        purchaseId: `purch_${Date.now()}`,
        customerId,
        itemId: purchaseData.itemId,
        amount: purchaseData.amount,
        quantity: purchaseData.quantity || 1,
        purchasedAt: new Date().toISOString()
      }

      this.purchaseHistory.push(purchase)

      // Update customer
      customer.totalPurchases++
      customer.totalSpent += purchaseData.amount || 0
      customer.lastPurchaseAt = new Date().toISOString()

      // Add loyalty points
      const points = Math.floor((purchaseData.amount || 0) * 10)
      const loyalty = this.loyaltyPoints.get(customerId)
      loyalty.points += points

      return { success: true, purchase, pointsEarned: points }
    } catch (err) {
      console.error('[Customer] Purchase recording error:', err)
      throw err
    }
  }

  /**
   * Get purchase history
   */
  getPurchaseHistory(customerId, limit = 50) {
    return this.purchaseHistory
      .filter(p => p.customerId === customerId)
      .slice(-limit)
  }

  /**
   * Get loyalty points
   */
  getLoyaltyPoints(customerId) {
    const loyalty = this.loyaltyPoints.get(customerId)
    if (!loyalty) throw new Error('Loyalty record not found')
    return loyalty
  }

  /**
   * Redeem loyalty points
   */
  redeemLoyaltyPoints(customerId, pointsToRedeem) {
    try {
      const loyalty = this.getLoyaltyPoints(customerId)
      if (loyalty.points < pointsToRedeem) {
        throw new Error('Insufficient loyalty points')
      }

      loyalty.points -= pointsToRedeem
      const discount = Math.floor(pointsToRedeem / 10)

      return { success: true, pointsRedeemed: pointsToRedeem, discount }
    } catch (err) {
      console.error('[Customer] Loyalty redemption error:', err)
      throw err
    }
  }

  /**
   * Send communication
   */
  sendCommunication(customerId, communicationData = {}) {
    try {
      const customer = this.getCustomerProfile(customerId)

      const communication = {
        communicationId: `comm_${Date.now()}`,
        customerId,
        type: communicationData.type, // email, sms, notification
        subject: communicationData.subject,
        message: communicationData.message,
        sentAt: new Date().toISOString(),
        status: 'sent'
      }

      this.communications.push(communication)
      return { success: true, communication }
    } catch (err) {
      console.error('[Customer] Communication error:', err)
      throw err
    }
  }

  /**
   * Get all customers
   */
  getAllCustomers() {
    return Array.from(this.customers.values())
  }

  /**
   * Get communications
   */
  getCommunications(customerId, limit = 20) {
    return this.communications
      .filter(c => c.customerId === customerId)
      .slice(-limit)
  }

  /**
   * Clear customer data
   */
  clearCustomerData() {
    this.customers.clear()
    this.purchaseHistory = []
    this.loyaltyPoints.clear()
    this.communications = []
  }
}

export default CustomerManager

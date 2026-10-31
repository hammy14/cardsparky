/**
 * Mass eBay Value Update Job
 * Task 1603: Mass eBay Value Update API
 * 
 * Scheduled job to mass update eBay values weekly for price trending
 * Runs batch processing to update all cards with eBay values
 */

import mysql from 'mysql2/promise'
import { searchEbayCards, getAveragePrice } from '../src/services/ebayApi.js'

class EbayUpdateJob {
  constructor(pool) {
    this.pool = pool
    this.startTime = null
    this.endTime = null
    this.processed = 0
    this.updated = 0
    this.failed = 0
    this.errors = []
  }

  /**
   * Run the mass update job
   */
  async run() {
    console.log('[eBay Update Job] Starting mass update...')
    this.startTime = Date.now()
    
    try {
      // Get all cards that need eBay value updates
      const cards = await this.getCardsToUpdate()
      console.log(`[eBay Update Job] Found ${cards.length} cards to process`)

      // Process cards in batches
      const batchSize = 10
      for (let i = 0; i < cards.length; i += batchSize) {
        const batch = cards.slice(i, i + batchSize)
        await Promise.all(batch.map(card => this.updateCardEbayValue(card)))
      }

      this.endTime = Date.now()
      return this.getJobSummary()
    } catch (err) {
      console.error('[eBay Update Job] Error:', err.message)
      this.endTime = Date.now()
      throw err
    }
  }

  /**
   * Get all cards that need eBay value updates
   */
  async getCardsToUpdate() {
    try {
      const [rows] = await this.pool.query(`
        SELECT 
          ID, 
          Name, 
          Number, 
          Year, 
          Sport, 
          Owner,
          UngradedPrice,
          EbayValue
        FROM CardValue 
        WHERE Owner IS NOT NULL 
        LIMIT 1000
      `)
      return rows
    } catch (err) {
      console.error('[eBay Update Job] Error fetching cards:', err.message)
      throw err
    }
  }

  /**
   * Update a single card's eBay value
   */
  async updateCardEbayValue(card) {
    this.processed++
    
    try {
      // Search eBay for the card
      const listings = await searchEbayCards(
        card.Name,
        card.Number,
        card.Year,
        card.Sport
      )

      if (listings.length === 0) {
        console.log(`[eBay Update Job] No listings found for ${card.Name} #${card.Number}`)
        return
      }

      // Calculate average price
      const averagePrice = getAveragePrice(listings)

      // Update the card with eBay value
      await this.pool.query(`
        UPDATE CardValue 
        SET EbayValue = ?, LastEbayUpdate = NOW()
        WHERE ID = ?
      `, [averagePrice, card.ID])

      // Log price history
      await this.logPriceHistory(card.ID, averagePrice, listings.length)

      this.updated++
      console.log(`[eBay Update Job] Updated ${card.Name} #${card.Number}: $${averagePrice.toFixed(2)}`)
    } catch (err) {
      this.failed++
      this.errors.push({
        cardId: card.ID,
        cardName: card.Name,
        error: err.message
      })
      console.error(`[eBay Update Job] Error updating card ${card.ID}:`, err.message)
    }
  }

  /**
   * Log price history for tracking
   */
  async logPriceHistory(cardId, ebayValue, listingCount) {
    try {
      await this.pool.query(`
        INSERT INTO CardPriceHistory (CardID, EbayValue, ListingCount, UpdatedAt)
        VALUES (?, ?, ?, NOW())
      `, [cardId, ebayValue, listingCount])
    } catch (err) {
      // Table might not exist yet, log but don't fail
      console.warn('[eBay Update Job] Could not log price history:', err.message)
    }
  }

  /**
   * Get job summary
   */
  getJobSummary() {
    const duration = (this.endTime - this.startTime) / 1000
    return {
      status: 'completed',
      processed: this.processed,
      updated: this.updated,
      failed: this.failed,
      duration: `${duration.toFixed(2)}s`,
      timestamp: new Date().toISOString(),
      errors: this.errors.slice(0, 10) // Return first 10 errors
    }
  }
}

/**
 * Create the price history table if it doesn't exist
 */
export async function createPriceHistoryTable(pool) {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS CardPriceHistory (
        ID INT AUTO_INCREMENT PRIMARY KEY,
        CardID INT NOT NULL,
        EbayValue DECIMAL(10, 2),
        ListingCount INT DEFAULT 0,
        UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_card_id (CardID),
        INDEX idx_updated_at (UpdatedAt)
      )
    `)
    console.log('[eBay Update Job] Price history table ready')
  } catch (err) {
    console.error('[eBay Update Job] Error creating price history table:', err.message)
  }
}

/**
 * Add EbayValue column to CardValue table if it doesn't exist
 */
export async function addEbayValueColumn(pool) {
  try {
    await pool.query(`
      ALTER TABLE CardValue 
      ADD COLUMN IF NOT EXISTS EbayValue DECIMAL(10, 2) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS LastEbayUpdate TIMESTAMP NULL
    `)
    console.log('[eBay Update Job] CardValue table updated with eBay columns')
  } catch (err) {
    console.error('[eBay Update Job] Error updating CardValue table:', err.message)
  }
}

export default EbayUpdateJob

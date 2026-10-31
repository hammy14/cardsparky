/**
 * International Shipping Service
 * Task 1309: International shipping support
 */

import mysql from 'mysql2/promise';

class InternationalShippingService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get supported shipping countries
   */
  async getSupportedCountries() {
    try {
      const connection = await this.pool.getConnection();
      const [countries] = await connection.query(
        `SELECT id, country_code, country_name, is_active FROM shipping_countries WHERE is_active = true ORDER BY country_name`
      );
      connection.release();
      return countries;
    } catch (error) {
      console.error('Error fetching supported countries:', error);
      throw error;
    }
  }

  /**
   * Get shipping rates for a country
   */
  async getShippingRates(countryCode, weight = 1) {
    try {
      const connection = await this.pool.getConnection();
      const [rates] = await connection.query(
        `SELECT id, carrier, service_type, base_rate, weight_rate, estimated_days, is_active 
         FROM shipping_rates 
         WHERE country_code = ? AND is_active = true 
         ORDER BY base_rate ASC`,
        [countryCode]
      );
      connection.release();

      // Calculate rates based on weight
      return rates.map(rate => ({
        ...rate,
        total_rate: parseFloat((rate.base_rate + (rate.weight_rate * weight)).toFixed(2))
      }));
    } catch (error) {
      console.error('Error fetching shipping rates:', error);
      throw error;
    }
  }

  /**
   * Calculate shipping cost
   */
  async calculateShippingCost(countryCode, weight, carrier = null) {
    try {
      const rates = await this.getShippingRates(countryCode, weight);
      
      if (carrier) {
        const selectedRate = rates.find(r => r.carrier === carrier);
        return selectedRate || rates[0];
      }
      
      return rates[0]; // Return cheapest option
    } catch (error) {
      console.error('Error calculating shipping cost:', error);
      throw error;
    }
  }

  /**
   * Get customs information for a country
   */
  async getCustomsInfo(countryCode) {
    try {
      const connection = await this.pool.getConnection();
      const [info] = await connection.query(
        `SELECT * FROM customs_info WHERE country_code = ?`,
        [countryCode]
      );
      connection.release();
      return info[0] || null;
    } catch (error) {
      console.error('Error fetching customs info:', error);
      throw error;
    }
  }

  /**
   * Get restricted items for a country
   */
  async getRestrictedItems(countryCode) {
    try {
      const connection = await this.pool.getConnection();
      const [items] = await connection.query(
        `SELECT item_type, description, reason FROM restricted_items WHERE country_code = ? OR country_code = 'GLOBAL'`,
        [countryCode]
      );
      connection.release();
      return items;
    } catch (error) {
      console.error('Error fetching restricted items:', error);
      throw error;
    }
  }

  /**
   * Create international shipping label
   */
  async createShippingLabel(orderId, countryCode, weight, carrier) {
    try {
      const connection = await this.pool.getConnection();
      
      const shippingCost = await this.calculateShippingCost(countryCode, weight, carrier);
      
      const [result] = await connection.query(
        `INSERT INTO international_shipping_labels 
         (order_id, country_code, carrier, service_type, weight, cost, estimated_delivery_days, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
        [orderId, countryCode, carrier, shippingCost.service_type, weight, shippingCost.total_rate, shippingCost.estimated_days]
      );
      
      connection.release();
      return { id: result.insertId, ...shippingCost };
    } catch (error) {
      console.error('Error creating shipping label:', error);
      throw error;
    }
  }

  /**
   * Track international shipment
   */
  async trackShipment(trackingNumber) {
    try {
      const connection = await this.pool.getConnection();
      const [shipment] = await connection.query(
        `SELECT * FROM international_shipping_labels WHERE tracking_number = ?`,
        [trackingNumber]
      );
      connection.release();
      return shipment[0] || null;
    } catch (error) {
      console.error('Error tracking shipment:', error);
      throw error;
    }
  }

  /**
   * Get shipping documentation requirements
   */
  async getDocumentationRequirements(countryCode) {
    try {
      const connection = await this.pool.getConnection();
      const [docs] = await connection.query(
        `SELECT document_type, description, required FROM shipping_documentation WHERE country_code = ?`,
        [countryCode]
      );
      connection.release();
      return docs;
    } catch (error) {
      console.error('Error fetching documentation requirements:', error);
      throw error;
    }
  }

  /**
   * Calculate duties and taxes
   */
  async calculateDutiesAndTaxes(countryCode, itemValue, itemType = 'collectible') {
    try {
      const connection = await this.pool.getConnection();
      const [tariff] = await connection.query(
        `SELECT duty_rate, tax_rate FROM tariff_rates WHERE country_code = ? AND item_type = ?`,
        [countryCode, itemType]
      );
      connection.release();

      if (!tariff[0]) {
        return { duty: 0, tax: 0, total: 0 };
      }

      const duty = parseFloat((itemValue * tariff[0].duty_rate).toFixed(2));
      const tax = parseFloat((itemValue * tariff[0].tax_rate).toFixed(2));
      
      return {
        duty,
        tax,
        total: parseFloat((duty + tax).toFixed(2))
      };
    } catch (error) {
      console.error('Error calculating duties and taxes:', error);
      throw error;
    }
  }

  /**
   * Get international shipping partners
   */
  async getShippingPartners() {
    try {
      const connection = await this.pool.getConnection();
      const [partners] = await connection.query(
        `SELECT id, name, logo_url, coverage_countries, is_active FROM shipping_partners WHERE is_active = true`
      );
      connection.release();
      return partners;
    } catch (error) {
      console.error('Error fetching shipping partners:', error);
      throw error;
    }
  }
}

export default InternationalShippingService;

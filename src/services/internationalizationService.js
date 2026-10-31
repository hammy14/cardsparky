/**
 * Internationalization Service
 * Task 1306: Multi-language support
 * Task 1307: Multi-currency pricing
 */

import mysql from 'mysql2/promise';

class InternationalizationService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get all supported languages
   */
  async getSupportedLanguages() {
    try {
      const connection = await this.pool.getConnection();
      const [languages] = await connection.query(
        `SELECT id, code, name, native_name, is_active FROM languages ORDER BY name`
      );
      connection.release();
      return languages;
    } catch (error) {
      console.error('Error fetching languages:', error);
      throw error;
    }
  }

  /**
   * Get user's language preference
   */
  async getUserLanguage(userId) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `SELECT language_code FROM user_preferences WHERE user_id = ?`,
        [userId]
      );
      connection.release();
      return result[0]?.language_code || 'en';
    } catch (error) {
      console.error('Error fetching user language:', error);
      return 'en';
    }
  }

  /**
   * Set user's language preference
   */
  async setUserLanguage(userId, languageCode) {
    try {
      const connection = await this.pool.getConnection();
      await connection.query(
        `INSERT INTO user_preferences (user_id, language_code) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE language_code = ?`,
        [userId, languageCode, languageCode]
      );
      connection.release();
      return { success: true };
    } catch (error) {
      console.error('Error setting user language:', error);
      throw error;
    }
  }

  /**
   * Get translation for a key
   */
  async getTranslation(key, languageCode = 'en') {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `SELECT translation FROM translations WHERE translation_key = ? AND language_code = ?`,
        [key, languageCode]
      );
      connection.release();
      return result[0]?.translation || key;
    } catch (error) {
      console.error('Error fetching translation:', error);
      return key;
    }
  }

  /**
   * Get all translations for a language
   */
  async getAllTranslations(languageCode = 'en') {
    try {
      const connection = await this.pool.getConnection();
      const [translations] = await connection.query(
        `SELECT translation_key, translation FROM translations WHERE language_code = ?`,
        [languageCode]
      );
      connection.release();
      
      const result = {};
      translations.forEach(t => {
        result[t.translation_key] = t.translation;
      });
      return result;
    } catch (error) {
      console.error('Error fetching all translations:', error);
      return {};
    }
  }

  /**
   * Get all supported currencies
   */
  async getSupportedCurrencies() {
    try {
      const connection = await this.pool.getConnection();
      const [currencies] = await connection.query(
        `SELECT id, code, symbol, name, exchange_rate, is_active FROM currencies ORDER BY name`
      );
      connection.release();
      return currencies;
    } catch (error) {
      console.error('Error fetching currencies:', error);
      throw error;
    }
  }

  /**
   * Get user's currency preference
   */
  async getUserCurrency(userId) {
    try {
      const connection = await this.pool.getConnection();
      const [result] = await connection.query(
        `SELECT currency_code FROM user_preferences WHERE user_id = ?`,
        [userId]
      );
      connection.release();
      return result[0]?.currency_code || 'USD';
    } catch (error) {
      console.error('Error fetching user currency:', error);
      return 'USD';
    }
  }

  /**
   * Set user's currency preference
   */
  async setUserCurrency(userId, currencyCode) {
    try {
      const connection = await this.pool.getConnection();
      await connection.query(
        `INSERT INTO user_preferences (user_id, currency_code) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE currency_code = ?`,
        [userId, currencyCode, currencyCode]
      );
      connection.release();
      return { success: true };
    } catch (error) {
      console.error('Error setting user currency:', error);
      throw error;
    }
  }

  /**
   * Convert price between currencies
   */
  async convertPrice(amount, fromCurrency, toCurrency) {
    try {
      if (fromCurrency === toCurrency) return amount;

      const connection = await this.pool.getConnection();
      const [fromRate] = await connection.query(
        `SELECT exchange_rate FROM currencies WHERE code = ?`,
        [fromCurrency]
      );
      const [toRate] = await connection.query(
        `SELECT exchange_rate FROM currencies WHERE code = ?`,
        [toCurrency]
      );
      connection.release();

      if (!fromRate[0] || !toRate[0]) {
        throw new Error('Currency not found');
      }

      const baseAmount = amount / fromRate[0].exchange_rate;
      const convertedAmount = baseAmount * toRate[0].exchange_rate;
      return parseFloat(convertedAmount.toFixed(2));
    } catch (error) {
      console.error('Error converting price:', error);
      throw error;
    }
  }

  /**
   * Get pricing for a product in multiple currencies
   */
  async getMultiCurrencyPricing(productId) {
    try {
      const connection = await this.pool.getConnection();
      const [product] = await connection.query(
        `SELECT base_price FROM products WHERE id = ?`,
        [productId]
      );
      const [currencies] = await connection.query(
        `SELECT code, exchange_rate FROM currencies WHERE is_active = true`
      );
      connection.release();

      if (!product[0]) {
        throw new Error('Product not found');
      }

      const basePrice = product[0].base_price;
      const pricing = {};

      for (const currency of currencies) {
        pricing[currency.code] = parseFloat((basePrice * currency.exchange_rate).toFixed(2));
      }

      return pricing;
    } catch (error) {
      console.error('Error getting multi-currency pricing:', error);
      throw error;
    }
  }

  /**
   * Update exchange rates
   */
  async updateExchangeRates(rates) {
    try {
      const connection = await this.pool.getConnection();
      
      for (const [code, rate] of Object.entries(rates)) {
        await connection.query(
          `UPDATE currencies SET exchange_rate = ?, updated_at = NOW() WHERE code = ?`,
          [rate, code]
        );
      }
      
      connection.release();
      return { success: true, updated: Object.keys(rates).length };
    } catch (error) {
      console.error('Error updating exchange rates:', error);
      throw error;
    }
  }

  /**
   * Get regional settings
   */
  async getRegionalSettings(region) {
    try {
      const connection = await this.pool.getConnection();
      const [settings] = await connection.query(
        `SELECT * FROM regional_settings WHERE region_code = ?`,
        [region]
      );
      connection.release();
      return settings[0] || null;
    } catch (error) {
      console.error('Error fetching regional settings:', error);
      throw error;
    }
  }

  /**
   * Get all regional settings
   */
  async getAllRegionalSettings() {
    try {
      const connection = await this.pool.getConnection();
      const [settings] = await connection.query(
        `SELECT * FROM regional_settings ORDER BY region_name`
      );
      connection.release();
      return settings;
    } catch (error) {
      console.error('Error fetching all regional settings:', error);
      throw error;
    }
  }
}

export default InternationalizationService;

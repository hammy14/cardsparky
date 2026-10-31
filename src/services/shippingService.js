/**
 * Shipping Service
 * Task 1197: Manages shipping label generation, carrier integration, and tracking
 */

import mysql from 'mysql2/promise';
import axios from 'axios';

class ShippingService {
  constructor() {
    this.pool = null;
    this.easypostApiKey = process.env.EASYPOST_API_KEY;
    this.easypostBaseUrl = 'https://api.easypost.com/v2';
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Get available carriers
   */
  async getCarriers() {
    try {
      const connection = await this.pool.getConnection();
      const [carriers] = await connection.query(
        `SELECT * FROM shipping_carriers WHERE is_active = TRUE ORDER BY name`
      );
      connection.release();
      return carriers;
    } catch (error) {
      console.error('Error fetching carriers:', error);
      throw error;
    }
  }

  /**
   * Get shipping rates for a shipment
   */
  async getShippingRates(fromZip, toZip, weightOz, serviceType = null) {
    try {
      const connection = await this.pool.getConnection();

      let query = `
        SELECT sr.*, sc.name as carrier_name, sc.code as carrier_code
        FROM shipping_rates sr
        JOIN shipping_carriers sc ON sr.carrier_id = sc.id
        WHERE sr.is_active = TRUE
        AND sr.from_zip = ? OR sr.from_zip IS NULL
        AND sr.to_zip = ? OR sr.to_zip IS NULL
      `;
      const params = [fromZip, toZip];

      if (serviceType) {
        query += ` AND sr.service_type = ?`;
        params.push(serviceType);
      }

      query += ` ORDER BY sr.base_rate ASC`;

      const [rates] = await connection.query(query, params);
      connection.release();

      // Calculate total rate based on weight
      return rates.map(rate => ({
        ...rate,
        total_rate: rate.base_rate + (rate.per_oz_rate * weightOz)
      }));
    } catch (error) {
      console.error('Error fetching shipping rates:', error);
      throw error;
    }
  }

  /**
   * Generate shipping label via EasyPost API
   */
  async generateLabel(orderId, carrierId, toAddress, fromAddress = null, weight = null) {
    try {
      const connection = await this.pool.getConnection();

      // Get carrier info
      const [carriers] = await connection.query(
        `SELECT * FROM shipping_carriers WHERE id = ?`,
        [carrierId]
      );

      if (carriers.length === 0) {
        throw new Error('Carrier not found');
      }

      const carrier = carriers[0];

      // Get order and shipping address
      const [orders] = await connection.query(
        `SELECT o.*, sa.* FROM orders o
         LEFT JOIN shipping_addresses sa ON o.id = sa.order_id
         WHERE o.id = ?`,
        [orderId]
      );

      if (orders.length === 0) {
        throw new Error('Order not found');
      }

      const order = orders[0];

      // Prepare shipment data for EasyPost
      const shipmentData = {
        shipment: {
          to_address: {
            name: `${toAddress.firstName} ${toAddress.lastName}`,
            street1: toAddress.address,
            city: toAddress.city,
            state: toAddress.state,
            zip: toAddress.zipCode,
            country: toAddress.country || 'US',
            email: toAddress.email,
            phone: toAddress.phone
          },
          from_address: fromAddress || {
            name: 'CardSparky',
            street1: process.env.WAREHOUSE_ADDRESS || '123 Main St',
            city: process.env.WAREHOUSE_CITY || 'New York',
            state: process.env.WAREHOUSE_STATE || 'NY',
            zip: process.env.WAREHOUSE_ZIP || '10001',
            country: 'US'
          },
          parcel: {
            length: weight?.length || 6,
            width: weight?.width || 4,
            height: weight?.height || 2,
            weight: weight?.oz || 4
          }
        }
      };

      // Create shipment via EasyPost
      const shipmentResponse = await axios.post(
        `${this.easypostBaseUrl}/shipments`,
        shipmentData,
        {
          auth: {
            username: this.easypostApiKey,
            password: ''
          }
        }
      );

      const shipment = shipmentResponse.data;

      // Get rate for selected carrier
      const rate = shipment.rates.find(r => r.carrier.toLowerCase() === carrier.code.toLowerCase());

      if (!rate) {
        throw new Error(`No rate available for ${carrier.name}`);
      }

      // Buy label
      const labelResponse = await axios.post(
        `${this.easypostBaseUrl}/shipments/${shipment.id}/buy`,
        { rate_id: rate.id },
        {
          auth: {
            username: this.easypostApiKey,
            password: ''
          }
        }
      );

      const labelData = labelResponse.data;

      // Save label to database
      const [labelResult] = await connection.query(
        `INSERT INTO shipping_labels 
         (order_id, carrier_id, label_id, tracking_number, label_url, weight_oz, 
          dimensions_length, dimensions_width, dimensions_height, service_type, rate_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'generated')`,
        [
          orderId,
          carrierId,
          labelData.id,
          labelData.tracking_code,
          labelData.label_download.pdf,
          weight?.oz || 4,
          weight?.length || 6,
          weight?.width || 4,
          weight?.height || 2,
          rate.service,
          rate.rate
        ]
      );

      connection.release();

      return {
        labelId: labelResult.insertId,
        trackingNumber: labelData.tracking_code,
        labelUrl: labelData.label_download.pdf,
        carrier: carrier.name,
        rate: rate.rate,
        estimatedDelivery: rate.est_delivery_date
      };
    } catch (error) {
      console.error('Error generating label:', error);
      throw error;
    }
  }

  /**
   * Get label details
   */
  async getLabel(labelId) {
    try {
      const connection = await this.pool.getConnection();

      const [labels] = await connection.query(
        `SELECT sl.*, sc.name as carrier_name, sc.code as carrier_code
         FROM shipping_labels sl
         JOIN shipping_carriers sc ON sl.carrier_id = sc.id
         WHERE sl.id = ?`,
        [labelId]
      );

      connection.release();

      if (labels.length === 0) {
        return null;
      }

      return labels[0];
    } catch (error) {
      console.error('Error fetching label:', error);
      throw error;
    }
  }

  /**
   * Get tracking information
   */
  async getTracking(trackingNumber, carrierId) {
    try {
      const connection = await this.pool.getConnection();

      // Get latest tracking events
      const [events] = await connection.query(
        `SELECT * FROM shipment_tracking
         WHERE tracking_number = ? AND carrier_id = ?
         ORDER BY timestamp DESC LIMIT 20`,
        [trackingNumber, carrierId]
      );

      connection.release();

      return events;
    } catch (error) {
      console.error('Error fetching tracking:', error);
      throw error;
    }
  }

  /**
   * Update tracking information from carrier
   */
  async updateTracking(labelId) {
    try {
      const connection = await this.pool.getConnection();

      // Get label info
      const [labels] = await connection.query(
        `SELECT * FROM shipping_labels WHERE id = ?`,
        [labelId]
      );

      if (labels.length === 0) {
        throw new Error('Label not found');
      }

      const label = labels[0];

      // Fetch tracking from EasyPost
      const trackingResponse = await axios.get(
        `${this.easypostBaseUrl}/trackers`,
        {
          params: {
            tracking_code: label.tracking_number,
            carrier: label.carrier_code
          },
          auth: {
            username: this.easypostApiKey,
            password: ''
          }
        }
      );

      const tracker = trackingResponse.data.trackers[0];

      if (tracker && tracker.tracking_details) {
        // Save tracking events
        for (let detail of tracker.tracking_details) {
          await connection.query(
            `INSERT INTO shipment_tracking 
             (label_id, tracking_number, carrier_id, status, location, timestamp, event_description)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE status = VALUES(status)`,
            [
              labelId,
              label.tracking_number,
              label.carrier_id,
              detail.status,
              detail.location,
              detail.datetime,
              detail.message
            ]
          );
        }

        // Update label status
        await connection.query(
          `UPDATE shipping_labels SET status = ? WHERE id = ?`,
          [tracker.status, labelId]
        );
      }

      connection.release();
      return tracker;
    } catch (error) {
      console.error('Error updating tracking:', error);
      throw error;
    }
  }

  /**
   * Create batch label generation
   */
  async createLabelBatch(userId, orderIds) {
    try {
      const connection = await this.pool.getConnection();

      const batchNumber = `BATCH-${Date.now()}`;

      const [batchResult] = await connection.query(
        `INSERT INTO label_batches (batch_number, user_id, total_labels, status)
         VALUES (?, ?, ?, 'pending')`,
        [batchNumber, userId, orderIds.length]
      );

      const batchId = batchResult.insertId;

      // Add items to batch
      for (let orderId of orderIds) {
        await connection.query(
          `INSERT INTO label_batch_items (batch_id, order_id, status)
           VALUES (?, ?, 'pending')`,
          [batchId, orderId]
        );
      }

      connection.release();

      return {
        batchId,
        batchNumber,
        totalLabels: orderIds.length
      };
    } catch (error) {
      console.error('Error creating label batch:', error);
      throw error;
    }
  }

  /**
   * Get batch status
   */
  async getBatchStatus(batchId) {
    try {
      const connection = await this.pool.getConnection();

      const [batches] = await connection.query(
        `SELECT * FROM label_batches WHERE id = ?`,
        [batchId]
      );

      if (batches.length === 0) {
        connection.release();
        return null;
      }

      const batch = batches[0];

      // Get batch items
      const [items] = await connection.query(
        `SELECT * FROM label_batch_items WHERE batch_id = ?`,
        [batchId]
      );

      connection.release();

      return {
        ...batch,
        items
      };
    } catch (error) {
      console.error('Error fetching batch status:', error);
      throw error;
    }
  }

  /**
   * Void a label
   */
  async voidLabel(labelId) {
    try {
      const connection = await this.pool.getConnection();

      const [labels] = await connection.query(
        `SELECT * FROM shipping_labels WHERE id = ?`,
        [labelId]
      );

      if (labels.length === 0) {
        throw new Error('Label not found');
      }

      const label = labels[0];

      // Void via EasyPost
      await axios.post(
        `${this.easypostBaseUrl}/shipments/${label.label_id}/void`,
        {},
        {
          auth: {
            username: this.easypostApiKey,
            password: ''
          }
        }
      );

      // Update status
      await connection.query(
        `UPDATE shipping_labels SET status = 'voided' WHERE id = ?`,
        [labelId]
      );

      connection.release();

      return { success: true, labelId };
    } catch (error) {
      console.error('Error voiding label:', error);
      throw error;
    }
  }

  /**
   * Download label PDF
   */
  async downloadLabel(labelId) {
    try {
      const connection = await this.pool.getConnection();

      const [labels] = await connection.query(
        `SELECT * FROM shipping_labels WHERE id = ?`,
        [labelId]
      );

      connection.release();

      if (labels.length === 0) {
        throw new Error('Label not found');
      }

      const label = labels[0];

      // Fetch PDF from URL
      const response = await axios.get(label.label_url, {
        responseType: 'arraybuffer'
      });

      return response.data;
    } catch (error) {
      console.error('Error downloading label:', error);
      throw error;
    }
  }
}

export default ShippingService;

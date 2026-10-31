/**
 * QR Code Scan Service
 * Task 1231: QR code scanning for certificates
 */

import mysql from 'mysql2/promise';

class QRScanService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Parse QR code data
   */
  parseQRCode(qrData) {
    try {
      // QR format: grader:certNumber (e.g., PSA:12345678)
      const [grader, certNumber] = qrData.split(':');
      
      if (!grader || !certNumber) {
        throw new Error('Invalid QR code format');
      }

      return {
        grader: grader.toUpperCase(),
        certNumber: certNumber.trim()
      };
    } catch (error) {
      console.error('Error parsing QR code:', error);
      throw error;
    }
  }

  /**
   * Record QR scan
   */
  async recordScan(sellerId, qrData, scanLocation = null) {
    try {
      const connection = await this.pool.getConnection();

      const parsed = this.parseQRCode(qrData);

      const [result] = await connection.query(
        `INSERT INTO qr_scans (seller_id, grader, cert_number, scan_location, scanned_at)
         VALUES (?, ?, ?, ?, NOW())`,
        [sellerId, parsed.grader, parsed.certNumber, scanLocation]
      );

      connection.release();

      return {
        scanId: result.insertId,
        ...parsed,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('Error recording QR scan:', error);
      throw error;
    }
  }

  /**
   * Get scan history
   */
  async getScanHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [scans] = await connection.query(
        `SELECT * FROM qr_scans WHERE seller_id = ? ORDER BY scanned_at DESC LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return scans;
    } catch (error) {
      console.error('Error fetching scan history:', error);
      throw error;
    }
  }

  /**
   * Get scan statistics
   */
  async getScanStatistics(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [stats] = await connection.query(
        `SELECT 
          COUNT(*) as total_scans,
          COUNT(DISTINCT grader) as unique_graders,
          COUNT(DISTINCT cert_number) as unique_certs,
          MAX(scanned_at) as last_scan
         FROM qr_scans WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      return stats[0];
    } catch (error) {
      console.error('Error fetching scan statistics:', error);
      throw error;
    }
  }

  /**
   * Verify scanned certificate
   */
  async verifyScan(scanId) {
    try {
      const connection = await this.pool.getConnection();

      const [scan] = await connection.query(
        `SELECT * FROM qr_scans WHERE id = ?`,
        [scanId]
      );

      if (scan.length === 0) {
        connection.release();
        return null;
      }

      const scanData = scan[0];
      const tableName = `${scanData.grader.toLowerCase()}_certificates`;

      const [cert] = await connection.query(
        `SELECT * FROM ${tableName} WHERE cert_number = ?`,
        [scanData.cert_number]
      );

      connection.release();

      if (cert.length === 0) {
        return {
          scanId,
          valid: false,
          reason: 'Certificate not found'
        };
      }

      const certData = cert[0];

      return {
        scanId,
        valid: !certData.is_flagged && certData.verification_status === 'verified',
        certificate: {
          certNumber: scanData.cert_number,
          grader: scanData.grader,
          cardName: certData.card_name,
          grade: certData.grade,
          isFlagged: certData.is_flagged,
          flagReason: certData.flag_reason
        }
      };
    } catch (error) {
      console.error('Error verifying scan:', error);
      throw error;
    }
  }
}

export default QRScanService;

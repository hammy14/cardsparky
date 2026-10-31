/**
 * Certificate Verification Service
 * Tasks 1227-1230: PSA, BGS, SGC, CGC cert number lookup
 */

import mysql from 'mysql2/promise';

class CertVerificationService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Lookup PSA certificate
   */
  async lookupPSACert(certNumber) {
    try {
      const connection = await this.pool.getConnection();

      const [cert] = await connection.query(
        `SELECT * FROM psa_certificates WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return null;
      }

      return {
        grader: 'PSA',
        ...cert[0],
        certData: JSON.parse(cert[0].cert_data)
      };
    } catch (error) {
      console.error('Error looking up PSA cert:', error);
      throw error;
    }
  }

  /**
   * Lookup BGS certificate
   */
  async lookupBGSCert(certNumber) {
    try {
      const connection = await this.pool.getConnection();

      const [cert] = await connection.query(
        `SELECT * FROM bgs_certificates WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return null;
      }

      return {
        grader: 'BGS',
        ...cert[0],
        certData: JSON.parse(cert[0].cert_data)
      };
    } catch (error) {
      console.error('Error looking up BGS cert:', error);
      throw error;
    }
  }

  /**
   * Lookup SGC certificate
   */
  async lookupSGCCert(certNumber) {
    try {
      const connection = await this.pool.getConnection();

      const [cert] = await connection.query(
        `SELECT * FROM sgc_certificates WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return null;
      }

      return {
        grader: 'SGC',
        ...cert[0],
        certData: JSON.parse(cert[0].cert_data)
      };
    } catch (error) {
      console.error('Error looking up SGC cert:', error);
      throw error;
    }
  }

  /**
   * Lookup CGC certificate
   */
  async lookupCGCCert(certNumber) {
    try {
      const connection = await this.pool.getConnection();

      const [cert] = await connection.query(
        `SELECT * FROM cgc_certificates WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return null;
      }

      return {
        grader: 'CGC',
        ...cert[0],
        certData: JSON.parse(cert[0].cert_data)
      };
    } catch (error) {
      console.error('Error looking up CGC cert:', error);
      throw error;
    }
  }

  /**
   * Lookup certificate by any grader
   */
  async lookupCertificate(certNumber) {
    try {
      // Try all graders
      const [psa, bgs, sgc, cgc] = await Promise.all([
        this.lookupPSACert(certNumber),
        this.lookupBGSCert(certNumber),
        this.lookupSGCCert(certNumber),
        this.lookupCGCCert(certNumber)
      ]);

      return psa || bgs || sgc || cgc || null;
    } catch (error) {
      console.error('Error looking up certificate:', error);
      throw error;
    }
  }

  /**
   * Get certificate details
   */
  async getCertificateDetails(certNumber, grader) {
    try {
      const connection = await this.pool.getConnection();

      const tableName = `${grader.toLowerCase()}_certificates`;

      const [cert] = await connection.query(
        `SELECT * FROM ${tableName} WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return null;
      }

      const certData = cert[0];
      return {
        certNumber,
        grader,
        cardName: certData.card_name,
        cardYear: certData.card_year,
        grade: certData.grade,
        subGrades: JSON.parse(certData.sub_grades || '{}'),
        certData: JSON.parse(certData.cert_data || '{}'),
        issuedDate: certData.issued_date,
        verificationStatus: certData.verification_status,
        isFlagged: certData.is_flagged,
        flagReason: certData.flag_reason
      };
    } catch (error) {
      console.error('Error getting certificate details:', error);
      throw error;
    }
  }

  /**
   * Verify certificate authenticity
   */
  async verifyCertificate(certNumber, grader) {
    try {
      const connection = await this.pool.getConnection();

      const tableName = `${grader.toLowerCase()}_certificates`;

      const [cert] = await connection.query(
        `SELECT * FROM ${tableName} WHERE cert_number = ?`,
        [certNumber]
      );

      connection.release();

      if (cert.length === 0) {
        return {
          valid: false,
          reason: 'Certificate not found'
        };
      }

      const certData = cert[0];

      // Check if flagged
      if (certData.is_flagged) {
        return {
          valid: false,
          reason: certData.flag_reason || 'Certificate flagged as suspicious'
        };
      }

      // Check verification status
      if (certData.verification_status !== 'verified') {
        return {
          valid: false,
          reason: `Certificate status: ${certData.verification_status}`
        };
      }

      return {
        valid: true,
        certificate: {
          certNumber,
          grader,
          cardName: certData.card_name,
          grade: certData.grade,
          issuedDate: certData.issued_date
        }
      };
    } catch (error) {
      console.error('Error verifying certificate:', error);
      throw error;
    }
  }

  /**
   * Flag certificate as suspicious
   */
  async flagCertificate(certNumber, grader, reason) {
    try {
      const connection = await this.pool.getConnection();

      const tableName = `${grader.toLowerCase()}_certificates`;

      await connection.query(
        `UPDATE ${tableName} SET is_flagged = 1, flag_reason = ? WHERE cert_number = ?`,
        [reason, certNumber]
      );

      // Record flag
      await connection.query(
        `INSERT INTO cert_flags (cert_number, grader, reason, flagged_at)
         VALUES (?, ?, ?, NOW())`,
        [certNumber, grader, reason]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error flagging certificate:', error);
      throw error;
    }
  }

  /**
   * Get certificate history
   */
  async getCertificateHistory(certNumber, grader) {
    try {
      const connection = await this.pool.getConnection();

      const [history] = await connection.query(
        `SELECT * FROM cert_history WHERE cert_number = ? AND grader = ? ORDER BY recorded_at DESC`,
        [certNumber, grader]
      );

      connection.release();

      return history;
    } catch (error) {
      console.error('Error fetching certificate history:', error);
      throw error;
    }
  }
}

export default CertVerificationService;

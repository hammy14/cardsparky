/**
 * Seller Verification Service
 * Task 1200: Manages seller verification workflow (Identity, Address, Payment)
 */

import mysql from 'mysql2/promise';
import crypto from 'crypto';

class SellerVerificationService {
  constructor() {
    this.pool = null;
  }

  async initialize(dbConfig) {
    this.pool = await mysql.createPool(dbConfig);
  }

  /**
   * Start verification process for seller
   */
  async startVerification(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Check if verification already exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      let verificationId;

      if (existing.length > 0) {
        verificationId = existing[0].id;
      } else {
        const [result] = await connection.query(
          `INSERT INTO seller_verification (seller_id, verification_status, current_step) 
           VALUES (?, 'pending', 1)`,
          [sellerId]
        );
        verificationId = result.insertId;
      }

      connection.release();
      return { id: verificationId, sellerId, status: 'pending', currentStep: 1 };
    } catch (error) {
      console.error('Error starting verification:', error);
      throw error;
    }
  }

  /**
   * Get verification status
   */
  async getVerificationStatus(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [verification] = await connection.query(
        `SELECT * FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      connection.release();

      if (verification.length === 0) {
        return null;
      }

      return verification[0];
    } catch (error) {
      console.error('Error fetching verification status:', error);
      throw error;
    }
  }

  /**
   * Submit Step 1 - Identity Verification
   */
  async submitIdentityVerification(sellerId, identityData) {
    try {
      const connection = await this.pool.getConnection();

      const {
        firstName,
        lastName,
        email,
        phone,
        dateOfBirth,
        governmentIdType,
        governmentIdNumber,
        governmentIdDocumentUrl
      } = identityData;

      // Get verification record
      const [verification] = await connection.query(
        `SELECT id FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      if (verification.length === 0) {
        connection.release();
        throw new Error('Verification not started');
      }

      const verificationId = verification[0].id;

      // Check if step 1 already exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_verification_step1_identity WHERE verification_id = ?`,
        [verificationId]
      );

      if (existing.length > 0) {
        // Update existing
        await connection.query(
          `UPDATE seller_verification_step1_identity 
           SET first_name = ?, last_name = ?, email = ?, phone = ?, 
               date_of_birth = ?, government_id_type = ?, government_id_number = ?,
               government_id_document_url = ?
           WHERE verification_id = ?`,
          [
            firstName, lastName, email, phone, dateOfBirth,
            governmentIdType, governmentIdNumber, governmentIdDocumentUrl,
            verificationId
          ]
        );
      } else {
        // Create new
        await connection.query(
          `INSERT INTO seller_verification_step1_identity 
           (verification_id, seller_id, first_name, last_name, email, phone, 
            date_of_birth, government_id_type, government_id_number, government_id_document_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            verificationId, sellerId, firstName, lastName, email, phone,
            dateOfBirth, governmentIdType, governmentIdNumber, governmentIdDocumentUrl
          ]
        );
      }

      // Record audit
      await connection.query(
        `INSERT INTO seller_verification_audit 
         (verification_id, seller_id, step_number, action, details)
         VALUES (?, ?, 1, 'submitted', ?)`,
        [verificationId, sellerId, JSON.stringify({ governmentIdType })]
      );

      connection.release();
      return { verificationId, step: 1, submitted: true };
    } catch (error) {
      console.error('Error submitting identity verification:', error);
      throw error;
    }
  }

  /**
   * Submit Step 2 - Address Verification
   */
  async submitAddressVerification(sellerId, addressData) {
    try {
      const connection = await this.pool.getConnection();

      const {
        streetAddress,
        city,
        stateProvince,
        postalCode,
        country,
        addressType,
        addressProofDocumentUrl
      } = addressData;

      // Get verification record
      const [verification] = await connection.query(
        `SELECT id FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      if (verification.length === 0) {
        connection.release();
        throw new Error('Verification not started');
      }

      const verificationId = verification[0].id;

      // Check if step 2 already exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_verification_step2_address WHERE verification_id = ?`,
        [verificationId]
      );

      if (existing.length > 0) {
        // Update existing
        await connection.query(
          `UPDATE seller_verification_step2_address 
           SET street_address = ?, city = ?, state_province = ?, postal_code = ?,
               country = ?, address_type = ?, address_proof_document_url = ?
           WHERE verification_id = ?`,
          [
            streetAddress, city, stateProvince, postalCode,
            country, addressType, addressProofDocumentUrl,
            verificationId
          ]
        );
      } else {
        // Create new
        await connection.query(
          `INSERT INTO seller_verification_step2_address 
           (verification_id, seller_id, street_address, city, state_province, postal_code,
            country, address_type, address_proof_document_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            verificationId, sellerId, streetAddress, city, stateProvince, postalCode,
            country, addressType, addressProofDocumentUrl
          ]
        );
      }

      // Record audit
      await connection.query(
        `INSERT INTO seller_verification_audit 
         (verification_id, seller_id, step_number, action, details)
         VALUES (?, ?, 2, 'submitted', ?)`,
        [verificationId, sellerId, JSON.stringify({ country, addressType })]
      );

      connection.release();
      return { verificationId, step: 2, submitted: true };
    } catch (error) {
      console.error('Error submitting address verification:', error);
      throw error;
    }
  }

  /**
   * Submit Step 3 - Payment Verification
   */
  async submitPaymentVerification(sellerId, paymentData) {
    try {
      const connection = await this.pool.getConnection();

      const {
        paymentMethodType,
        accountHolderName,
        accountLastFour,
        bankName,
        routingNumber,
        accountNumber
      } = paymentData;

      // Get verification record
      const [verification] = await connection.query(
        `SELECT id FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      if (verification.length === 0) {
        connection.release();
        throw new Error('Verification not started');
      }

      const verificationId = verification[0].id;

      // Encrypt account number
      const encryptedAccountNumber = this.encryptAccountNumber(accountNumber);

      // Check if step 3 already exists
      const [existing] = await connection.query(
        `SELECT id FROM seller_verification_step3_payment WHERE verification_id = ?`,
        [verificationId]
      );

      if (existing.length > 0) {
        // Update existing
        await connection.query(
          `UPDATE seller_verification_step3_payment 
           SET payment_method_type = ?, account_holder_name = ?, account_last_four = ?,
               bank_name = ?, routing_number = ?, account_number_encrypted = ?
           WHERE verification_id = ?`,
          [
            paymentMethodType, accountHolderName, accountLastFour,
            bankName, routingNumber, encryptedAccountNumber,
            verificationId
          ]
        );
      } else {
        // Create new
        await connection.query(
          `INSERT INTO seller_verification_step3_payment 
           (verification_id, seller_id, payment_method_type, account_holder_name, 
            account_last_four, bank_name, routing_number, account_number_encrypted)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            verificationId, sellerId, paymentMethodType, accountHolderName,
            accountLastFour, bankName, routingNumber, encryptedAccountNumber
          ]
        );
      }

      // Record audit
      await connection.query(
        `INSERT INTO seller_verification_audit 
         (verification_id, seller_id, step_number, action, details)
         VALUES (?, ?, 3, 'submitted', ?)`,
        [verificationId, sellerId, JSON.stringify({ paymentMethodType })]
      );

      connection.release();
      return { verificationId, step: 3, submitted: true };
    } catch (error) {
      console.error('Error submitting payment verification:', error);
      throw error;
    }
  }

  /**
   * Complete verification process
   */
  async completeVerification(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Check all steps are submitted
      const [verification] = await connection.query(
        `SELECT id FROM seller_verification WHERE seller_id = ?`,
        [sellerId]
      );

      if (verification.length === 0) {
        connection.release();
        throw new Error('Verification not found');
      }

      const verificationId = verification[0].id;

      const [step1] = await connection.query(
        `SELECT id FROM seller_verification_step1_identity WHERE verification_id = ?`,
        [verificationId]
      );

      const [step2] = await connection.query(
        `SELECT id FROM seller_verification_step2_address WHERE verification_id = ?`,
        [verificationId]
      );

      const [step3] = await connection.query(
        `SELECT id FROM seller_verification_step3_payment WHERE verification_id = ?`,
        [verificationId]
      );

      if (step1.length === 0 || step2.length === 0 || step3.length === 0) {
        connection.release();
        throw new Error('Not all verification steps completed');
      }

      // Update verification status
      await connection.query(
        `UPDATE seller_verification 
         SET verification_status = 'approved', completed_at = NOW()
         WHERE id = ?`,
        [verificationId]
      );

      // Record audit
      await connection.query(
        `INSERT INTO seller_verification_audit 
         (verification_id, seller_id, step_number, action, details)
         VALUES (?, ?, 0, 'completed', ?)`,
        [verificationId, sellerId, JSON.stringify({ status: 'approved' })]
      );

      connection.release();
      return { verificationId, status: 'approved', completed: true };
    } catch (error) {
      console.error('Error completing verification:', error);
      throw error;
    }
  }

  /**
   * Reject verification
   */
  async rejectVerification(sellerId, reason) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE seller_verification 
         SET verification_status = 'rejected', rejection_reason = ?
         WHERE seller_id = ?`,
        [reason, sellerId]
      );

      connection.release();
      return { sellerId, status: 'rejected', reason };
    } catch (error) {
      console.error('Error rejecting verification:', error);
      throw error;
    }
  }

  /**
   * Encrypt account number for storage
   */
  encryptAccountNumber(accountNumber) {
    const cipher = crypto.createCipher('aes-256-cbc', process.env.ENCRYPTION_KEY || 'default-key');
    let encrypted = cipher.update(accountNumber, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  /**
   * Get verification audit trail
   */
  async getVerificationAudit(sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [audit] = await connection.query(
        `SELECT * FROM seller_verification_audit 
         WHERE seller_id = ? 
         ORDER BY created_at DESC`,
        [sellerId]
      );

      connection.release();
      return audit;
    } catch (error) {
      console.error('Error fetching verification audit:', error);
      throw error;
    }
  }
}

export default SellerVerificationService;

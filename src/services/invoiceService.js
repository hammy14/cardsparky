/**
 * Invoice Service
 * Task 1208: Generates and manages invoices for subscriptions
 */

import mysql from 'mysql2/promise';
import PDFDocument from 'pdfkit';
import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

class InvoiceService {
  constructor() {
    this.pool = null;
    this.emailTransporter = null;
  }

  async initialize(dbConfig, emailConfig) {
    this.pool = await mysql.createPool(dbConfig);
    
    if (emailConfig) {
      this.emailTransporter = nodemailer.createTransport(emailConfig);
    }
  }

  /**
   * Generate invoice number
   */
  async generateInvoiceNumber() {
    const connection = await this.pool.getConnection();
    
    const [result] = await connection.query(
      `SELECT COUNT(*) as count FROM invoices WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 YEAR)`
    );

    connection.release();

    const year = new Date().getFullYear();
    const count = result[0].count + 1;
    
    return `INV-${year}-${String(count).padStart(5, '0')}`;
  }

  /**
   * Create invoice
   */
  async createInvoice(subscriptionId, sellerId, billingPeriodStart, billingPeriodEnd, items = []) {
    try {
      const connection = await this.pool.getConnection();

      // Get subscription details
      const [subscriptions] = await connection.query(
        `SELECT ss.*, sp.plan_name, sp.monthly_price FROM seller_subscriptions ss
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE ss.id = ? AND ss.seller_id = ?`,
        [subscriptionId, sellerId]
      );

      if (subscriptions.length === 0) {
        connection.release();
        throw new Error('Subscription not found');
      }

      const subscription = subscriptions[0];
      const invoiceNumber = await this.generateInvoiceNumber();

      // Calculate totals
      let subtotal = subscription.monthly_price;
      items.forEach(item => {
        subtotal += item.amount;
      });

      const tax = subtotal * 0.1; // 10% tax
      const total = subtotal + tax;

      // Create invoice
      const [result] = await connection.query(
        `INSERT INTO invoices 
         (subscription_id, seller_id, invoice_number, billing_period_start, billing_period_end, subtotal, tax, total, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
        [subscriptionId, sellerId, invoiceNumber, billingPeriodStart, billingPeriodEnd, subtotal, tax, total]
      );

      connection.release();

      return {
        invoiceId: result.insertId,
        invoiceNumber,
        subtotal,
        tax,
        total
      };
    } catch (error) {
      console.error('Error creating invoice:', error);
      throw error;
    }
  }

  /**
   * Generate invoice PDF
   */
  async generateInvoicePDF(invoiceId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      // Get invoice details
      const [invoices] = await connection.query(
        `SELECT i.*, ss.seller_id, sp.plan_name FROM invoices i
         JOIN seller_subscriptions ss ON i.subscription_id = ss.id
         JOIN subscription_plans sp ON ss.plan_id = sp.id
         WHERE i.id = ? AND i.seller_id = ?`,
        [invoiceId, sellerId]
      );

      if (invoices.length === 0) {
        connection.release();
        throw new Error('Invoice not found');
      }

      const invoice = invoices[0];

      // Create PDF
      const doc = new PDFDocument();
      const filename = `invoice-${invoice.invoice_number}.pdf`;
      const filepath = path.join('/tmp', filename);
      const stream = fs.createWriteStream(filepath);

      doc.pipe(stream);

      // Header
      doc.fontSize(20).text('INVOICE', 100, 100);
      doc.fontSize(10).text(`Invoice #: ${invoice.invoice_number}`, 100, 130);
      doc.text(`Date: ${new Date(invoice.created_at).toLocaleDateString()}`, 100, 145);
      doc.text(`Billing Period: ${invoice.billing_period_start} to ${invoice.billing_period_end}`, 100, 160);

      // Items
      doc.fontSize(12).text('Items', 100, 220);
      doc.fontSize(10);
      doc.text(`${invoice.plan_name}`, 100, 240);
      doc.text(`$${invoice.subtotal.toFixed(2)}`, 400, 240);

      // Totals
      doc.fontSize(10);
      doc.text(`Subtotal: $${invoice.subtotal.toFixed(2)}`, 100, 300);
      doc.text(`Tax (10%): $${invoice.tax.toFixed(2)}`, 100, 320);
      doc.fontSize(12).text(`Total: $${invoice.total.toFixed(2)}`, 100, 350);

      doc.end();

      // Wait for stream to finish
      await new Promise((resolve, reject) => {
        stream.on('finish', resolve);
        stream.on('error', reject);
      });

      // Store PDF URL
      const pdfUrl = `/invoices/${filename}`;
      await connection.query(
        `UPDATE invoices SET pdf_url = ? WHERE id = ?`,
        [pdfUrl, invoiceId]
      );

      connection.release();

      return {
        invoiceId,
        pdfUrl,
        filepath
      };
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw error;
    }
  }

  /**
   * Send invoice email
   */
  async sendInvoiceEmail(invoiceId, sellerId, sellerEmail) {
    try {
      const connection = await this.pool.getConnection();

      // Get invoice
      const [invoices] = await connection.query(
        `SELECT * FROM invoices WHERE id = ? AND seller_id = ?`,
        [invoiceId, sellerId]
      );

      if (invoices.length === 0) {
        connection.release();
        throw new Error('Invoice not found');
      }

      const invoice = invoices[0];

      // Generate PDF if not exists
      if (!invoice.pdf_url) {
        await this.generateInvoicePDF(invoiceId, sellerId);
      }

      // Send email
      if (this.emailTransporter) {
        await this.emailTransporter.sendMail({
          from: 'billing@cardsparky.com',
          to: sellerEmail,
          subject: `Invoice ${invoice.invoice_number}`,
          html: `
            <h2>Invoice ${invoice.invoice_number}</h2>
            <p>Billing Period: ${invoice.billing_period_start} to ${invoice.billing_period_end}</p>
            <p>Total: $${invoice.total.toFixed(2)}</p>
            <p>Please find your invoice attached.</p>
          `,
          attachments: [
            {
              filename: `invoice-${invoice.invoice_number}.pdf`,
              path: `/tmp/invoice-${invoice.invoice_number}.pdf`
            }
          ]
        });
      }

      // Update status
      await connection.query(
        `UPDATE invoices SET status = 'sent' WHERE id = ?`,
        [invoiceId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error sending invoice email:', error);
      throw error;
    }
  }

  /**
   * Get invoice
   */
  async getInvoice(invoiceId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      const [invoices] = await connection.query(
        `SELECT * FROM invoices WHERE id = ? AND seller_id = ?`,
        [invoiceId, sellerId]
      );

      connection.release();

      return invoices.length > 0 ? invoices[0] : null;
    } catch (error) {
      console.error('Error fetching invoice:', error);
      throw error;
    }
  }

  /**
   * Get invoice history
   */
  async getInvoiceHistory(sellerId, limit = 50) {
    try {
      const connection = await this.pool.getConnection();

      const [invoices] = await connection.query(
        `SELECT * FROM invoices 
         WHERE seller_id = ? 
         ORDER BY created_at DESC 
         LIMIT ?`,
        [sellerId, limit]
      );

      connection.release();

      return invoices;
    } catch (error) {
      console.error('Error fetching invoice history:', error);
      throw error;
    }
  }

  /**
   * Download invoice
   */
  async downloadInvoice(invoiceId, sellerId) {
    try {
      const invoice = await this.getInvoice(invoiceId, sellerId);

      if (!invoice || !invoice.pdf_url) {
        throw new Error('Invoice not found or PDF not generated');
      }

      return {
        filename: `invoice-${invoice.invoice_number}.pdf`,
        url: invoice.pdf_url
      };
    } catch (error) {
      console.error('Error downloading invoice:', error);
      throw error;
    }
  }

  /**
   * Mark invoice as paid
   */
  async markInvoiceAsPaid(invoiceId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE invoices SET status = 'paid' WHERE id = ? AND seller_id = ?`,
        [invoiceId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error marking invoice as paid:', error);
      throw error;
    }
  }

  /**
   * Cancel invoice
   */
  async cancelInvoice(invoiceId, sellerId) {
    try {
      const connection = await this.pool.getConnection();

      await connection.query(
        `UPDATE invoices SET status = 'cancelled' WHERE id = ? AND seller_id = ?`,
        [invoiceId, sellerId]
      );

      connection.release();

      return { success: true };
    } catch (error) {
      console.error('Error cancelling invoice:', error);
      throw error;
    }
  }

  /**
   * Get invoices by status
   */
  async getInvoicesByStatus(sellerId, status) {
    try {
      const connection = await this.pool.getConnection();

      const [invoices] = await connection.query(
        `SELECT * FROM invoices 
         WHERE seller_id = ? AND status = ? 
         ORDER BY created_at DESC`,
        [sellerId, status]
      );

      connection.release();

      return invoices;
    } catch (error) {
      console.error('Error fetching invoices by status:', error);
      throw error;
    }
  }
}

export default InvoiceService;

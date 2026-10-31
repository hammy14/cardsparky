/**
 * Certificate Verification API Routes
 * Tasks 1227-1230: PSA, BGS, SGC, CGC cert lookup
 * Task 1231: QR code scanning
 * Task 1232: Cert details
 */

import express from 'express';
import CertVerificationService from '../src/services/certVerificationService.js';
import QRScanService from '../src/services/qrScanService.js';

const router = express.Router();
const certService = new CertVerificationService();
const qrService = new QRScanService();

export function initializeCertRoutes(dbConfig) {
  certService.initialize(dbConfig);
  qrService.initialize(dbConfig);
}

// Certificate Lookup Endpoints
router.get('/psa/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const cert = await certService.lookupPSACert(certNumber);
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to lookup certificate' });
  }
});

router.get('/bgs/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const cert = await certService.lookupBGSCert(certNumber);
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to lookup certificate' });
  }
});

router.get('/sgc/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const cert = await certService.lookupSGCCert(certNumber);
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to lookup certificate' });
  }
});

router.get('/cgc/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const cert = await certService.lookupCGCCert(certNumber);
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to lookup certificate' });
  }
});

router.get('/lookup/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const cert = await certService.lookupCertificate(certNumber);
    if (!cert) return res.status(404).json({ error: 'Certificate not found' });
    res.json(cert);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to lookup certificate' });
  }
});

// Certificate Details
router.get('/details/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const { grader } = req.query;
    if (!grader) return res.status(400).json({ error: 'Grader required' });
    const details = await certService.getCertificateDetails(certNumber, grader);
    if (!details) return res.status(404).json({ error: 'Certificate not found' });
    res.json(details);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch certificate details' });
  }
});

// Certificate Verification
router.post('/verify', async (req, res) => {
  try {
    const { certNumber, grader } = req.body;
    if (!certNumber || !grader) return res.status(400).json({ error: 'Certificate number and grader required' });
    const result = await certService.verifyCertificate(certNumber, grader);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to verify certificate' });
  }
});

// Flag Certificate
router.post('/flag', async (req, res) => {
  try {
    const { certNumber, grader, reason } = req.body;
    if (!certNumber || !grader || !reason) return res.status(400).json({ error: 'Missing required fields' });
    const result = await certService.flagCertificate(certNumber, grader, reason);
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to flag certificate' });
  }
});

// Certificate History
router.get('/history/:certNumber', async (req, res) => {
  try {
    const { certNumber } = req.params;
    const { grader } = req.query;
    if (!grader) return res.status(400).json({ error: 'Grader required' });
    const history = await certService.getCertificateHistory(certNumber, grader);
    res.json(history);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch certificate history' });
  }
});

// QR Code Scanning
router.post('/qr/scan', async (req, res) => {
  try {
    const { sellerId, qrData, scanLocation } = req.body;
    if (!sellerId || !qrData) return res.status(400).json({ error: 'Seller ID and QR data required' });
    const scan = await qrService.recordScan(parseInt(sellerId), qrData, scanLocation);
    res.status(201).json(scan);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to record QR scan' });
  }
});

router.get('/qr/history', async (req, res) => {
  try {
    const { sellerId, limit = 50 } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const history = await qrService.getScanHistory(parseInt(sellerId), parseInt(limit));
    res.json(history);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch scan history' });
  }
});

router.get('/qr/statistics', async (req, res) => {
  try {
    const { sellerId } = req.query;
    if (!sellerId) return res.status(400).json({ error: 'Seller ID required' });
    const stats = await qrService.getScanStatistics(parseInt(sellerId));
    res.json(stats);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch scan statistics' });
  }
});

router.post('/qr/verify', async (req, res) => {
  try {
    const { scanId } = req.body;
    if (!scanId) return res.status(400).json({ error: 'Scan ID required' });
    const result = await qrService.verifyScan(parseInt(scanId));
    res.json(result);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to verify scan' });
  }
});

export default router;

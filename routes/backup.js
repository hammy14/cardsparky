/**
 * Backup & Disaster Recovery Routes
 * Task 1336: Backup and disaster recovery routes
 */

import express from 'express';
import backupService from '../src/services/backupService.js';

const router = express.Router();

/**
 * Initialize backup service
 */
router.post('/initialize', (req, res) => {
  try {
    backupService.initialize();
    res.json({ success: true, message: 'Backup service initialized' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/create
 * Create backup
 */
router.post('/create', async (req, res) => {
  try {
    const { data, options } = req.body;

    if (!data) {
      return res.status(400).json({ error: 'data is required' });
    }

    const backup = await backupService.createBackup(data, options);
    res.json({ success: true, backup });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/backups
 * Get all backups
 */
router.get('/backups', (req, res) => {
  try {
    const backups = backupService.getAllBackups();
    res.json({ success: true, backups });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/backups/:backupId
 * Get backup
 */
router.get('/backups/:backupId', (req, res) => {
  try {
    const backup = backupService.getBackup(req.params.backupId);

    if (!backup) {
      return res.status(404).json({ error: 'Backup not found' });
    }

    res.json({ success: true, backup });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/backups/type/:type
 * Get backups by type
 */
router.get('/backups/type/:type', (req, res) => {
  try {
    const backups = backupService.getBackupsByType(req.params.type);
    res.json({ success: true, backups });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/backup/backups/:backupId
 * Delete backup
 */
router.delete('/backups/:backupId', (req, res) => {
  try {
    const result = backupService.deleteBackup(req.params.backupId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/backups/:backupId/verify
 * Verify backup integrity
 */
router.post('/backups/:backupId/verify', (req, res) => {
  try {
    const result = backupService.verifyBackupIntegrity(req.params.backupId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/recovery-points
 * Create recovery point
 */
router.post('/recovery-points', (req, res) => {
  try {
    const { backupId, options } = req.body;

    if (!backupId) {
      return res.status(400).json({ error: 'backupId is required' });
    }

    const recoveryPoint = backupService.createRecoveryPoint(backupId, options);
    res.json({ success: true, recoveryPoint });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/recovery-points
 * Get all recovery points
 */
router.get('/recovery-points', (req, res) => {
  try {
    const recoveryPoints = backupService.getAllRecoveryPoints();
    res.json({ success: true, recoveryPoints });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/recovery-points/:recoveryPointId
 * Get recovery point
 */
router.get('/recovery-points/:recoveryPointId', (req, res) => {
  try {
    const recoveryPoint = backupService.getRecoveryPoint(req.params.recoveryPointId);

    if (!recoveryPoint) {
      return res.status(404).json({ error: 'Recovery point not found' });
    }

    res.json({ success: true, recoveryPoint });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/recovery-points/:recoveryPointId/test
 * Test recovery point
 */
router.post('/recovery-points/:recoveryPointId/test', async (req, res) => {
  try {
    const result = await backupService.testRecoveryPoint(req.params.recoveryPointId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/recover
 * Recover from backup
 */
router.post('/recover', async (req, res) => {
  try {
    const { backupId, options } = req.body;

    if (!backupId) {
      return res.status(400).json({ error: 'backupId is required' });
    }

    const result = await backupService.recoverFromBackup(backupId, options);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/backup/recover/:recoveryId/rollback
 * Rollback recovery
 */
router.post('/recover/:recoveryId/rollback', async (req, res) => {
  try {
    const result = await backupService.rollbackRecovery(req.params.recoveryId);
    res.json({ success: true, result });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/schedules
 * Get all backup schedules
 */
router.get('/schedules', (req, res) => {
  try {
    const schedules = backupService.getAllBackupSchedules();
    res.json({ success: true, schedules });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/schedules/:scheduleId
 * Get backup schedule
 */
router.get('/schedules/:scheduleId', (req, res) => {
  try {
    const schedule = backupService.getBackupSchedule(req.params.scheduleId);

    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    res.json({ success: true, schedule });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/backup/schedules/:scheduleId
 * Update backup schedule
 */
router.put('/schedules/:scheduleId', (req, res) => {
  try {
    const updates = req.body;
    const schedule = backupService.updateBackupSchedule(req.params.scheduleId, updates);
    res.json({ success: true, schedule });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/statistics
 * Get backup statistics
 */
router.get('/statistics', (req, res) => {
  try {
    const stats = backupService.getBackupStatistics();
    res.json({ success: true, stats });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/history
 * Get recovery history
 */
router.get('/history', (req, res) => {
  try {
    const { limit } = req.query;
    const history = backupService.getRecoveryHistory(parseInt(limit) || 50);
    res.json({ success: true, history });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/backup/backup-history
 * Get backup history
 */
router.get('/backup-history', (req, res) => {
  try {
    const { limit } = req.query;
    const history = backupService.getBackupHistory(parseInt(limit) || 50);
    res.json({ success: true, history });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;

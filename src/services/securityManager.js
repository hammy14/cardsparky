/**
 * Security Manager Service (Task 895)
 * Manages 2FA, audit logging, encryption, and compliance
 */

class SecurityManager {
  constructor() {
    this.twoFactorAuth = new Map()
    this.auditLogs = []
    this.securityEvents = []
    this.encryptionKeys = new Map()
    this.complianceRecords = []
  }

  /**
   * Enable 2FA
   */
  enable2FA(userId, method = 'totp') {
    try {
      if (!userId) throw new Error('User ID is required')

      const secret = this._generateSecret()
      const twoFARecord = {
        userId,
        method, // totp, sms, email
        secret,
        enabled: true,
        enabledAt: new Date().toISOString(),
        backupCodes: this._generateBackupCodes()
      }

      this.twoFactorAuth.set(userId, twoFARecord)
      this._logSecurityEvent('2FA_ENABLED', userId, 'success')

      return { success: true, secret, backupCodes: twoFARecord.backupCodes }
    } catch (err) {
      console.error('[Security] 2FA enable error:', err)
      throw err
    }
  }

  /**
   * Verify 2FA
   */
  verify2FA(userId, code) {
    try {
      const record = this.twoFactorAuth.get(userId)
      if (!record) throw new Error('2FA not enabled for user')

      // Simulate verification
      const isValid = code.length === 6 && /^\d+$/.test(code)

      if (isValid) {
        this._logSecurityEvent('2FA_VERIFIED', userId, 'success')
        return { success: true, verified: true }
      } else {
        this._logSecurityEvent('2FA_FAILED', userId, 'failure')
        return { success: false, verified: false }
      }
    } catch (err) {
      console.error('[Security] 2FA verify error:', err)
      throw err
    }
  }

  /**
   * Log audit event
   */
  logAuditEvent(userId, action, resource, details = {}) {
    try {
      const auditLog = {
        logId: `audit_${Date.now()}`,
        userId,
        action,
        resource,
        details,
        timestamp: new Date().toISOString(),
        ipAddress: details.ipAddress || 'unknown',
        userAgent: details.userAgent || 'unknown'
      }

      this.auditLogs.push(auditLog)
      if (this.auditLogs.length > 10000) {
        this.auditLogs.shift()
      }

      return { success: true, auditLog }
    } catch (err) {
      console.error('[Security] Audit logging error:', err)
      throw err
    }
  }

  /**
   * Get audit logs
   */
  getAuditLogs(userId = null, limit = 100) {
    let logs = this.auditLogs
    if (userId) {
      logs = logs.filter(l => l.userId === userId)
    }
    return logs.slice(-limit)
  }

  /**
   * Log security event
   */
  _logSecurityEvent(eventType, userId, status, details = {}) {
    const event = {
      eventId: `sec_${Date.now()}`,
      eventType,
      userId,
      status,
      details,
      timestamp: new Date().toISOString()
    }

    this.securityEvents.push(event)
    if (this.securityEvents.length > 5000) {
      this.securityEvents.shift()
    }
  }

  /**
   * Get security events
   */
  getSecurityEvents(limit = 50) {
    return this.securityEvents.slice(-limit)
  }

  /**
   * Generate encryption key
   */
  generateEncryptionKey(keyName) {
    try {
      if (!keyName) throw new Error('Key name is required')

      const key = {
        keyId: `key_${Date.now()}`,
        keyName,
        algorithm: 'AES-256-GCM',
        createdAt: new Date().toISOString(),
        rotatedAt: null,
        active: true
      }

      this.encryptionKeys.set(keyName, key)
      this._logSecurityEvent('KEY_GENERATED', 'system', 'success', { keyName })

      return { success: true, key }
    } catch (err) {
      console.error('[Security] Key generation error:', err)
      throw err
    }
  }

  /**
   * Rotate encryption key
   */
  rotateEncryptionKey(keyName) {
    try {
      const key = this.encryptionKeys.get(keyName)
      if (!key) throw new Error('Key not found')

      key.rotatedAt = new Date().toISOString()
      this._logSecurityEvent('KEY_ROTATED', 'system', 'success', { keyName })

      return { success: true, key }
    } catch (err) {
      console.error('[Security] Key rotation error:', err)
      throw err
    }
  }

  /**
   * Record compliance check
   */
  recordComplianceCheck(checkType, status, details = {}) {
    try {
      const record = {
        checkId: `comp_${Date.now()}`,
        checkType, // GDPR, PCI_DSS, SOC2
        status, // passed, failed, warning
        details,
        checkedAt: new Date().toISOString()
      }

      this.complianceRecords.push(record)
      return { success: true, record }
    } catch (err) {
      console.error('[Security] Compliance check error:', err)
      throw err
    }
  }

  /**
   * Get compliance status
   */
  getComplianceStatus() {
    const gdprRecords = this.complianceRecords.filter(r => r.checkType === 'GDPR')
    const pciRecords = this.complianceRecords.filter(r => r.checkType === 'PCI_DSS')
    const soc2Records = this.complianceRecords.filter(r => r.checkType === 'SOC2')

    return {
      gdpr: {
        status: gdprRecords.length > 0 ? gdprRecords[gdprRecords.length - 1].status : 'unknown',
        lastCheck: gdprRecords.length > 0 ? gdprRecords[gdprRecords.length - 1].checkedAt : null
      },
      pciDss: {
        status: pciRecords.length > 0 ? pciRecords[pciRecords.length - 1].status : 'unknown',
        lastCheck: pciRecords.length > 0 ? pciRecords[pciRecords.length - 1].checkedAt : null
      },
      soc2: {
        status: soc2Records.length > 0 ? soc2Records[soc2Records.length - 1].status : 'unknown',
        lastCheck: soc2Records.length > 0 ? soc2Records[soc2Records.length - 1].checkedAt : null
      }
    }
  }

  /**
   * Generate secret for 2FA
   */
  _generateSecret() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  }

  /**
   * Generate backup codes
   */
  _generateBackupCodes(count = 10) {
    const codes = []
    for (let i = 0; i < count; i++) {
      codes.push(Math.random().toString(36).substring(2, 10).toUpperCase())
    }
    return codes
  }

  /**
   * Clear security data
   */
  clearSecurityData() {
    this.twoFactorAuth.clear()
    this.auditLogs = []
    this.securityEvents = []
    this.encryptionKeys.clear()
    this.complianceRecords = []
  }
}

export default SecurityManager

/**
 * Token Encryption Utility
 * AES-256-GCM encryption for OAuth access/refresh tokens at rest.
 *
 * eBay OAuth tokens grant real access to a seller's live eBay account
 * (inventory, listings, orders). They must never be stored in plaintext.
 * This module encrypts/decrypts using a key from EBAY_TOKEN_ENCRYPTION_KEY.
 */

import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12 // recommended IV length for GCM

function getKey() {
  const keyHex = process.env.EBAY_TOKEN_ENCRYPTION_KEY
  if (!keyHex) {
    throw new Error(
      'EBAY_TOKEN_ENCRYPTION_KEY is not set. Generate one with: ' +
      `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
    )
  }
  const key = Buffer.from(keyHex, 'hex')
  if (key.length !== 32) {
    throw new Error('EBAY_TOKEN_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)')
  }
  return key
}

/**
 * Encrypt a plaintext string. Returns "iv:authTag:ciphertext" as base64 segments.
 */
export function encryptToken(plaintext) {
  if (plaintext === null || plaintext === undefined) return null
  const key = getKey()
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(':')
}

/**
 * Decrypt a value produced by encryptToken().
 */
export function decryptToken(payload) {
  if (!payload) return null
  const key = getKey()
  const [ivB64, authTagB64, dataB64] = payload.split(':')
  if (!ivB64 || !authTagB64 || !dataB64) {
    throw new Error('Malformed encrypted token payload')
  }
  const iv = Buffer.from(ivB64, 'base64')
  const authTag = Buffer.from(authTagB64, 'base64')
  const data = Buffer.from(dataB64, 'base64')
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)
  const decrypted = Buffer.concat([decipher.update(data), decipher.final()])
  return decrypted.toString('utf8')
}

export default { encryptToken, decryptToken }

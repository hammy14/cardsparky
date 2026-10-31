/**
 * eBay OAuth 2.0 Service
 *
 * Two distinct grant types, for two distinct purposes:
 *
 *  - 3-legged (authorization code): each CardSparky user connects their OWN
 *    eBay seller account. Tokens are per-user, encrypted, and persisted to
 *    the ebay_user_tokens table (Auth database) so they survive restarts.
 *    Used by: push-to-eBay, inventory/listing/order management.
 *
 *  - 2-legged (client credentials): CardSparky's OWN app authenticates as
 *    itself, no individual user involved. Used by: admin market-data /
 *    Browse & Taxonomy API calls that are about the public marketplace,
 *    not a specific seller's account. Stored in ebay_app_tokens.
 */

import crypto from 'crypto'
import { getOAuthConfig, EBAY_CONFIG } from '../config/ebay.js'
import { encryptToken, decryptToken } from './tokenCrypto.js'

// mysql2 serializes JS Date objects using the Node process's LOCAL timezone,
// but MySQL DATETIME columns store naive values with no timezone info -
// interpreted by whatever timezone the MySQL server itself considers "SYSTEM".
// If the app process's local TZ ever differs from the DB server's, dates
// silently skew by the offset. To avoid that ambiguity entirely, we always
// write/read explicit UTC "YYYY-MM-DD HH:MM:SS" strings ourselves rather than
// passing raw Date objects to the driver.
function toMysqlUtc(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}
function fromMysqlUtc(value) {
  // value comes back from mysql2 as a naive Date already shifted by the
  // driver's (wrong) local-time assumption; re-derive the correct instant by
  // treating the raw column string as UTC instead of trusting the Date object.
  if (value instanceof Date) {
    // mysql2 with dateStrings:false returns a Date built from local-time
    // parsing of the naive value; reconstruct the intended UTC instant.
    return new Date(Date.UTC(
      value.getFullYear(), value.getMonth(), value.getDate(),
      value.getHours(), value.getMinutes(), value.getSeconds()
    ))
  }
  return new Date(`${value}Z`.replace(' ', 'T'))
}

class EbayOAuthService {
  constructor(pool) {
    this.config = getOAuthConfig()
    this.pool = pool // mysql2/promise pool for the Auth database
    // Short in-memory cache to avoid hitting the DB on every single API call.
    // Source of truth is always the DB row; this just avoids decrypt+query
    // overhead on hot paths within the same process.
    this._userTokenCache = new Map() // userId -> { accessToken, expiresAt }
    this._appTokenCache = new Map() // scopeStr -> { accessToken, expiresAt }
  }

  // auth.{env}.ebay.com is the browser-facing consent/authorize page only.
  _authHost() {
    return this.config.environment === 'PRODUCTION' ? 'auth.ebay.com' : 'auth.sandbox.ebay.com'
  }

  // api.{env}.ebay.com/identity/v1/oauth2/token is the actual token exchange
  // endpoint - for BOTH the authorization_code and client_credentials grants.
  // (Verified directly against eBay sandbox; auth.{env}.ebay.com/oauth2/token
  // returns 404 - it does not serve token requests.)
  _apiHost() {
    return this.config.environment === 'PRODUCTION' ? 'api.ebay.com' : 'api.sandbox.ebay.com'
  }

  _tokenUrl() {
    return `https://${this._apiHost()}/identity/v1/oauth2/token`
  }

  _basicAuthHeader() {
    const credentials = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64')
    return `Basic ${credentials}`
  }

  // ── 3-legged: per-user "Connect eBay account" flow ───────────────────────

  /**
   * Create a CSRF-safe state row and return the eBay consent URL to redirect
   * the user to. `userId` is the CardSparky Auth.users.id of the person
   * connecting their account (resolved server-side from their session/login,
   * never trusted from the client as a raw parameter).
   */
  async getAuthorizationUrl(userId) {
    if (!userId) throw new Error('userId is required to start an eBay OAuth connection')

    const state = crypto.randomBytes(32).toString('hex')
    await this.pool.query(
      'INSERT INTO ebay_oauth_states (state, userId, environment) VALUES (?, ?, ?)',
      [state, userId, this.config.environment]
    )
    // Best-effort cleanup of old, abandoned state rows (>1 hour old).
    this.pool.query(
      'DELETE FROM ebay_oauth_states WHERE createdAt < (NOW() - INTERVAL 1 HOUR)'
    ).catch(() => {})

    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      // eBay expects the RuName here, NOT the callback URL (see getOAuthConfig).
      redirect_uri: this.config.ruName,
      scope: EBAY_CONFIG.OAUTH.SCOPE.join(' '),
      state,
    })

    return `https://${this._authHost()}/oauth2/authorize?${params.toString()}`
  }

  /**
   * Validate and consume a state value from the callback. Returns the
   * userId that initiated the flow, or throws if the state is missing/expired
   * (which blocks CSRF and replay of a stale authorize link).
   */
  async consumeState(state) {
    if (!state) throw new Error('Missing OAuth state parameter')
    const [rows] = await this.pool.query(
      'SELECT userId FROM ebay_oauth_states WHERE state = ? AND createdAt > (NOW() - INTERVAL 1 HOUR)',
      [state]
    )
    if (!rows[0]) throw new Error('Invalid or expired OAuth state - please restart the eBay connection')
    await this.pool.query('DELETE FROM ebay_oauth_states WHERE state = ?', [state])
    return rows[0].userId
  }

  /**
   * Exchange an authorization code for tokens, and persist them for this user.
   */
  async exchangeCodeForToken(code, userId) {
    const tokenUrl = this._tokenUrl()
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Authorization': this._basicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        // Must be the same RuName sent in the authorize request, not the URL.
        redirect_uri: this.config.ruName,
      }).toString(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(`eBay OAuth token exchange failed: ${error.error_description || error.error || response.status}`)
    }

    const tokenData = await response.json()
    await this._persistUserToken(userId, tokenData)
    return this.getValidAccessToken(userId)
  }

  /**
   * Refresh an expired user token using their stored refresh token.
   */
  async refreshUserToken(userId) {
    const [rows] = await this.pool.query(
      'SELECT refreshTokenEnc FROM ebay_user_tokens WHERE userId = ? AND environment = ? AND revokedAt IS NULL',
      [userId, this.config.environment]
    )
    if (!rows[0]) throw new Error(`No eBay connection found for user ${userId}. Please connect your eBay account first.`)

    const refreshToken = decryptToken(rows[0].refreshTokenEnc)
    const tokenUrl = this._tokenUrl()
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Authorization': this._basicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        scope: EBAY_CONFIG.OAUTH.SCOPE.join(' '),
      }).toString(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      // A failed refresh usually means the user revoked access on eBay's side.
      throw new Error(`eBay token refresh failed: ${error.error_description || error.error || response.status}. The user may need to reconnect their eBay account.`)
    }

    const tokenData = await response.json()
    await this._persistUserToken(userId, tokenData, refreshToken)
    return this.getValidAccessToken(userId)
  }

  async _persistUserToken(userId, tokenData, existingRefreshToken = null) {
    const accessTokenEnc = encryptToken(tokenData.access_token)
    const refreshToken = tokenData.refresh_token || existingRefreshToken
    if (!refreshToken) throw new Error('eBay did not return a refresh_token; the OAuth scope must include an offline/refresh-capable scope')
    const refreshTokenEnc = encryptToken(refreshToken)
    const expiresAtMs = Date.now() + tokenData.expires_in * 1000
    const refreshExpiresAtMs = tokenData.refresh_token_expires_in
      ? Date.now() + tokenData.refresh_token_expires_in * 1000
      : null

    await this.pool.query(
      `INSERT INTO ebay_user_tokens (userId, environment, accessTokenEnc, refreshTokenEnc, scope, expiresAt, refreshExpiresAt, revokedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL)
       ON DUPLICATE KEY UPDATE
         accessTokenEnc = VALUES(accessTokenEnc),
         refreshTokenEnc = VALUES(refreshTokenEnc),
         scope = VALUES(scope),
         expiresAt = VALUES(expiresAt),
         refreshExpiresAt = VALUES(refreshExpiresAt),
         revokedAt = NULL`,
      [
        userId, this.config.environment, accessTokenEnc, refreshTokenEnc, tokenData.scope || null,
        toMysqlUtc(new Date(expiresAtMs)),
        refreshExpiresAtMs ? toMysqlUtc(new Date(refreshExpiresAtMs)) : null,
      ]
    )

    this._userTokenCache.set(userId, {
      accessToken: tokenData.access_token,
      expiresAt: expiresAtMs,
    })
  }

  /**
   * Get a valid access token for a user, refreshing if needed. Throws a
   * clear, user-facing error if they haven't connected eBay yet.
   */
  async getValidAccessToken(userId) {
    if (!userId) throw new Error('userId is required')

    const cached = this._userTokenCache.get(userId)
    if (cached && cached.expiresAt > Date.now() + EBAY_CONFIG.OAUTH.TOKEN_EXPIRY_BUFFER * 1000) {
      return cached.accessToken
    }

    const [rows] = await this.pool.query(
      'SELECT accessTokenEnc, expiresAt FROM ebay_user_tokens WHERE userId = ? AND environment = ? AND revokedAt IS NULL',
      [userId, this.config.environment]
    )
    const row = rows[0]
    if (!row) {
      const err = new Error('eBay account not connected. Connect your eBay account to push listings.')
      err.code = 'EBAY_NOT_CONNECTED'
      throw err
    }

    const expiresAt = fromMysqlUtc(row.expiresAt).getTime()
    if (expiresAt <= Date.now() + EBAY_CONFIG.OAUTH.TOKEN_EXPIRY_BUFFER * 1000) {
      return this.refreshUserToken(userId)
    }

    const accessToken = decryptToken(row.accessTokenEnc)
    this._userTokenCache.set(userId, { accessToken, expiresAt })
    return accessToken
  }

  /**
   * Whether a user has an active (non-revoked) eBay connection.
   */
  async isConnected(userId) {
    const [rows] = await this.pool.query(
      'SELECT id, ebayUsername, connectedAt FROM ebay_user_tokens WHERE userId = ? AND environment = ? AND revokedAt IS NULL',
      [userId, this.config.environment]
    )
    return rows[0] || null
  }

  /**
   * Disconnect a user's eBay account within CardSparky.
   *
   * NOTE: eBay's RESTful OAuth has no programmatic token-revocation endpoint
   * for user access tokens - per eBay's own docs, a user access token "can
   * only be revoked by the user from their MyeBay page"
   * (developer.ebay.com/support/kb-article?KBid=566). The `RevokeToken` call
   * that shows up in eBay's docs belongs to the legacy Trading API's
   * auth'n'auth token scheme, not modern OAuth, and returns 404 against the
   * OAuth token endpoints. So this only clears CardSparky's own stored
   * token; it does NOT revoke eBay's grant on eBay's side. If the user wants
   * to fully cut off access, they need to do that from their eBay account
   * settings (Account > Third party access), which the caller should
   * surface to them.
   */
  async disconnect(userId) {
    await this.pool.query(
      'UPDATE ebay_user_tokens SET revokedAt = NOW() WHERE userId = ? AND environment = ?',
      [userId, this.config.environment]
    )
    this._userTokenCache.delete(userId)
  }

  // ── 2-legged: app-level client credentials (admin market data) ──────────

  /**
   * Get a valid app-level access token (not tied to any user) for a given
   * scope set, minting via client_credentials if needed.
   *
   * @param {string[]} [scope] - OAuth scopes. Defaults to the base app scope
   *   (used by Browse/Taxonomy). Pass MARKETPLACE_INSIGHTS_SCOPE for sold data.
   *
   * The base scope is persisted to the DB (it's the hot path). Other scopes
   * (e.g. Insights) are cached in-memory only - simpler, and they're cheap to
   * re-mint after a restart.
   */
  async getValidAppAccessToken(scope = EBAY_CONFIG.APP_OAUTH.SCOPE) {
    const scopeStr = Array.isArray(scope) ? scope.join(' ') : String(scope)
    const isBase = scopeStr === EBAY_CONFIG.APP_OAUTH.SCOPE.join(' ')

    const cached = this._appTokenCache.get(scopeStr)
    if (cached && cached.expiresAt > Date.now() + 60000) {
      return cached.accessToken
    }

    if (isBase) {
      const [rows] = await this.pool.query(
        'SELECT accessTokenEnc, expiresAt FROM ebay_app_tokens WHERE environment = ?',
        [this.config.environment]
      )
      const row = rows[0]
      if (row && fromMysqlUtc(row.expiresAt).getTime() > Date.now() + 60000) {
        const accessToken = decryptToken(row.accessTokenEnc)
        this._appTokenCache.set(scopeStr, { accessToken, expiresAt: fromMysqlUtc(row.expiresAt).getTime() })
        return accessToken
      }
    }

    return this._fetchAppAccessToken(scopeStr, isBase)
  }

  async _fetchAppAccessToken(scopeStr, isBase) {
    const tokenUrl = this._tokenUrl()
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Authorization': this._basicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        scope: scopeStr,
      }).toString(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(`eBay app token request failed: ${error.error_description || error.error || response.status}`)
    }

    const tokenData = await response.json()
    const expiresAtMs = Date.now() + tokenData.expires_in * 1000

    // Persist only the base-scope token to the DB; cache all scopes in memory.
    if (isBase) {
      const accessTokenEnc = encryptToken(tokenData.access_token)
      await this.pool.query(
        `INSERT INTO ebay_app_tokens (environment, accessTokenEnc, scope, expiresAt)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE accessTokenEnc = VALUES(accessTokenEnc), scope = VALUES(scope), expiresAt = VALUES(expiresAt)`,
        [this.config.environment, accessTokenEnc, tokenData.scope || null, toMysqlUtc(new Date(expiresAtMs))]
      )
    }

    this._appTokenCache.set(scopeStr, { accessToken: tokenData.access_token, expiresAt: expiresAtMs })
    return tokenData.access_token
  }
}

export default EbayOAuthService

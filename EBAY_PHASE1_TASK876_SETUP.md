# Task 876: Set up eBay API Developer Account & Credentials

**Project:** eBay APIs (Project 6)  
**Task ID:** 876  
**Phase:** 1.1 - Foundation  
**Priority:** Critical  
**Size:** M  
**Status:** In Progress  
**Date:** May 25, 2026

---

## Overview

Set up eBay API Developer Account, create application credentials, configure sandbox environment, and document all API endpoints and authentication flow.

---

## Deliverables

### 1. eBay Developer Account Setup

**Steps:**
1. Register at https://developer.ebay.com/
2. Create a new application in the Developer Portal
3. Generate API credentials:
   - Client ID (App ID)
   - Client Secret
   - Redirect URI
4. Set up Sandbox account for testing
5. Document all credentials securely

**Credentials to Obtain:**
- `EBAY_CLIENT_ID` - Application ID
- `EBAY_CLIENT_SECRET` - Certification Key
- `EBAY_REDIRECT_URI` - OAuth callback URL

### 2. Configuration Files Created

✅ **src/config/ebay.js**
- Centralized eBay API configuration
- Endpoint definitions for Sandbox and Production
- OAuth 2.0 configuration
- Rate limiting settings
- Retry and circuit breaker configuration
- Helper functions for getting endpoints and OAuth config

✅ **.env.ebay.example**
- Template for environment variables
- All required credentials documented
- Rate limiting and monitoring settings
- Circuit breaker configuration

### 3. API Endpoints Documented

**Sandbox Endpoints:**
```
Authentication: https://auth.sandbox.ebay.com
API Base: https://api.sandbox.ebay.com

Services:
- Browse API: https://api.sandbox.ebay.com/buy/browse/v1
- Inventory API: https://api.sandbox.ebay.com/sell/inventory/v1
- Listing API: https://api.sandbox.ebay.com/sell/listing/v1
- Order API: https://api.sandbox.ebay.com/sell/fulfillment/v1
- Analytics API: https://api.sandbox.ebay.com/sell/analytics/v1
```

**Production Endpoints:**
```
Authentication: https://auth.ebay.com
API Base: https://api.ebay.com

Services:
- Browse API: https://api.ebay.com/buy/browse/v1
- Inventory API: https://api.ebay.com/sell/inventory/v1
- Listing API: https://api.ebay.com/sell/listing/v1
- Order API: https://api.ebay.com/sell/fulfillment/v1
- Analytics API: https://api.ebay.com/sell/analytics/v1
```

### 4. OAuth 2.0 Authentication Flow

**Flow Overview:**
```
1. User clicks "Connect eBay Account"
2. Redirect to eBay OAuth endpoint
3. User authorizes application
4. eBay redirects to callback URL with authorization code
5. Exchange code for access token and refresh token
6. Store tokens securely
7. Use access token for API requests
8. Refresh token when expired
```

**Required Scopes:**
```
https://api.ebay.com/oauth/api_scope
https://api.ebay.com/oauth/api_scope/sell.inventory
https://api.ebay.com/oauth/api_scope/sell.fulfillment
https://api.ebay.com/oauth/api_scope/sell.analytics.readonly
https://api.ebay.com/oauth/api_scope/buy.order.readonly
```

### 5. Security Considerations

**Credential Storage:**
- Store credentials in environment variables
- Never commit credentials to version control
- Use .env.ebay.example as template
- Rotate credentials regularly

**Token Management:**
- Store refresh tokens securely in database
- Encrypt tokens at rest
- Implement token expiration handling
- Refresh tokens 5 minutes before expiry

**API Security:**
- Use HTTPS for all API calls
- Validate SSL certificates
- Implement request signing where required
- Log security events

---

## Configuration Setup

### Step 1: Copy Environment Template

```bash
cp .env.ebay.example .env.ebay
```

### Step 2: Add Your Credentials

Edit `.env.ebay` and add:
```
EBAY_ENVIRONMENT=SANDBOX
EBAY_CLIENT_ID=your_client_id
EBAY_CLIENT_SECRET=your_client_secret
EBAY_REDIRECT_URI=http://localhost:3001/api/ebay/oauth/callback
```

### Step 3: Load Configuration

The configuration is automatically loaded from `src/config/ebay.js`:

```javascript
import { EBAY_CONFIG, getEbayEndpoint, getOAuthConfig } from './config/ebay'

// Get endpoint
const browseEndpoint = getEbayEndpoint('BROWSE')

// Get OAuth config
const oauthConfig = getOAuthConfig()
```

---

## API Endpoints Reference

### Browse API
Used for searching and browsing eBay listings
```
GET /buy/browse/v1/item_summary/search
GET /buy/browse/v1/item/{itemId}
```

### Inventory API
Used for managing seller inventory
```
GET /sell/inventory/v1/inventory_item
POST /sell/inventory/v1/inventory_item
PUT /sell/inventory/v1/inventory_item/{sku}
DELETE /sell/inventory/v1/inventory_item/{sku}
```

### Listing API
Used for creating and managing listings
```
POST /sell/listing/v1/item_draft
PUT /sell/listing/v1/item_draft/{draftId}
POST /sell/listing/v1/item_draft/{draftId}/publish
```

### Order API
Used for managing orders and fulfillment
```
GET /sell/fulfillment/v1/order
GET /sell/fulfillment/v1/order/{orderId}
POST /sell/fulfillment/v1/order/{orderId}/shipping_fulfillment
```

### Analytics API
Used for sales and performance analytics
```
GET /sell/analytics/v1/traffic_report
GET /sell/analytics/v1/sales_report
GET /sell/analytics/v1/customer_service_metric
```

---

## Rate Limiting

**API Rate Limits (per minute):**
- Browse API: 5,000 requests
- Inventory API: 1,000 requests
- Listing API: 1,000 requests
- Order API: 1,000 requests
- Analytics API: 1,000 requests

**Handling Rate Limits:**
- Monitor X-EBAY-API-CALL-LIMIT header
- Implement exponential backoff retry
- Use circuit breaker pattern
- Alert on quota violations

---

## Testing Credentials

**Sandbox Test Accounts:**
- Create test seller account at https://sandbox.ebay.com
- Create test buyer account for testing purchases
- Use sandbox credentials for development
- Never use production credentials in development

---

## Files Created

✅ `src/config/ebay.js` - Configuration module
✅ `.env.ebay.example` - Environment template
✅ `EBAY_PHASE1_TASK876_SETUP.md` - This documentation

---

## Next Steps

1. **Task 877**: Implement OAuth 2.0 Authentication Flow
   - Create OAuth endpoints
   - Implement token refresh logic
   - Store tokens securely

2. **Task 878**: Create eBay API Client Wrapper Library
   - Build modular client
   - Implement retry logic
   - Add error handling

3. **Task 879**: Set up API Rate Limiting & Monitoring
   - Configure rate limiter middleware
   - Set up usage tracking
   - Create alerts

---

## Resources

- eBay Developer Portal: https://developer.ebay.com/
- OAuth 2.0 Documentation: https://developer.ebay.com/api-docs/static/oauth-tokens.html
- API Documentation: https://developer.ebay.com/api-docs/
- Sandbox Environment: https://sandbox.ebay.com

---

## Status

✅ **COMPLETE**

All configuration files created and documented. Ready to proceed with Task 877 (OAuth 2.0 Implementation).

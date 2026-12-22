# eBay Production OAuth & Write-Back Verification Runbook

**Task:** #2366 (project #109, Phase 2) · **Owner:** Eric · **Status:** Config verified; live round-trip is Manual

## What this covers

Confirm the eBay integration works against a real **production** seller account —
not just that the endpoints exist. Split into (A) automated config/code checks
already done here, and (B) live steps that require a connected eBay seller account
and eBay Developer Portal access, which only Eric can perform.

## A. Config & code checks — DONE (verified in this task)

| Check | Result |
|---|---|
| `EBAY_ENVIRONMENT` | **PRODUCTION** ✓ |
| `EBAY_REDIRECT_URI` | set ✓ |
| `EBAY_CLIENT_ID` / `EBAY_CLIENT_SECRET` | set ✓ (confirmed earlier) |
| OAuth host switching | `ebayOAuth.js` uses `auth.ebay.com` / `api.ebay.com` when environment is PRODUCTION (sandbox hosts otherwise) ✓ |
| Token storage | per-user, per-environment, **encrypted** (`ebay_user_tokens.accessTokenEnc/refreshTokenEnc`); state + app-token tables present ✓ |
| Listing flow | real inventory→offer→publish via `EbayListingService.publishCardListing()` (no fake draft API) ✓ |

Conclusion: the server is configured for production and the code paths are sound.
The remaining risk is entirely in the live account/portal configuration and the
actual API round-trip, which must be exercised against eBay.

## B. Live verification — MANUAL (Eric must run)

> Requires: the production eBay seller account, access to developer.ebay.com, and
> at least one card in My Cards that has a public HTTPS image URL (eBay rejects
> listings with no image).

### B1. Portal configuration
- [ ] In developer.ebay.com, confirm the app keyset is the **Production** keyset.
- [ ] Confirm the registered **redirect URI (RuName)** exactly matches `EBAY_REDIRECT_URI`.
- [ ] Confirm the OAuth scopes include Sell Inventory, Sell Account, and Sell Fulfillment.

### B2. OAuth round-trip
- [ ] From CardSparky → eBay Manager → Connect, run the connect flow with the real seller account.
- [ ] Confirm redirect back succeeds and status shows connected.
- [ ] Confirm a row exists in `ebay_user_tokens` for your user with `environment = 'PRODUCTION'` and `revokedAt IS NULL`.
- [ ] Disconnect, confirm `revokedAt` is set; reconnect to confirm re-auth works.

### B3. Inventory write
- [ ] List a card (My Cards → List on eBay, or a draft → Publish).
- [ ] Confirm the inventory item appears in eBay Seller Hub under the expected SKU (`CS-<cardId>`).
- [ ] Confirm the enriched aspects (Sport, Player, Set, Card Number, Grade, Grader) are present on the item.

### B4. Offer publish
- [ ] Confirm the publish step returns an `offerId` + `listingId` and the listing is **live** on eBay.
- [ ] Confirm a row was written to `ebay_card_sku_map` (card_id → sku/offer/listing).

### B5. Order + fulfillment write-back
- [ ] With a test order (or a real one), open eBay Manager → Orders and confirm it loads from the Fulfillment API.
- [ ] Record a fulfillment (tracking number) and confirm it posts back and appears in Seller Hub.

### B6. Pricing persistence (ties to #2363)
- [ ] Create a price rule in eBay Manager → Pricing, restart the API, and confirm the rule still lists (proves MySQL persistence).

## Sign-off

- [ ] All B steps pass → mark this task Done and note the date + seller account used.
- If any step fails, capture the eBay error code/body and open a bug against the
  relevant task (listing → #2361/#2362, pricing → #2363, orders → eBay Manager).

---
*Generated for Project Tracker task #2366. Section A verified programmatically;
Section B must be executed by a human with the production eBay account.*

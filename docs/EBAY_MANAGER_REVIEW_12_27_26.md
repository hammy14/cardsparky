# eBay Manager — Codebase Review & Findings (12/27/26)

Covers project #136 tasks **2667** (full review + selling-API completeness), **2670** (pricing rules), and **2671** (promotions). Phase 1 fixes (2663–2666) are already shipped and are noted where relevant.

## 1. Architecture map

The eBay Manager is six frontend components under `src/components/ebay/` talking to inline `/api/ebay/*` routes in `server.js`, backed by services in `src/services/`:

| Area | Frontend | Routes (server.js) | Service | eBay API |
|---|---|---|---|---|
| Connect | `EbayConnect.jsx` | `/api/ebay/oauth/*` | `ebayOAuth.js` | OAuth 2.0 (3-legged) |
| Dashboard | `EbayDashboard.jsx` | oauth/status + inventory/orders stats | — | — |
| Inventory | `InventoryManager.jsx` | `/api/ebay/inventory*` | `ebayInventory.js` | Sell Inventory API |
| Listings | `ListingManager.jsx` | `/api/ebay/listings/drafts*`, `/templates*` | `ebayListing.js` + local tables | Inventory→Offer→Publish |
| Orders | `OrderManager.jsx` | `/api/ebay/orders*` | `ebayOrder.js` | Sell Fulfillment API |
| Pricing/Promos | `PricingManager.jsx` | `/api/ebay/pricing/*` | `ebayPricing.js` | **none (local only)** |

OAuth is per-user (each elite seller connects their own eBay account); `getEbayOAuth()` + `resolveEbayUser(owner)` resolve the caller's connection. Tokens/connection are per `userId`.

## 2. What is correctly wired (keep)

- **Core listing flow is real and well-built** (`ebayListing.js`): `createInventoryItem` → `createOffer` → `publishOffer`, using the seller's **own** business policies + inventory location (fetched via `getSellerPolicies`, not guessed), and **Taxonomy-API category resolution** (`resolveCategoryId`) instead of a hardcoded table. Clean error codes: `EBAY_NOT_CONNECTED`, `EBAY_SELLER_NOT_READY` (+ missing list), `EBAY_CATEGORY_NOT_FOUND`.
- **Card → listing mapping** (`cardToEbay.js`) builds an 80-char title, structured aspects (Sport/Year/Player/Set/Card Number/Parallel/Graded/Grade/Grader/Features), and a sensible condition.
- **OAuth scopes** cover selling: `sell.inventory`, `sell.account`, `sell.fulfillment`, `sell.analytics.readonly` + base scope.
- **Drafts** are local (eBay has no draft resource) and publish through the real flow. Correct model.
- **Phase 1 fixes shipped:** Inventory/Orders now send `owner` (2663/2664); Templates rebuilt as local DB presets (2665); inventory/orders GETs return a clean `409` not-connected state (2666).

## 3. Selling-API completeness (for trading cards)

Present and sufficient for a basic-to-intermediate seller: Inventory, Offer, Publish, Withdraw, Fulfillment (orders + shipping fulfillment), Taxonomy (category), Account (business policies read), Analytics (read). Requires the seller to have set up business policies + a ship-from location in eBay Seller Hub (surfaced as `EBAY_SELLER_NOT_READY`).

**Gaps / recommendations:**
- 🔵 **Graded-card condition descriptors.** eBay's trading-card categories increasingly require structured **condition descriptors** (Professional Grader, Grade, Certification Number) as `conditionDescriptors`, not just free aspects. `ebayListing.createInventoryItem` already passes `conditionDescriptors` through if provided, but `cardToEbay.js` doesn't build them. Covered partly by task **2669** (capture grader/grade/cert in the form); a follow-up should map them to eBay's conditionDescriptor IDs for graded categories.
- 🔵 **No business-policy / location bootstrap in-app.** Fine for now (seller does it in Seller Hub), but a guided "set up policies" link from the `EBAY_SELLER_NOT_READY` message would reduce support friction.
- 🔵 **Image hosting.** Publishing requires public HTTPS image URLs; cards without `ImageUrl` can't be listed (already errors clearly with `EBAY_IMAGE_REQUIRED`). Consider an uploader so sellers aren't blocked.

## 4. System issues found

- 🔴 **Pricing history/stats are in-memory** (`ebayPricing.js` `priceHistory`/`operationLog` arrays). They reset on every pm2 restart, so `GET /api/ebay/pricing/history/:sku` and `/stats/:sku` return "no history" after a deploy. If price-change history matters, persist it to a table; otherwise drop those endpoints to avoid implying data that isn't kept.
- 🟡 **Pricing routes still return raw 500 on not-connected.** Low impact because pricing CRUD is local DB (doesn't call eBay), but `apply-rule`/`bulk-update` that *would* touch eBay should use the Phase-1 `sendEbayError` helper if they ever push to eBay.
- 🟡 **`EbayPushModal`** links to `https://www.ebay.com/itm/${listingId}` with no tracking; that's the seller's own listing, so leaving it unaffiliated is correct — noted so it isn't "fixed" by mistake.

## 5. Pricing Rules — storage + eBay effect (task 2670)

- **Where stored:** MySQL table **`ebay_pricing_rules`** in the **IndCards** DB, owner-scoped (PK `owner,name`). Columns: `type` (`PERCENTAGE` / `FIXED` / `TIERED`), `value` (JSON), `min_price`, `max_price`, `conditions` (JSON), `active`. Created via `POST /api/ebay/pricing/rules`.
- **Do they apply on eBay? No.** `applyPriceRule(basePrice, ruleName)` and `bulkUpdatePrices` **compute** an adjusted price in our code; nothing calls eBay's `updateOffer` / `bulkUpdatePriceQuantity`. Rules are a **local calculator/metadata only** — they do not change live eBay prices by themselves.
- **Recommendation:** to make rules real, add a repricer that reads active rules and pushes new prices to the seller's offers via `POST /sell/inventory/v1/bulk_update_price_quantity` (or `updateOffer`), on a schedule or a "apply to my listings" button. Scope: M. Until then, label the UI as "pricing helper (not pushed to eBay)".

## 6. Promotions — storage + eBay effect (task 2671)

- **Where stored:** MySQL table **`ebay_card_promotions`** in the **IndCards** DB, owner-scoped (PK `owner,name`). Columns: `type` (`PERCENTAGE_OFF` / `FIXED_PRICE` / `BUY_ONE_GET_ONE` / `VOLUME_DISCOUNT`), `discount` (JSON), `start_date`, `end_date`, `applicable_items` (JSON), `conditions` (JSON). Created via `POST /api/ebay/pricing/promotions`.
- **Do they push to eBay? No.** `calculatePromotionalPrice` computes a discounted price locally; there is **no eBay Marketing API** integration (no `createItemPromotion` / markdown / promoted-listings calls). Promotions are **local-only**.
- **Recommendation:** to run real eBay promotions, integrate the **eBay Marketing API** (`/sell/marketing/v1/...` item promotions / markdown campaigns), which needs the `sell.marketing` scope added to the OAuth config. Scope: M–L (new scope + API + UI mapping). Until then, label the UI as "local promotion planner (not pushed to eBay)".

## 7. Suggested follow-up tasks

1. 🔵 Map graded-card grader/grade/cert to eBay `conditionDescriptors` for graded categories (builds on 2669). [M]
2. 🔴 Persist pricing price-history to a table, or remove the history/stats endpoints. [S]
3. 🔵 Repricer: push active price rules to eBay offers via bulk price update. [M]
4. 🔵 Promotions via eBay Marketing API (add `sell.marketing` scope). [M–L]
5. 🔵 Clear UI labeling that Pricing Rules / Promotions are local-only until 3 & 4 ship. [XS]
6. 🔵 "Set up business policies" deep link on the `EBAY_SELLER_NOT_READY` prompt. [XS]

> Live, connected-account verification (OAuth round-trip + real inventory/orders/publish) is task **2668 (Manual)** — it needs a one-time live eBay seller login and can't be validated from code alone.

# Sell Strategy Decision — eBay-led vs In-house C2C Marketplace

**Task:** #2358 (project #109, Phase 1) · **Owner:** Eric · **Status:** Recommendation + go-live checklist

## Purpose

CardSparky's Sell section was architected as a full peer-to-peer (C2C) marketplace
but is unfinished and disconnected (see `EBAY_MANAGER_DESCRIPTION.html` and the
Sell-section review). Before investing in the two Sell projects (#109 eBay-led,
#110 C2C marketplace), this doc states the trade-offs so the work is sequenced with
eyes open, and defines the compliance gate the marketplace must clear before it can
go live.

## The two paths

### Path A — eBay-led selling (project #109)
Users connect their eBay account and list their tracked cards through CardSparky's
eBay Manager (Inventory → Offer → Fulfillment). CardSparky stays the research and
tracking layer; **eBay is the merchant, payment processor, and dispute authority.**

- **Who holds money / liability:** eBay. CardSparky never touches buyer funds.
- **Tax:** eBay issues 1099-Ks to sellers and handles marketplace sales-tax
  collection. CardSparky has no reporting burden.
- **Build cost:** weeks. The integration is already credentialed and partly built.
- **Risk:** low. We depend on eBay's API terms and rate limits, nothing more.

### Path B — in-house C2C marketplace (project #110)
CardSparky facilitates buyer↔seller sales directly: multi-seller cart, checkout,
payments, shipping, seller reputation, disputes. **CardSparky becomes a payment
facilitator and marketplace operator.**

- **Who holds money / liability:** CardSparky (via Stripe Connect). We move money
  between strangers, which brings custody, escrow, fraud, and chargeback exposure.
- **Tax:** CardSparky likely becomes the entity responsible for 1099-K reporting to
  sellers and may be a marketplace facilitator for sales-tax purposes in many states.
- **Build cost:** months. ~112h of estimated build in #110 plus legal/accounting.
- **Risk:** high. Payment custody, KYC, disputes, and state-by-state tax rules.

## Key obligations the marketplace (Path B) triggers

| Area | Obligation | How Path B addresses it |
|---|---|---|
| **Payment custody** | Don't hold/commingle funds improperly | Stripe **Connect** (Express) — Stripe holds funds in each seller's connected account; CardSparky takes an application fee. Avoid building our own wallet. |
| **Escrow / release** | Protect buyers until item ships/arrives | Hold transfer until fulfillment/delivery confirmation; release on delivered status. |
| **Seller KYC / AML** | Verify sellers receiving payouts | Stripe Connect hosted onboarding runs identity/KYC; gate selling on completed verification. |
| **1099-K tax** | Report seller proceeds past thresholds | Stripe Connect tax reporting (1099-K generation) for connected accounts; collect seller tax info at onboarding. |
| **Sales tax** | Possible marketplace-facilitator duty | Assess per state; use Stripe Tax or a facilitator service. Legal review required. |
| **Disputes / chargebacks** | Handle "not received / not as described" | Dispute workflow (#110 task 2380) + Stripe dispute handling; define who eats chargebacks. |
| **Fraud** | Prevent stolen-card / scam listings | Stripe Radar, seller verification, velocity limits, hold on first payouts. |
| **Legal / ToS** | Marketplace terms + seller agreement | New ToS + seller agreement, reviewed by counsel (#110 task 2381, marked Manual). |

## Recommendation

**Do Path A first; treat Path B as a gated follow-on, not a parallel effort.**

Rationale:
1. **Fastest path to "users can sell cards"** with the least risk — it reuses the
   one Sell feature that's actually built and credentialed (eBay Manager).
2. **Zero money-custody and tax liability** for CardSparky while the product proves
   demand for selling at all.
3. **De-risks Path B**: real eBay selling tells us whether a native marketplace is
   worth the compliance burden before we take it on. If sellers are happy listing on
   eBay through CardSparky, the native marketplace may never be necessary.
4. The in-house marketplace is a **business decision with legal/financial exposure**,
   not just an engineering task — it should start only after counsel + an accountant
   sign off on the checklist below.

**Sequence:** Ship #109 (eBay-led + safety/UI). Keep #110 scoped and ready, but
**do not start #110 Phase 1 (payments) until the go-live checklist is green.**

## Go/no-go checklist for the C2C marketplace (Path B)

Must all be true before #110 payment work begins:

- [ ] Business entity + bank account suitable for operating a marketplace
- [ ] Stripe Connect (Express) account approved for our use case
- [ ] Legal-reviewed marketplace ToS + seller agreement drafted
- [ ] Decision on who bears chargeback/fraud loss (platform vs seller) documented
- [ ] 1099-K reporting approach confirmed (rely on Stripe Connect) and seller
      tax-info collection designed
- [ ] Sales-tax facilitator obligations assessed per state (counsel/accountant)
- [ ] Refund/dispute policy written and buyer-facing
- [ ] Fraud controls defined (Radar, verification, payout holds, velocity limits)

## Dependencies

- Backend-readiness map: #109 task **2359** (audit of the unmounted Sell backend).
- Processor specifics: `PAYMENT_PROCESSOR_DECISION.md`. Note that doc recommends
  **Paddle** for *subscription* billing (Premium tiers), which is a different need
  from the marketplace: C2C payouts to third-party sellers require **Stripe Connect**
  (merchant-of-record models like Paddle don't do split payouts to many sellers). The
  two can coexist — Paddle for subscriptions, Stripe Connect for the marketplace.

---
*Generated for Project Tracker task #2358. Tax/legal points are general and must be
confirmed with counsel and an accountant before go-live.*

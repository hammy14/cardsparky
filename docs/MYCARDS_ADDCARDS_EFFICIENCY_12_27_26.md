# Add Cards — efficiency recommendations (12/27/26)

Project #137, task 2693 (idea 368). A fresh pass on top of what prior projects already shipped (#81 #1992 efficiency, #120 #2513/#2514 redesign, #84 #2070 guided wizard).

## Already in place (don't rebuild)
- Draft auto-save to `localStorage` (`cs_add_card_draft`).
- Single / Bulk mode toggle.
- Price search + link (PriceSearchButton → CardPriceSearch) with Apply price / Link-only, and now (2690) manual product-ID apply on no-match.
- Duplicate detection before submit (`checkForDuplicates`).
- Ctrl/Cmd+Enter submits the single-add form.
- Quick-add mode (auto-submit after price applied).
- "Duplicate last card" helper.

## Recommended improvements (net-new)
1. **Tab order + Enter-to-advance.** Make the field order strictly top-to-bottom and let Enter move to the next field (reserve Ctrl+Enter for submit). Fastest manual entry is keyboard-only. [S]
2. **Sticky "Add another" defaults.** After a successful add, keep Sport/Year/Set (the slow-changing fields) and clear only Name/Number/price — most adds are many cards from the same set. Currently the quick-add reset clears mapping/serial/image/grade but a "keep set context" toggle would cut repeated typing. [S]
3. **Set/Year autocomplete from the user's own data.** Suggest Sets/Years the collector already owns (from CardValue) as they type — fewer keystrokes and consistent spelling (which also improves price-match rates). [M]
4. **Inline price-match confidence.** Show the top match's confidence inline on the Add row (not just inside the modal) so the user knows if the auto-link is trustworthy before opening the search. [S]
5. **Product Type as a quick-pick.** Expose ProductType as a small chip/select on the Add form (Base/Insert/Parallel/etc. + free text) so it's captured at entry, not backfilled later in Purchase Name. [S]
6. **Bulk paste.** Let the Bulk mode accept a pasted block (one card per line, tab/comma separated) mapped to columns, in addition to the existing CSV import. [M]
7. **Validation surfacing.** Keep inline field errors (cardFormValidation) visible next to the field rather than only on submit. [S]

## Quick wins shipped this task
- (None applied inline — the above are scoped as follow-ups to avoid destabilizing the Add flow mid-review; recommend taking #1, #2, #5 as the next small batch.)

## Suggested follow-up tasks
- "Keep set context" + Enter-to-advance (items 1, 2) [S]
- Own-collection Set/Year autocomplete (item 3) [M]
- ProductType quick-pick on Add (item 5) [S]
- Bulk paste importer (item 6) [M]

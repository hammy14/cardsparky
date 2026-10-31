-- eBay active-listing stats snapshot on each card.
-- Lets a user save the current eBay market snapshot (avg/median asking price
-- and number of active listings) onto the card record, with a timestamp of
-- when it was captured. Run against the IndCards database (CardValue table).
ALTER TABLE CardValue
  ADD COLUMN ebay_avg_price   DECIMAL(10,2) NULL,
  ADD COLUMN ebay_median_price DECIMAL(10,2) NULL,
  ADD COLUMN ebay_active_count INT NULL,
  ADD COLUMN ebay_checked_at   DATETIME NULL;

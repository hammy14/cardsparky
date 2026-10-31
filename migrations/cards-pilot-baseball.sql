-- ============================================================================
--  CARDS-PER-SET PILOT  —  Baseball (tex7275_Baseball)
--  Run inside the sport database, e.g.:  USE tex7275_Baseball;
--
--  Three tables:
--    1) stg_pricecharting   raw import landing zone (their format, untouched)
--    2) Cards               normalized cards catalog (structure + current prices)
--    3) card_price_history  dated snapshots for trend / flip signals
--
--  Transform is done by the Node ingest job (Denick):
--    scripts/ingest-cards-pricecharting.mjs  (parses the CSV, strips '$',
--    parses M/D/YY, trims text, upserts Cards, appends card_price_history).
--
--  PRE-EXISTING TABLE NOTE:
--    tex7275_Baseball already contains a legacy `card_price_history` stub
--    (schema: id, card_id INT, ungraded_price, recorded_at) that is EMPTY
--    (0 rows, verified). It conflicts with the schema below, so we DROP and
--    recreate it. This is a zero-data-loss operation because the table holds
--    no rows. If you are unsure, back it up first:
--        CREATE TABLE _bak_card_price_history AS SELECT * FROM card_price_history;
-- ============================================================================


-- ── 1) STAGING: your reformatted PriceCharting file, loaded as-is ───────────
-- Columns/order match your CSV header exactly. NOTE the actual file format:
--   * Prices are DOLLAR TEXT with a leading $ and trailing space, e.g. "$1.85 "
--     (NOT integer pennies) -> so keep them VARCHAR here and strip "$"/spaces
--     on transform. Empty cell = NULL.
--   * release-date is M/D/YY (e.g. "1/30/19") -> STR_TO_DATE(...,'%c/%e/%y').
--   * Player has trailing spaces and can be quoted ("Up High, Down Low ") -> TRIM.
--   * First header has a UTF-8 BOM -> load with IGNORE 1 LINES.
-- CSV column order:
--   id, loose-price, cib-price, new-price, graded-price, box-only-price,
--   manual-only-price, bgs-10-price, condition-17-price, condition-18-price,
--   retail-loose-buy, retail-loose-sell, retail-cib-buy, retail-cib-sell,
--   retail-new-buy, retail-new-sell, upc, sales-volume, epid, release-date,
--   Card Number, Player, set_id
CREATE TABLE IF NOT EXISTS stg_pricecharting (
  id                   VARCHAR(32),
  loose_price          VARCHAR(16),   -- "$1.85 "  -> loose_price       (Ungraded)
  cib_price            VARCHAR(16),   -- Grade 7
  new_price            VARCHAR(16),   -- Grade 8
  graded_price         VARCHAR(16),   -- Grade 9
  box_only_price       VARCHAR(16),   -- Grade 9.5
  manual_only_price    VARCHAR(16),   -- PSA 10
  bgs_10_price         VARCHAR(16),   -- BGS 10
  condition_17_price   VARCHAR(16),   -- CGC 10
  condition_18_price   VARCHAR(16),   -- SGC 10
  retail_loose_buy     VARCHAR(16),   -- Buy Ungraded
  retail_loose_sell    VARCHAR(16),   -- Sell Ungraded
  retail_cib_buy       VARCHAR(16),   -- Buy Graded 7
  retail_cib_sell      VARCHAR(16),   -- Sell Graded 7
  retail_new_buy       VARCHAR(16),   -- Buy Graded 8
  retail_new_sell      VARCHAR(16),   -- Sell Graded 8
  upc                  VARCHAR(32),
  sales_volume         VARCHAR(16),
  epid                 VARCHAR(32),
  release_date         VARCHAR(16),   -- M/D/YY
  card_number          VARCHAR(32),   -- -> Cards.Number
  player               VARCHAR(191),  -- -> Cards.Name
  set_id               INT UNSIGNED,  -- pre-matched to BaseballSets.id
  imported_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_stg_id (id),
  KEY idx_stg_set (set_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ── 2) CARDS: the normalized cards-per-set catalog ──────────────────────────
CREATE TABLE IF NOT EXISTS Cards (
  id                 BIGINT AUTO_INCREMENT PRIMARY KEY,

  -- Structure / link to the set  (BaseballSets.id is INT UNSIGNED -> match it)
  set_id             INT UNSIGNED NULL,         -- FK -> BaseballSets.id
  SetName            VARCHAR(255) DEFAULT '',   -- denormalized for search/browse
  Year               VARCHAR(16)  DEFAULT '',   -- matches *Sets.Year (char), incl. "2019-20"
  Number             VARCHAR(32) DEFAULT '',
  Name               VARCHAR(191) DEFAULT '',   -- player / subject
  Team               VARCHAR(191) DEFAULT '',
  CardType           VARCHAR(16)  DEFAULT 'Base',   -- Base / Parallel / Insert
  Variation          VARCHAR(191) DEFAULT '',       -- e.g. Refractor, Gold /50
  InsertName         VARCHAR(191) DEFAULT '',
  RookieCard         TINYINT(1)   DEFAULT 0,
  SerialTo           INT NULL,                       -- print run (/99 etc.)
  Manufacturer       VARCHAR(64)  DEFAULT '',
  Brand              VARCHAR(64)  DEFAULT '',
  release_date       DATE NULL,

  -- Price ids (the universal join key across catalog / collection / prices)
  -- MUST default NULL, not '': the UNIQUE keys below allow many NULLs but only
  -- one '' — a sport that fills just one id would otherwise collide on the other.
  pricecharting_id   VARCHAR(32) DEFAULT NULL,
  sportscardspro_id  VARCHAR(32) DEFAULT NULL,
  epid               VARCHAR(32) DEFAULT '',    -- eBay product id
  upc                VARCHAR(32) DEFAULT '',

  -- Current market values (dollars)
  loose_price        DECIMAL(12,2) NULL,        -- Ungraded
  grade7_price       DECIMAL(12,2) NULL,        -- cib-price
  grade8_price       DECIMAL(12,2) NULL,        -- new-price
  grade9_price       DECIMAL(12,2) NULL,        -- graded-price
  grade95_price      DECIMAL(12,2) NULL,        -- box-only-price
  psa10_price        DECIMAL(12,2) NULL,        -- manual-only-price
  bgs10_price        DECIMAL(12,2) NULL,        -- bgs-10-price
  cgc10_price        DECIMAL(12,2) NULL,        -- condition-17-price
  sgc10_price        DECIMAL(12,2) NULL,        -- condition-18-price

  -- Dealer retail buy / sell (dollars)
  retail_loose_buy   DECIMAL(12,2) NULL,        -- Buy Ungraded
  retail_cib_buy     DECIMAL(12,2) NULL,        -- Buy Graded 7
  retail_new_buy     DECIMAL(12,2) NULL,        -- Buy Graded 8
  retail_loose_sell  DECIMAL(12,2) NULL,        -- Sell Ungraded
  retail_cib_sell    DECIMAL(12,2) NULL,        -- Sell Graded 7
  retail_new_sell    DECIMAL(12,2) NULL,        -- Sell Graded 8

  sales_volume       INT NULL,                  -- yearly units sold
  price_updated_at   TIMESTAMP NULL,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_pc  (pricecharting_id),
  UNIQUE KEY uq_scp (sportscardspro_id),
  KEY idx_set   (set_id),
  KEY idx_name  (Name),
  KEY idx_num   (Number),
  KEY idx_year  (Year),

  -- Real FK to the sport's set catalog. If a set is deleted, its cards are
  -- kept but unlinked (set_id -> NULL) rather than lost.
  CONSTRAINT fk_cards_set FOREIGN KEY (set_id)
    REFERENCES BaseballSets (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ── 3) PRICE HISTORY: dated snapshots that power trend / flip signals ───────
-- Drop the empty legacy stub (verified 0 rows) so the correct schema applies.
DROP TABLE IF EXISTS card_price_history;
CREATE TABLE IF NOT EXISTS card_price_history (
  card_id            BIGINT NOT NULL,           -- -> Cards.id
  snap_date          DATE NOT NULL,
  loose_price        DECIMAL(12,2) NULL,
  psa10_price        DECIMAL(12,2) NULL,
  retail_loose_buy   DECIMAL(12,2) NULL,
  retail_cib_buy     DECIMAL(12,2) NULL,
  retail_new_buy     DECIMAL(12,2) NULL,
  retail_loose_sell  DECIMAL(12,2) NULL,
  retail_cib_sell    DECIMAL(12,2) NULL,
  retail_new_sell    DECIMAL(12,2) NULL,
  sales_volume       INT NULL,
  PRIMARY KEY (card_id, snap_date),
  KEY idx_card_date (card_id, snap_date),

  -- Snapshots are removed automatically if the card is deleted.
  CONSTRAINT fk_hist_card FOREIGN KEY (card_id)
    REFERENCES Cards (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- ============================================================================
--  stg_pricecharting  ->  Cards  FIELD MAP
--  TRANSFORM RULES:
--    * money: strip '$' and spaces, empty -> NULL, cast DECIMAL(12,2).
--        to_money(x) = CAST(NULLIF(REPLACE(REPLACE(TRIM(x),'$',''),' ',''),'') AS DECIMAL(12,2))
--    * date:  STR_TO_DATE(NULLIF(TRIM(release_date),''), '%c/%e/%y')
--    * text:  TRIM(player), TRIM(card_number)
--  Baseball maps via SportsCardsPro, so id -> sportscardspro_id.
-- ----------------------------------------------------------------------------
--   id                  -> sportscardspro_id   [JOIN KEY]
--   set_id              -> set_id              (FK -> BaseballSets.id)
--   player              -> Name  (TRIM)
--   card_number         -> Number (TRIM)
--   release_date        -> release_date          (Release Date)
--   loose_price         -> loose_price            (Ungraded)
--   cib_price           -> grade7_price           (Grade 7)
--   new_price           -> grade8_price           (Grade 8)
--   graded_price        -> grade9_price           (Grade 9)
--   box_only_price      -> grade95_price          (Grade 9.5)
--   manual_only_price   -> psa10_price            (PSA 10)
--   bgs_10_price        -> bgs10_price            (BGS 10)
--   condition_17_price  -> cgc10_price            (CGC 10)
--   condition_18_price  -> sgc10_price            (SGC 10)
--   retail_loose_buy    -> retail_loose_buy       (Buy Ungraded)
--   retail_cib_buy      -> retail_cib_buy         (Buy Graded 7)
--   retail_new_buy      -> retail_new_buy         (Buy Graded 8)
--   retail_loose_sell   -> retail_loose_sell      (Sell Ungraded)
--   retail_cib_sell     -> retail_cib_sell        (Sell Graded 7)
--   retail_new_sell     -> retail_new_sell        (Sell Graded 8)
--   sales_volume        -> sales_volume           (Sales Volume)
--   epid                -> epid                   (eBay ID)
--   upc                 -> upc                    (UPC)
--
--   NOT in this file (set elsewhere): SetName/Year (derive from set_id join to
--   BaseballSets), Manufacturer/Brand, CardType/Variation/InsertName, RookieCard.
-- ============================================================================

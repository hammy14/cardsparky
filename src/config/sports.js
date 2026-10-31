export const sports = {
  baseball:   { label: 'Baseball',    db: 'tex7275_Baseball',    table: 'BaseballSets',     icon: '⚾' },
  basketball: { label: 'Basketball',  db: 'tex7275_Basketball',  table: 'BKSets',           icon: '🏀' },
  football:   { label: 'Football',    db: 'tex7275_Football',    table: 'FootballSets',     icon: '🏈' },
  soccer:     { label: 'Soccer',      db: 'tex7275_Soccer',      table: 'Sets',             icon: '⚽' },
  hockey:     { label: 'Hockey',      db: 'tex7275_Hockey',      table: 'HockeySets',       icon: '🏒' },
  ufc:        { label: 'UFC',         db: 'tex7275_MMA',         table: 'MMASets',          icon: '🥊' },
  wrestling:  { label: 'Wrestling',   db: 'tex7275_Wrestling',   table: 'WrestlingSets',    icon: '🤼' },
  racing:     { label: 'Racing',      db: 'tex7275_Racing',      table: 'RCSets',           icon: '🏎️' },
  miscSports: { label: 'Misc Sports', db: 'tex7275_MiscSports',  table: 'MiscSportsSets',   icon: '🏅' },
  multiSport: { label: 'Multi Sport', db: 'tex7275_MultiSports', table: 'MultiSportSets',   icon: '🎽' },
  boxing:     { label: 'Boxing',      db: 'tex7275_Boxing',      table: 'BXSets',           icon: '🥋' },
  cricket:    { label: 'Cricket',     db: 'tex7275_Cricket',     table: 'CricketSets',      icon: '🏏' },
  formula1:   { label: 'Formula 1',   db: 'tex7275_Formula1',    table: 'F1Sets',           icon: '🏁' },
  golf:       { label: 'Golf',        db: 'tex7275_Golf',        table: 'GolfSets',         icon: '⛳' },
  rugby:      { label: 'Rugby',       db: 'tex7275_Rugby',       table: 'RugbySets',        icon: '🏉' },
  softball:   { label: 'Softball',    db: 'tex7275_Softball',    table: 'SoftballSets',     icon: '🥎' },
  tennis:     { label: 'Tennis',      db: 'tex7275_Tennis',      table: 'TennisSets',       icon: '🎾' },
  gaming:     { label: 'Gaming',      db: 'tex7275_Gaming',      table: 'GamingSets',       icon: '🎮' },
  magic:      { label: 'Magic',       db: 'tex7275_Magic',       table: 'MagicSets',        icon: '🧙' },
  pokemon:    { label: 'Pokemon',     db: 'tex7275_Pokemon',     table: 'PokemonSets',      icon: '⚡' },
  nonsports:  { label: 'Non-Sports',  db: 'tex7275_NonSports',   table: 'NonSportsSets',    icon: '🃏' },
  yugioh:     { label: 'Yu-Gi-Oh',    db: 'tex7275_Yugioh',      table: 'YugiohSets',       icon: '👁️' },
  funko:      { label: 'Funko',       db: 'tex7275_Funko',       table: 'FunkoSets',        icon: '🧸' },
}

export const categories = {
  'Main Sports':    ['baseball','basketball','football','soccer','hockey','ufc','wrestling','racing'],
  'Other Sports':   ['miscSports','multiSport','boxing','cricket','formula1','golf','rugby','softball','tennis'],
  'Gaming & Other': ['gaming','magic','pokemon','nonsports','yugioh','funko'],
}

// ── Derived lists (single source of truth) ───────────────────────────────────
// Everything that needs to iterate categories, or validate a db/table on the
// server, derives from the `sports` map above so there is nothing to keep in
// sync. server.js imports VALID_SET_TABLES / VALID_DBS from here instead of
// hand-maintaining its own allow-list.
export const SPORT_MAP = Object.entries(sports).map(([key, s]) => ({ key, ...s }))
export const SPORTS_LIST = SPORT_MAP.map(s => s.label)
export const VALID_SET_TABLES = [...new Set(SPORT_MAP.map(s => s.table))]
export const VALID_DBS = [...new Set(SPORT_MAP.map(s => s.db))]

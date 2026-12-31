// Deep per-tab tour steps. Each step spotlights a control (via a data-tour
// marker) inside the given tab. Keep selectors in sync with the data-tour
// attributes placed in the tab components.
export const TAB_TOUR = {
  summary: [
    { selector: '[data-tour="summary-kpis"]', title: 'Headline KPIs', body: 'Totals for the sport: sets, cards, Catalogued % (sets with a built catalog), Card List %, and average cards per set. Total Value shows for admins.' },
    { selector: '[data-tour="summary-progress"]', title: 'Checkbox Progress', body: 'How complete each tracked flag is across all sets — Catalogued, Card List, Card Type, Set Type, Mfg/Brand, TCDB, Release Date — with done / remaining counts.' },
    { selector: '[data-tour="summary-category"]', title: 'Category Aggregates', body: 'Per-category rollup (sets, catalogued, card list, cards, value). Click a column header to sort; high-value categories are tinted.' },
    { selector: '[data-tour="summary-cardtype"]', title: 'Card Type breakdown', body: 'Total sets and total cards for each Card Type — NULL, Insert, Parallel, Base.' },
    { selector: '[data-tour="summary-mfgbrand"]', title: 'Manufacturer & Brand', body: 'How many sets have a manufacturer and brand, plus the top manufacturers, brands and manufacturer+brand pairs by sets and cards. Blank values and “None” count as unspecified and are shown as coverage gaps, not ranked.' },
    { selector: '[data-tour="summary-refresh"]', title: 'Refresh', body: 'Re-pull the latest numbers any time.' },
  ],
  'set-finder': [
    { selector: '[data-tour="sf-view"]', title: 'Set Finder / TCDB view', body: 'Toggle between the full editor and the TCDB-focused layout (which hides the List card). Same underlying data — just a different field set.' },
    { selector: '[data-tour="sf-actions"]', title: 'Focus · Add · Bulk · Sort', body: 'Hide filters to focus on the table, add a single set, bulk add/update from a CSV, and sort by Set Name.' },
    { selector: '[data-tour="sf-filters"]', title: 'Filters', body: 'Narrow the list by Year, Brand, and Manufacturer, or search a set name. Every field you edit saves automatically.' },
    { selector: '[data-tour="sf-table"]', title: 'Inline set editor', body: 'Each set expands into field cards — card type, statuses, card list, TCDB, release date, cards/serial. Cards in Set completion (🎯) and pull/review live here too.' },
  ],
  numbers: [
    { selector: '[data-tour="nu-filters"]', title: 'Filters', body: 'Search by set name or filter by card count. This tab is the one place to edit per-set attributes.' },
    { selector: '[data-tour="nu-table"]', title: 'Attribute editor', body: 'Edit Total Cards plus Memorabilia, Rookie, Autograph and Serial counts inline. Use 🔍 to research a set, Open for its link, and 🗑 to delete it.' },
  ],
  'set-editor': [
    { selector: '[data-tour="se-filters"]', title: 'Filters', body: 'Search and filter sets by completion status to find what still needs curating.' },
    { selector: '[data-tour="se-table"]', title: 'Curate Card Type / Set Type / Mfg-Brand', body: 'Edit these three fields and mark their completion statuses for each set in one pass. Changes save as you go.' },
  ],
  'set-cards': [
    { selector: '[data-tour="sc-main"]', title: 'Cards in a Set', body: 'Pick a set to see its catalogued cards. Inside a set you get SCP/PriceCharting + eBay prices, collapsible column groups, per-card 💲 price and 🔨 eBay lookups, plus "Update All Prices" and "Update eBay (this page)".' },
  ],
  'price-guide': [
    { selector: '[data-tour="pg-step1"]', title: 'Step 1 — CSV → review sheet', body: 'Upload a PriceCharting price-guide CSV. The browser parses it and downloads a review spreadsheet where you add the set_id for each row.' },
    { selector: '[data-tour="pg-step2"]', title: 'Step 2 — import', body: 'Upload the reviewed sheet back. Rows import into this sport’s Cards catalog and each touched set is marked done.' },
  ],
  year: [
    { selector: '[data-tour="ys-kpis"]', title: 'Year totals', body: 'Totals across all years: years tracked, sets, cards, and value.' },
    { selector: '[data-tour="ys-toolbar"]', title: 'Filter by year', body: 'Jump to a single year or change page size. Rows are colour-coded by decade.' },
    { selector: '[data-tour="ys-table"]', title: 'Per-year completion', body: 'For each year: set count, cards, value, and % complete pills for Catalogued, Card List, Card Type, Set Type and Mfg/Brand.' },
  ],
  'card-list': [
    { selector: '[data-tour="cl-kpis"]', title: 'Card List coverage', body: 'How many sets have their checklist / card list done.' },
    { selector: '[data-tour="cl-filters"]', title: 'Filters', body: 'Find sets with or without a card list, or by card count.' },
    { selector: '[data-tour="cl-table"]', title: 'Mark card lists done', body: 'Flag which sets have a complete checklist so they roll up into the progress metrics.' },
  ],
  bulk: [
    { selector: '[data-tour="bu-import"]', title: 'Import CSV', body: 'Update many sets at once from the template. Keep id + the columns you want to change; a blank cell is left unchanged (type \\N to clear). Re-importing the same file is safe.' },
    { selector: '[data-tour="bu-export"]', title: 'Export CSV', body: 'Export sets (optionally by year) in the same template columns, so the file re-imports cleanly.' },
    { selector: '[data-tour="bu-delete"]', title: 'Delete by ID', body: 'Paste set IDs to permanently remove them.' },
    { selector: '[data-tour="bu-progress"]', title: 'Progress by Year', body: 'Track how far along each release year is and mark years Done.' },
  ],
}

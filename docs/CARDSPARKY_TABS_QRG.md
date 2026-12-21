# CardSparky — Left Sidebar Quick Reference Guide

How the left-hand navigation works: who can see each tab, and what you can do in it.

## Access model (the short version)
Four **plan tiers** (low → high) plus an internal **Admin** role:

| Role / Plan | Price | Who |
|---|---|---|
| **Guest** | — | Not signed in |
| **Explorer** | Free | Signed-in free account |
| **Collector** | $5.99/mo | |
| **Premier** | $12.99/mo | |
| **Elite** | $27.99/mo | |
| **Admin** | internal | You / staff — sees everything |

- A tab shows once your plan reaches its **minimum tier**. Higher-tier tabs appear greyed/locked with an upgrade prompt.
- **Admin-only** tabs (Research, Advanced) are hidden from everyone except Admin.
- **Usage limits by tier:** Explorer = 50 lookups/day, 100 cards · Collector = 500/day, 5,000 cards · Premier = 2,000/day, 50,000 cards · Elite & Admin = unlimited.

---

## The sidebar is grouped into 5 sections

### 🗂 COLLECT
| Tab | Who can access | What you can do |
|---|---|---|
| 🏠 **Home** | Everyone (incl. guests) | Dashboard landing page — announcements, tips, and (for members) your KPIs + quick links. Admins land here with quick access to Research. |
| 📚 **Learn Hub** | Everyone | Educational content: collecting guides, grading/condition help, buying & selling how-tos, glossary, research-tools guide. Read-only reference. |
| 🃏 **My Cards** | Signed-in users (your own collection) | Manage your personal collection. Sub-tabs: **Add Cards**, **Individual Cards**, **All Card Summary**, **Player Summary**, **Purchase Name**. (See My Cards detail below.) |
| ❤️ **Wishlist** | Everyone | Track cards you want to buy. |
| 💼 **Portfolio** | **Collector+** | Portfolio value tracking and ROI over your collection. |

### 🔎 DISCOVER
| Tab | Who can access | What you can do |
|---|---|---|
| 🔎 **Set Explorer** | Everyone (columns tier-gated) | Browse the public card catalog by sport/year/brand. **Checklist** (number/name/rookie) is free; **prices** need Collector+; **grade tiers + trends** need Premier+. Read-only. |
| 🔎 **Advanced Search** | **Premier+** | Multi-criteria search across cards with saveable search presets. |
| 📊 **Analysis** | **Elite + Admin** | Catalog analytics. Sub-tabs: **Cross-Sport Analytics**, **Price Tracking**, **Set Completion**, **Custom Reports** (no-price sets, no-checklist sets, top-20 by value, sets by year, category summary). |

### 🛒 SELL
| Tab | Who can access | What you can do |
|---|---|---|
| 🛒 **Shopping Cart** | **Premier+** | Add items and manage your cart for purchases. |
| 💳 **Checkout** | **Premier+** | Complete a purchase (payment flow). |
| 📦 **Shipping** | **Premier+** | Generate shipping labels for orders. |
| 🛍️ **eBay Manager** | **Elite + Admin** | Manage your connected eBay seller account — inventory, listings, orders — and push your cards to eBay. |

### 👤 ACCOUNT
| Tab | Who can access | What you can do |
|---|---|---|
| 👑 **Premium** | Everyone | View subscription plans and upgrade/downgrade your tier. |
| 🤝 **Community** | Everyone | Community forum — threads and discussion. |
| 🛠️ **Tools** | Everyone | Miscellaneous collector utility tools. |

### 🔧 ADMIN (Admin only)
| Tab | Who can access | What you can do |
|---|---|---|
| 🔍 **Research** | **Admin only** | The catalog-building / QA workbench. Pick a category (sport/game), then work its sub-tabs (below). Customers see the read-only **Set Explorer** instead. |
| 🚀 **Advanced** | **Admin only** | Advanced / power features and experimental tools. |

---

## My Cards — sub-tabs (your own collection; any signed-in user)
| Sub-tab | What you can do |
|---|---|
| **Add Cards** | Add cards three ways: single form, bulk grid, or the guided **🪄 Wizard** (Sport → set autocomplete → details). Search a price source and **link** a product (or **Link only** with no price). Duplicate-detection warns before adding a near-match. |
| **Individual Cards** | The full card grid. Inline-edit any field (autosave), **bulk field edit** on selected rows, **Import CSV** / Export CSV, **🔗 Map Unmapped** assistant, server-side filter/sort/search with debounced live search, **saved views** (filters + columns), per-card drawer with a **price sparkline** and **Recent Changes / Revert**, price refresh, and delete. |
| **All Card Summary** | Totals and value rolled up by sport. |
| **Player Summary** | Totals and value rolled up by player. |
| **Purchase Name** | Totals rolled up by purchase source/batch. |
| *(Collection Insights panel)* | Health score, mapping/price/cost coverage, Top Value Cards, and **Recent Movers** (from price history). |

---

## Research — sub-tabs (Admin only; pick a category first)
| Sub-tab | What you can do |
|---|---|
| **Summary** | Read-only completion dashboard — category aggregates, status buckets (New/Completed), and a checkbox-progress tracker. |
| **Set Finder** | Main editor. Browse/filter sets by Year/Brand/Manufacturer; every field autosaves on edit; add a set; **bulk CSV import/update**. |
| **TCDB** | Same grid focused on the TCDB check workflow. |
| **Numbers Update** | Edit price info, total cards, Pass/Fail, and Memorabilia/Rookie/Auto/Serial flags. |
| **Set Editor** | Edit Card Type, Set Type, and Mfg/Brand fields and mark each area done. |
| **Cards in Set** | View the per-set card checklist/catalog (read-only). |
| **Year Summary** | Completion roll-ups by release year. |
| **Card List Update** | Flag which sets have a card list/checklist. |
| **Bulk Update** | CSV import with **per-year progress tracking** so finished years aren't re-downloaded. |

---

## Quick "who sees what" cheat sheet
- **Guest / Explorer (free):** Home, Learn Hub, My Cards, Wishlist, Set Explorer, Premium, Community, Tools.
- **Collector (+$5.99):** everything above **+ Portfolio**.
- **Premier (+$12.99):** **+ Advanced Search, Shopping Cart, Checkout, Shipping**.
- **Elite (+$27.99):** **+ eBay Manager, Analysis**.
- **Admin:** **everything + Research + Advanced**.

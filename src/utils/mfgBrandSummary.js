// Manufacturer & Brand analysis for Research > Summary.
//
// Input: rows from ONE grouped scan of a Sets table, already normalised in SQL
// so that NULL / blank / 'None' arrive as null ("unspecified"):
//   [{ m: 'Topps Co' | null, b: 'Topps' | null, sets: 12, cards: 3400 }, ...]
// Output: coverage totals plus ranked manufacturer / brand lists and the top
// manufacturer+brand pairs. Unspecified values are never ranked; they show up
// in the coverage numbers (totalSets - setsWithMfg, etc.).

const num = v => Number(v) || 0

// Rank a Map<key, {label, sets, cards, topSets}> by sets desc, then name.
function rank(map, limit) {
  return [...map.values()]
    .map(({ label, sets, cards }) => ({ label, sets, cards }))
    .sort((a, b) => b.sets - a.sets || a.label.localeCompare(b.label))
    .slice(0, limit)
}

// Merge case variants ("Topps" / "topps") under one key; the label shown is the
// spelling that contributed the most sets.
function add(map, value, sets, cards) {
  const key = value.toLowerCase()
  const cur = map.get(key)
  if (!cur) { map.set(key, { label: value, sets, cards, topSets: sets }); return }
  cur.sets += sets
  cur.cards += cards
  if (sets > cur.topSets) { cur.label = value; cur.topSets = sets }
}

export function buildMfgBrandSummary(rows, { limit = 50, pairLimit = 10 } = {}) {
  const mfg = new Map()
  const brand = new Map()
  const pairs = new Map()
  let totalSets = 0, totalCards = 0
  let setsWithMfg = 0, cardsWithMfg = 0, setsWithBrand = 0, cardsWithBrand = 0

  for (const r of rows || []) {
    const sets = num(r.sets)
    const cards = num(r.cards)
    const m = r.m == null ? null : String(r.m)
    const b = r.b == null ? null : String(r.b)
    totalSets += sets
    totalCards += cards
    if (m !== null) { setsWithMfg += sets; cardsWithMfg += cards; add(mfg, m, sets, cards) }
    if (b !== null) { setsWithBrand += sets; cardsWithBrand += cards; add(brand, b, sets, cards) }
    if (m !== null && b !== null) {
      const key = `${m.toLowerCase()}\u0000${b.toLowerCase()}`
      const cur = pairs.get(key)
      if (cur) { cur.sets += sets; cur.cards += cards }
      else pairs.set(key, { manufacturer: m, brand: b, sets, cards })
    }
  }

  return {
    coverage: {
      totalSets, totalCards,
      setsWithMfg, cardsWithMfg, distinctMfgs: mfg.size,
      setsWithBrand, cardsWithBrand, distinctBrands: brand.size,
    },
    manufacturers: rank(mfg, limit),
    brands: rank(brand, limit),
    pairs: [...pairs.values()]
      .sort((a, b) => b.sets - a.sets || a.manufacturer.localeCompare(b.manufacturer) || a.brand.localeCompare(b.brand))
      .slice(0, pairLimit),
  }
}

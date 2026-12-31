import { describe, it, expect } from 'vitest'
import { buildMfgBrandSummary } from './mfgBrandSummary.js'

describe('buildMfgBrandSummary', () => {
  const rows = [
    { m: 'Topps Co', b: 'Topps', sets: 10, cards: 1000 },
    { m: 'Topps Co', b: 'Bowman', sets: 5, cards: 400 },
    { m: 'Panini Group', b: 'Prizm', sets: 7, cards: 900 },
    { m: null, b: 'Orphan Brand', sets: 3, cards: 50 },   // brand only
    { m: 'Leaf', b: null, sets: 2, cards: 30 },            // manufacturer only
    { m: null, b: null, sets: 20, cards: 600 },            // unspecified (blank/None/NULL)
  ]

  it('computes coverage with unspecified derived from totals', () => {
    const { coverage } = buildMfgBrandSummary(rows)
    expect(coverage.totalSets).toBe(47)
    expect(coverage.totalCards).toBe(2980)
    expect(coverage.setsWithMfg).toBe(24)      // 10+5+7+2
    expect(coverage.cardsWithMfg).toBe(2330)
    expect(coverage.setsWithBrand).toBe(25)    // 10+5+7+3
    expect(coverage.distinctMfgs).toBe(3)
    expect(coverage.distinctBrands).toBe(4)
    expect(coverage.totalSets - coverage.setsWithMfg).toBe(23)
  })

  it('ranks by sets then name and never ranks unspecified', () => {
    const { manufacturers, brands } = buildMfgBrandSummary(rows)
    expect(manufacturers.map(x => x.label)).toEqual(['Topps Co', 'Panini Group', 'Leaf'])
    expect(manufacturers[0]).toEqual({ label: 'Topps Co', sets: 15, cards: 1400 })
    expect(brands.map(x => x.label)).toEqual(['Topps', 'Prizm', 'Bowman', 'Orphan Brand'])
    expect(manufacturers.some(x => x.label == null || x.label === '')).toBe(false)
  })

  it('only pairs rows that have BOTH manufacturer and brand', () => {
    const { pairs } = buildMfgBrandSummary(rows)
    expect(pairs).toHaveLength(3)
    expect(pairs[0]).toEqual({ manufacturer: 'Topps Co', brand: 'Topps', sets: 10, cards: 1000 })
  })

  it('merges case variants and keeps the dominant spelling', () => {
    const { manufacturers, coverage } = buildMfgBrandSummary([
      { m: 'topps co', b: 'A', sets: 2, cards: 10 },
      { m: 'Topps Co', b: 'B', sets: 5, cards: 20 },
    ])
    expect(manufacturers).toEqual([{ label: 'Topps Co', sets: 7, cards: 30 }])
    expect(coverage.distinctMfgs).toBe(1)
  })

  it('honours limits and survives empty / string-number input', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ m: `M${i}`, b: `B${i}`, sets: String(i + 1), cards: String(i) }))
    const out = buildMfgBrandSummary(many, { limit: 5, pairLimit: 3 })
    expect(out.manufacturers).toHaveLength(5)
    expect(out.pairs).toHaveLength(3)
    expect(out.coverage.distinctMfgs).toBe(30)
    const empty = buildMfgBrandSummary([])
    expect(empty.coverage.totalSets).toBe(0)
    expect(empty.manufacturers).toEqual([])
    expect(buildMfgBrandSummary(null).pairs).toEqual([])
  })
})

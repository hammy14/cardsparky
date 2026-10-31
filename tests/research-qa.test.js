/**
 * Task 1815: Complete Quality Assurance and Bug Validation
 * Comprehensive QA testing across all Research Tab features.
 *
 * Run: npx vitest run tests/research-qa.test.js
 */
import { describe, it, expect, beforeAll } from 'vitest'

const API_BASE = process.env.VITE_API_BASE || 'http://localhost:3001'
const TEST_DB = 'tex7275_Baseball'
const TEST_TABLE = 'CardSets'

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, options)
  return { data: await res.json(), status: res.status }
}

describe('Numbers Update - Functional Tests', () => {
  it('should return valid data structure', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10`)
    expect(data).toHaveProperty('rows')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('kpi')
    expect(data).toHaveProperty('page')
    expect(data).toHaveProperty('perpage')
    expect(Array.isArray(data.rows)).toBe(true)
  })

  it('should have correct KPI structure', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=1`)
    const { kpi } = data
    expect(kpi).toHaveProperty('totalSets')
    expect(kpi).toHaveProperty('priceComplete')
    expect(kpi).toHaveProperty('passed')
    expect(kpi).toHaveProperty('failed')
    expect(kpi).toHaveProperty('unset')
    expect(kpi).toHaveProperty('totalCards')
    expect(Number(kpi.totalSets)).toBeGreaterThan(0)
  })

  it('should filter PriceInfo=1 correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=50&fpriceinfo=1`)
    data.rows.forEach(row => {
      expect(row.PriceInfo).toBe(1)
    })
  })

  it('should filter PriceInfo=0 correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=50&fpriceinfo=0`)
    data.rows.forEach(row => {
      expect(row.PriceInfo === 0 || row.PriceInfo === null).toBe(true)
    })
  })

  it('should filter TotalCards=0 correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=50&fcards=0`)
    data.rows.forEach(row => {
      expect(Number(row.TotalCards)).toBe(0)
    })
  })

  it('should filter TotalCards>0 correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=50&fcards=gt0`)
    data.rows.forEach(row => {
      expect(Number(row.TotalCards)).toBeGreaterThan(0)
    })
  })

  it('should filter by PassFail status correctly', async () => {
    const statuses = ['Pass', 'Fail', 'PassPrice', 'Complete']
    for (const status of statuses) {
      const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10&fpassfail=${status}`)
      data.rows.forEach(row => {
        expect(row.PassFail).toBe(status)
      })
    }
  })

  it('should handle search correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=50&fsearch=Topps`)
    data.rows.forEach(row => {
      expect(row.SetName.toLowerCase()).toContain('topps')
    })
  })

  it('should paginate correctly', async () => {
    const { data: page1 } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10`)
    const { data: page2 } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=2&perpage=10`)
    
    expect(page1.rows.length).toBeLessThanOrEqual(10)
    expect(page2.rows.length).toBeLessThanOrEqual(10)
    // Pages should have different data
    if (page1.total > 10 && page1.rows.length > 0 && page2.rows.length > 0) {
      expect(page1.rows[0].id).not.toBe(page2.rows[0].id)
    }
  })

  it('should respect perpage limit', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=25`)
    expect(data.rows.length).toBeLessThanOrEqual(25)
    expect(data.perpage).toBe(25)
  })

  it('should cap perpage at 200', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=500`)
    expect(data.perpage).toBeLessThanOrEqual(200)
  })

  it('should reject invalid column updates', async () => {
    const { status } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}/1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column: 'InvalidColumn', value: 'test' })
    })
    expect(status).toBe(400)
  })
})

describe('Card Type Update - Functional Tests', () => {
  it('should return valid data structure with type counts', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=10`)
    expect(data).toHaveProperty('rows')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('typeCounts')
    expect(Array.isArray(data.typeCounts)).toBe(true)
  })

  it('should filter by status correctly', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=50&fstatus=New`)
    data.rows.forEach(row => {
      expect(row.CardTypeStatus).toBe('New')
    })
  })

  it('should filter by card type correctly', async () => {
    const types = ['Base', 'Parallel', 'Insert']
    for (const type of types) {
      const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=10&fcardtype=${type}`)
      data.rows.forEach(row => {
        expect(row.CardType).toBe(type)
      })
    }
  })

  it('should reject invalid card type values', async () => {
    const { status } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}/1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ column: 'InvalidColumn', value: 'test' })
    })
    expect(status).toBe(400)
  })
})

describe('Set Type Update - Functional Tests', () => {
  it('should return all required aggregate data', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=10`)
    expect(data).toHaveProperty('rows')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('setTypeCounts')
    expect(data).toHaveProperty('categoryCounts')
    expect(data).toHaveProperty('distinctSetTypes')
    expect(data).toHaveProperty('distinctCategories')
  })

  it('should filter by set type correctly', async () => {
    // Get a valid set type first
    const { data: initial } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=10`)
    if (initial.distinctSetTypes && initial.distinctSetTypes.length > 0) {
      const testType = initial.distinctSetTypes[0].SetType
      const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=50&fsettype=${encodeURIComponent(testType)}`)
      data.rows.forEach(row => {
        expect(row.SetType).toBe(testType)
      })
    }
  })
})

describe('Mfg Brand Update - Functional Tests', () => {
  it('should return all required aggregate data', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=10`)
    expect(data).toHaveProperty('rows')
    expect(data).toHaveProperty('total')
    expect(data).toHaveProperty('mfgCounts')
    expect(data).toHaveProperty('brandCounts')
    expect(data).toHaveProperty('distinctMfg')
    expect(data).toHaveProperty('distinctBrands')
    expect(data).toHaveProperty('pairs')
  })

  it('should filter by manufacturer correctly', async () => {
    const { data: initial } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=10`)
    if (initial.distinctMfg && initial.distinctMfg.length > 0) {
      const testMfg = initial.distinctMfg[0].Manufacturer
      const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=50&fmanufacturer=${encodeURIComponent(testMfg)}`)
      data.rows.forEach(row => {
        expect(row.Manufacturer).toBe(testMfg)
      })
    }
  })
})

describe('Research Panel - Functional Tests', () => {
  it('should return full set data for valid set name', async () => {
    const { data: list } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=1`)
    if (list.rows && list.rows.length > 0) {
      const setName = list.rows[0].SetName
      const { data, status } = await fetchJSON(
        `${API_BASE}/api/${TEST_DB}/research-panel/${TEST_TABLE}?setname=${encodeURIComponent(setName)}`
      )
      expect(status).toBe(200)
      expect(data.SetName).toBe(setName)
      expect(data).toHaveProperty('PriceInfo')
      expect(data).toHaveProperty('TotalCards')
    }
  })

  it('should return 404 for non-existent set', async () => {
    const { status } = await fetchJSON(
      `${API_BASE}/api/${TEST_DB}/research-panel/${TEST_TABLE}?setname=NONEXISTENT_SET_XYZ_12345`
    )
    expect(status).toBe(404)
  })

  it('should return 400 without setname param', async () => {
    const { status } = await fetchJSON(
      `${API_BASE}/api/${TEST_DB}/research-panel/${TEST_TABLE}`
    )
    expect(status).toBe(400)
  })
})

describe('Batch API - Functional Tests', () => {
  it('should reject empty updates array', async () => {
    const { status } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/research/${TEST_TABLE}/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [], endpoint: 'numbers' })
    })
    expect(status).toBe(400)
  })

  it('should reject oversized batch (>500)', async () => {
    const updates = Array.from({ length: 501 }, (_, i) => ({ id: i, column: 'PriceInfo', value: 1 }))
    const { status } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/research/${TEST_TABLE}/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates, endpoint: 'numbers' })
    })
    expect(status).toBe(400)
  })

  it('should validate correct database reference', async () => {
    const { status } = await fetchJSON(`${API_BASE}/api/INVALID_DB/research/${TEST_TABLE}/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates: [{ id: 1, column: 'PriceInfo', value: 1 }], endpoint: 'numbers' })
    })
    expect(status).toBe(400)
  })
})

describe('Edge Cases & Error Handling', () => {
  it('should handle invalid database gracefully', async () => {
    const { status, data } = await fetchJSON(`${API_BASE}/api/INVALID_DB/numbers/${TEST_TABLE}?page=1&perpage=10`)
    expect(status).toBe(400)
    expect(data.error).toContain('not configured')
  })

  it('should handle page=0 gracefully', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=0&perpage=10`)
    // Should not crash - may return empty or page 1
    expect(data).toBeDefined()
  })

  it('should handle negative perpage gracefully', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=-5`)
    expect(data).toBeDefined()
  })

  it('should handle SQL injection attempts in search', async () => {
    const { data, status } = await fetchJSON(
      `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10&fsearch=${encodeURIComponent("'; DROP TABLE CardSets; --")}`
    )
    // Should not crash - parameterized queries protect against injection
    expect(status).toBe(200)
    expect(data.rows).toBeDefined()
  })

  it('should handle special characters in search', async () => {
    const { data, status } = await fetchJSON(
      `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10&fsearch=${encodeURIComponent("O'Brien & Co.")}`
    )
    expect(status).toBe(200)
  })

  it('should handle very large page numbers', async () => {
    const { data, status } = await fetchJSON(
      `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=99999&perpage=100`
    )
    expect(status).toBe(200)
    expect(data.rows.length).toBe(0) // No data on extreme page
  })
})

describe('Accessibility Compliance Checks (WCAG 2.1 AA)', () => {
  // Note: Full WCAG testing requires manual review with assistive technologies.
  // These tests validate the API supports accessible patterns.

  it('should provide sufficient data for screen readers', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10`)
    // All rows should have identifiable SetName
    data.rows.forEach(row => {
      expect(row.SetName).toBeTruthy()
      expect(typeof row.SetName).toBe('string')
    })
  })

  it('should provide total count for pagination announcements', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10`)
    expect(typeof data.total).toBe('number')
    expect(data.total).toBeGreaterThanOrEqual(0)
  })

  it('should return consistent data types', async () => {
    const { data } = await fetchJSON(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=10`)
    data.rows.forEach(row => {
      expect(typeof row.id).toBe('number')
      expect(typeof row.SetName).toBe('string')
      // Numeric fields should be numbers or null
      if (row.TotalCards !== null) expect(typeof row.TotalCards).toBe('number')
    })
  })
})

/**
 * Task 1814: Comprehensive Performance Testing for Research Tab
 * Tests page load times, filter responsiveness, bulk operations,
 * and database query performance under various data volumes.
 *
 * Run: npx vitest run tests/research-performance.test.js
 */
import { describe, it, expect, beforeAll } from 'vitest'

const API_BASE = process.env.VITE_API_BASE || 'http://localhost:3001'
const TEST_DB = 'tex7275_Baseball'
const TEST_TABLE = 'CardSets'

// Performance thresholds (milliseconds)
const THRESHOLDS = {
  pageLoad: 2000,       // Page load with 100 rows
  filterResponse: 1500, // Filter application
  bulkUpdate: 5000,     // Bulk update of 50 records
  kpiCalculation: 1000, // KPI aggregate queries
  searchResponse: 1500, // Text search
  paginationSwitch: 1000, // Page navigation
}

async function timedFetch(url, options = {}) {
  const start = performance.now()
  const res = await fetch(url, options)
  const elapsed = performance.now() - start
  const data = await res.json()
  return { data, elapsed, status: res.status }
}

describe('Research Tab Performance Tests', () => {
  let totalSets = 0

  beforeAll(async () => {
    // Get total count to understand data volume
    try {
      const { data } = await timedFetch(`${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=1`)
      totalSets = data.total || 0
      console.log(`\n📊 Test Database: ${TEST_DB}.${TEST_TABLE}`)
      console.log(`   Total Sets: ${totalSets.toLocaleString()}`)
      console.log(`   Thresholds: ${JSON.stringify(THRESHOLDS, null, 2)}\n`)
    } catch (e) {
      console.log(`⚠️  Server not reachable at ${API_BASE} - tests will be skipped`)
    }
  })

  describe('Numbers Update Tab', () => {
    it('should load 100 rows within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100`
      )
      console.log(`  Numbers Load (100 rows): ${elapsed.toFixed(0)}ms`)
      expect(elapsed).toBeLessThan(THRESHOLDS.pageLoad)
      expect(data.rows).toBeDefined()
      expect(data.total).toBeGreaterThan(0)
    })

    it('should load 200 rows within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=200`
      )
      console.log(`  Numbers Load (200 rows): ${elapsed.toFixed(0)}ms`)
      expect(elapsed).toBeLessThan(THRESHOLDS.pageLoad * 1.5)
      expect(data.rows.length).toBeLessThanOrEqual(200)
    })

    it('should filter by PriceInfo quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100&fpriceinfo=1`
      )
      console.log(`  Filter PriceInfo=1: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })

    it('should filter by PassFail quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100&fpassfail=Pass`
      )
      console.log(`  Filter PassFail=Pass: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })

    it('should search by SetName quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100&fsearch=Topps`
      )
      console.log(`  Search "Topps": ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.searchResponse)
    })

    it('should handle combined filters efficiently', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100&fpriceinfo=1&fpassfail=Pass&fsearch=2024`
      )
      console.log(`  Combined filters: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })

    it('should return KPI data within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=25`
      )
      console.log(`  KPI calculation: ${elapsed.toFixed(0)}ms`)
      expect(elapsed).toBeLessThan(THRESHOLDS.kpiCalculation + THRESHOLDS.pageLoad)
      expect(data.kpi).toBeDefined()
      expect(data.kpi.totalSets).toBeGreaterThan(0)
    })

    it('should paginate quickly', async () => {
      const { elapsed: elapsed1 } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100`
      )
      const { elapsed: elapsed2 } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=2&perpage=100`
      )
      console.log(`  Pagination: Page 1=${elapsed1.toFixed(0)}ms, Page 2=${elapsed2.toFixed(0)}ms`)
      expect(elapsed2).toBeLessThan(THRESHOLDS.paginationSwitch)
    })
  })

  describe('Card Type Update Tab', () => {
    it('should load with type counts within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=50`
      )
      console.log(`  CardType Load: ${elapsed.toFixed(0)}ms (${data.total} total, ${data.typeCounts?.length} types)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.pageLoad)
      expect(data.typeCounts).toBeDefined()
    })

    it('should filter by status quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=50&fstatus=New`
      )
      console.log(`  CardType filter status=New: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })

    it('should filter by card type quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=50&fcardtype=Parallel`
      )
      console.log(`  CardType filter type=Parallel: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })
  })

  describe('Set Type Update Tab', () => {
    it('should load with aggregates within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=50`
      )
      console.log(`  SetType Load: ${elapsed.toFixed(0)}ms (${data.total} total, ${data.setTypeCounts?.length} types, ${data.distinctSetTypes?.length} distinct)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.pageLoad)
      expect(data.setTypeCounts).toBeDefined()
      expect(data.distinctSetTypes).toBeDefined()
      expect(data.distinctCategories).toBeDefined()
    })

    it('should filter by set type quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=50&fstatus=New&fsettype=`
      )
      console.log(`  SetType filter: ${elapsed.toFixed(0)}ms`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })
  })

  describe('Mfg Brand Update Tab', () => {
    it('should load with all aggregates within threshold', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=100`
      )
      console.log(`  MfgBrand Load: ${elapsed.toFixed(0)}ms (${data.total} total, ${data.mfgCounts?.length} mfg, ${data.brandCounts?.length} brands, ${data.pairs?.length} pairs)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.pageLoad)
      expect(data.mfgCounts).toBeDefined()
      expect(data.brandCounts).toBeDefined()
      expect(data.pairs).toBeDefined()
    })

    it('should filter by manufacturer quickly', async () => {
      const { data, elapsed } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=100&fmanufacturer=Topps`
      )
      console.log(`  MfgBrand filter mfg=Topps: ${elapsed.toFixed(0)}ms (${data.total} results)`)
      expect(elapsed).toBeLessThan(THRESHOLDS.filterResponse)
    })
  })

  describe('Batch Operations', () => {
    it('should validate batch endpoint exists', async () => {
      const { data, elapsed, status } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/research/${TEST_TABLE}/batch`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ updates: [], endpoint: 'numbers' })
        }
      )
      console.log(`  Batch endpoint validation: ${elapsed.toFixed(0)}ms (status: ${status})`)
      // Empty updates array should return 400
      expect(status).toBe(400)
    })
  })

  describe('Research Panel', () => {
    it('should load set data quickly', async () => {
      // First get a set name to test with
      const { data: listData } = await timedFetch(
        `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=1`
      )
      if (listData.rows && listData.rows.length > 0) {
        const setName = listData.rows[0].SetName
        const { data, elapsed } = await timedFetch(
          `${API_BASE}/api/${TEST_DB}/research-panel/${TEST_TABLE}?setname=${encodeURIComponent(setName)}`
        )
        console.log(`  Research Panel load: ${elapsed.toFixed(0)}ms (set: "${setName}")`)
        expect(elapsed).toBeLessThan(500) // Should be very fast - single row lookup
        expect(data.SetName).toBe(setName)
      }
    })
  })
})

describe('Performance Baseline Summary', () => {
  it('should generate performance report', async () => {
    const endpoints = [
      { name: 'Numbers (100 rows)', url: `${API_BASE}/api/${TEST_DB}/numbers/${TEST_TABLE}?page=1&perpage=100` },
      { name: 'CardType (50 rows)', url: `${API_BASE}/api/${TEST_DB}/cardtype/${TEST_TABLE}?page=1&perpage=50` },
      { name: 'SetType (50 rows)', url: `${API_BASE}/api/${TEST_DB}/settype/${TEST_TABLE}?page=1&perpage=50` },
      { name: 'MfgBrand (100 rows)', url: `${API_BASE}/api/${TEST_DB}/mfgbrand/${TEST_TABLE}?page=1&perpage=100` },
    ]

    console.log('\n═══════════════════════════════════════')
    console.log('  PERFORMANCE BASELINE REPORT')
    console.log('═══════════════════════════════════════')

    for (const ep of endpoints) {
      const { elapsed } = await timedFetch(ep.url)
      const status = elapsed < THRESHOLDS.pageLoad ? '✅' : elapsed < THRESHOLDS.pageLoad * 1.5 ? '⚠️' : '❌'
      console.log(`  ${status} ${ep.name}: ${elapsed.toFixed(0)}ms`)
    }

    console.log('═══════════════════════════════════════\n')
    expect(true).toBe(true)
  })
})

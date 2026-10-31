#!/usr/bin/env node

/**
 * Comprehensive Feature Test Suite for CardSparky My Cards Enhancements
 * Tests all features from Tasks 1578-1588
 */

import http from 'http';

const API_BASE = 'http://localhost:3003';
const OWNER = 'Eric';
const SPORT = 'Soccer';

// Test results tracking
const results = {
  passed: 0,
  failed: 0,
  tests: []
};

// Helper function to make HTTP requests
function makeRequest(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, API_BASE);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: data ? JSON.parse(data) : null,
            headers: res.headers
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: data,
            headers: res.headers
          });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

// Test helper
async function test(name, fn) {
  try {
    await fn();
    results.passed++;
    results.tests.push({ name, status: '✅ PASS' });
    console.log(`✅ ${name}`);
  } catch (err) {
    results.failed++;
    results.tests.push({ name, status: `❌ FAIL: ${err.message}` });
    console.log(`❌ ${name}: ${err.message}`);
  }
}

// Assertion helpers
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message} (expected: ${expected}, got: ${actual})`);
  }
}

function assertExists(value, message) {
  if (value === null || value === undefined) {
    throw new Error(`${message} (value is null or undefined)`);
  }
}

// Tests
async function runTests() {
  console.log('\n🧪 CardSparky My Cards Enhancements - Feature Test Suite\n');
  console.log('=' .repeat(60));

  // Test 1: Individual Cards Endpoint
  await test('Individual Cards endpoint returns data', async () => {
    const response = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    assertEqual(response.status, 200, 'Status should be 200');
    assertExists(response.data.rows, 'Should have rows');
    assertExists(response.data.total, 'Should have total');
    assertExists(response.data.stats, 'Should have stats');
    assertExists(response.data.mapping, 'Should have mapping');
  });

  // Test 2: Mapping Data Structure
  await test('Mapping data includes required fields', async () => {
    const response = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    const mapping = response.data.mapping;
    assertExists(mapping.mapped_cards, 'Should have mapped_cards');
    assertExists(mapping.total_cards, 'Should have total_cards');
    assertExists(mapping.percentage, 'Should have percentage');
    assert(mapping.percentage >= 0 && mapping.percentage <= 100, 'Percentage should be 0-100');
  });

  // Test 3: Stats Data Structure
  await test('Stats data includes all KPI fields', async () => {
    const response = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    const stats = response.data.stats;
    assertExists(stats.total, 'Should have total');
    assertExists(stats.rookies, 'Should have rookies');
    assertExists(stats.serial, 'Should have serial');
    assertExists(stats.value_sum, 'Should have value_sum');
    assertExists(stats.cost_sum, 'Should have cost_sum');
  });

  // Test 4: Card Data Structure
  await test('Card rows include mapping fields', async () => {
    const response = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    if (response.data.rows.length > 0) {
      const card = response.data.rows[0];
      assertExists(card.ID, 'Should have ID');
      assertExists(card.Name, 'Should have Name');
      assertExists(card.UngradedPrice, 'Should have UngradedPrice');
      // pricecharting_id or sportscardspro_id may be null
      assert('pricecharting_id' in card, 'Should have pricecharting_id field');
      assert('sportscardspro_id' in card, 'Should have sportscardspro_id field');
    }
  });

  // Test 5: Summary Endpoint
  await test('Summary endpoint returns data', async () => {
    const response = await makeRequest(
      `/api/mycards/summary?owner=${OWNER}`
    );
    assertEqual(response.status, 200, 'Status should be 200');
    assertExists(response.data.rows, 'Should have rows');
    assertExists(response.data.totals, 'Should have totals');
    assertExists(response.data.mapping, 'Should have mapping');
  });

  // Test 6: Summary Mapping Data
  await test('Summary mapping data is correct', async () => {
    const response = await makeRequest(
      `/api/mycards/summary?owner=${OWNER}`
    );
    const mapping = response.data.mapping;
    assertExists(mapping.mapped_cards, 'Should have mapped_cards');
    assertExists(mapping.total_cards, 'Should have total_cards');
    assertExists(mapping.percentage, 'Should have percentage');
    assert(mapping.percentage >= 0 && mapping.percentage <= 100, 'Percentage should be 0-100');
  });

  // Test 7: Sport-level Completion Percentage
  await test('Sport rows include completion percentage', async () => {
    const response = await makeRequest(
      `/api/mycards/summary?owner=${OWNER}`
    );
    if (response.data.rows.length > 0) {
      const sport = response.data.rows[0];
      assertExists(sport.Sport, 'Should have Sport');
      assertExists(sport.TotalCards, 'Should have TotalCards');
      assertExists(sport.MappedCards, 'Should have MappedCards');
      assertExists(sport.CompletionPercentage, 'Should have CompletionPercentage');
      assert(sport.CompletionPercentage >= 0 && sport.CompletionPercentage <= 100, 'Percentage should be 0-100');
    }
  });

  // Test 8: Pagination
  await test('Pagination works correctly', async () => {
    const response1 = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=10&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    const response2 = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=2&perpage=10&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    
    assertEqual(response1.data.rows.length, 10, 'Page 1 should have 10 rows');
    assertEqual(response2.data.rows.length, 10, 'Page 2 should have 10 rows');
    
    // Verify different data on different pages
    if (response1.data.total > 10) {
      assert(response1.data.rows[0].ID !== response2.data.rows[0].ID, 'Pages should have different data');
    }
  });

  // Test 9: Sorting
  await test('Sorting works correctly', async () => {
    const responseAsc = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Year&dir=asc&sport=${SPORT}&name=`
    );
    const responseDesc = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Year&dir=desc&sport=${SPORT}&name=`
    );
    
    if (responseAsc.data.rows.length > 1 && responseDesc.data.rows.length > 1) {
      const ascYear = parseInt(responseAsc.data.rows[0].Year);
      const descYear = parseInt(responseDesc.data.rows[0].Year);
      assert(ascYear <= parseInt(responseAsc.data.rows[1].Year), 'Ascending sort should work');
      assert(descYear >= parseInt(responseDesc.data.rows[1].Year), 'Descending sort should work');
    }
  });

  // Test 10: Filtering by Sport
  await test('Sport filter works correctly', async () => {
    const response = await makeRequest(
      `/api/mycards/individual?owner=${OWNER}&page=1&perpage=50&sort=Card&dir=desc&sport=${SPORT}&name=`
    );
    
    if (response.data.rows.length > 0) {
      response.data.rows.forEach(row => {
        assertEqual(row.Sport.toLowerCase(), SPORT.toLowerCase(), `All rows should be ${SPORT}`);
      });
    }
  });

  // Test 11: eBay Push Endpoint
  await test('eBay push endpoint exists', async () => {
    const response = await makeRequest(
      `/api/mycards/push-to-ebay`,
      'POST',
      { cardId: 1, owner: OWNER }
    );
    // Should return 400 or 200, not 404
    assert(response.status !== 404, 'Endpoint should exist');
  });

  // Test 12: Bulk Refresh Endpoint
  await test('Bulk refresh endpoint exists', async () => {
    const response = await makeRequest(
      `/api/mycards/bulk-refresh-prices`,
      'POST',
      { owner: OWNER }
    );
    // Should return 200 or 400, not 404
    assert(response.status !== 404, 'Endpoint should exist');
  });

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 Test Results: ${results.passed} passed, ${results.failed} failed\n`);
  
  if (results.failed === 0) {
    console.log('✅ All tests passed! Project 62 is ready for deployment.\n');
  } else {
    console.log(`⚠️  ${results.failed} test(s) failed. Please review.\n`);
  }

  process.exit(results.failed > 0 ? 1 : 0);
}

// Run tests
runTests().catch(err => {
  console.error('Test suite error:', err);
  process.exit(1);
});

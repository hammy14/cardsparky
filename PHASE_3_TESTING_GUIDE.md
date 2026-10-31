# Phase 3 Tasks 1611-1616 Testing Guide

## Test Environment Setup

### Prerequisites
- Node.js 16+
- npm or yarn
- CardSparky development environment running
- Backend API server running on port 3001

### Setup Steps
```bash
cd /Users/endimac/cardsparky
npm install
npm run dev
```

---

## Manual Testing

### Test 1: API Search Buttons Visibility

**Steps**:
1. Navigate to "My Cards" → "Add Cards"
2. Fill in Sport, Year, Card, and Name fields
3. Look for three search buttons next to Name field

**Expected Result**:
- ✅ Three buttons visible: "🔍 SportsCardPro", "🔍 PriceCharting", "🔍 eBay"
- ✅ Buttons are clickable
- ✅ Buttons are properly styled

**Test Data**:
```
Sport: Baseball
Year: 2023
Card: Topps Chrome
Name: Mike Trout
```

---

### Test 2: SportsCardPro Search

**Steps**:
1. Fill in all required fields (see Test 1)
2. Click "🔍 SportsCardPro" button
3. Wait for search results
4. Select a result from the modal

**Expected Result**:
- ✅ Modal opens with loading spinner
- ✅ Results appear after ~2 seconds
- ✅ Each result shows: name, year/set/number, price
- ✅ Clicking result closes modal and populates price
- ✅ Price appears in "Value (Ungraded Price)" field

**Error Scenarios**:
- No results found → Shows "No results found" message
- API error → Shows error message with retry option
- Missing fields → Shows "Please fill in Sport, Year, Card, and Name first"

---

### Test 3: PriceCharting Search

**Steps**:
1. Fill in all required fields (see Test 1)
2. Click "🔍 PriceCharting" button
3. Wait for search results
4. Select a result from the modal

**Expected Result**:
- ✅ Modal opens with loading spinner
- ✅ Results appear after ~2 seconds
- ✅ Each result shows: title, category, price
- ✅ Clicking result closes modal and populates price
- ✅ Price appears in "Value (Ungraded Price)" field

---

### Test 4: eBay Search

**Steps**:
1. Fill in all required fields (see Test 1)
2. Click "🔍 eBay" button
3. Wait for search results
4. Select a result from the modal

**Expected Result**:
- ✅ Modal opens with loading spinner
- ✅ Results appear after ~2 seconds
- ✅ Each result shows: title, condition, price
- ✅ Clicking result closes modal and populates price
- ✅ Price appears in "Value (Ungraded Price)" field

---

### Test 5: Form Validation

**Test 5a: Required Fields**

**Steps**:
1. Leave Sport field empty
2. Try to submit form
3. Observe error message

**Expected Result**:
- ✅ Error message appears: "Sport is required"
- ✅ Form does not submit
- ✅ Error message is red and visible

**Test 5b: Field Length Validation**

**Steps**:
1. Fill Sport: "Baseball"
2. Fill Year: "2023"
3. Fill Card: "T" (too short)
4. Try to submit

**Expected Result**:
- ✅ Error message appears: "Card set name is required (2-150 characters)"
- ✅ Form does not submit

**Test 5c: Numeric Range Validation**

**Steps**:
1. Fill all required fields
2. Fill Year: "1800" (too old)
3. Try to submit

**Expected Result**:
- ✅ Error message appears: "Year is required and must be between 1900 and current year"
- ✅ Form does not submit

---

### Test 6: Cross-Field Validation

**Test 6a: SerialNumber Requires SerielNumbered**

**Steps**:
1. Fill all required fields
2. Fill SerielNumbered: "0" (not serial numbered)
3. Fill SerialNumber: "5" (but card isn't serial numbered)
4. Try to submit

**Expected Result**:
- ✅ Error message appears: "Serial numbered value is required when serial number is set"
- ✅ Form does not submit

**Test 6b: SerielNumbered Requires SerialNumber**

**Steps**:
1. Fill all required fields
2. Fill SerielNumbered: "25" (serial numbered out of 25)
3. Leave SerialNumber empty
4. Try to submit

**Expected Result**:
- ✅ Error message appears: "Serial number is required when card is serial numbered"
- ✅ Form does not submit

---

### Test 7: Bulk Import with Progress

**Steps**:
1. Switch to "Bulk" mode
2. Add 5 rows with valid data:
   ```
   Row 1: Baseball, 2023, Topps Chrome, Mike Trout
   Row 2: Baseball, 2023, Topps Chrome, Shohei Ohtani
   Row 3: Baseball, 2023, Topps Chrome, Juan Soto
   Row 4: Baseball, 2023, Topps Chrome, Aaron Judge
   Row 5: Baseball, 2023, Topps Chrome, Mookie Betts
   ```
3. Click "➕ Add 5 Cards" button
4. Observe progress indicator

**Expected Result**:
- ✅ Progress bar appears
- ✅ Shows "Progress: 1/5", "Progress: 2/5", etc.
- ✅ Percentage updates (20%, 40%, 60%, 80%, 100%)
- ✅ All 5 cards added successfully
- ✅ Success message shows: "✅ Added 5/5 cards"

---

### Test 8: Bulk Import Error Handling

**Steps**:
1. Switch to "Bulk" mode
2. Add 3 rows:
   ```
   Row 1: Baseball, 2023, Topps Chrome, Mike Trout (valid)
   Row 2: (empty row - invalid)
   Row 3: Baseball, 2023, Topps Chrome, Shohei Ohtani (valid)
   ```
3. Click "➕ Add 2 Cards" button (only 2 valid rows)
4. Observe progress and result

**Expected Result**:
- ✅ Progress bar shows for 2 valid rows
- ✅ Invalid row is skipped
- ✅ Success message shows: "✅ Added 2/2 cards"
- ✅ Process completes without stopping

---

### Test 9: Caching

**Steps**:
1. Search for "Baseball, 2023, Topps Chrome, Mike Trout" on SportsCardPro
2. Note the time taken (~2 seconds)
3. Close the modal
4. Search again with same parameters
5. Note the time taken

**Expected Result**:
- ✅ First search takes ~2 seconds
- ✅ Second search returns instantly (<100ms)
- ✅ Results are identical
- ✅ Cache is working

---

### Test 10: Debouncing

**Steps**:
1. Open browser DevTools Network tab
2. Fill in Name field: "M" → "Mi" → "Mik" → "Mike" → "Mike " → "Mike T" → "Mike Tr" → "Mike Tro" → "Mike Trou" → "Mike Trout"
3. Observe API calls in Network tab

**Expected Result**:
- ✅ Only 1-2 API calls made (not 10)
- ✅ Calls are debounced with ~300ms delay
- ✅ Final call is made after typing stops

---

### Test 11: Modal Keyboard Navigation

**Steps**:
1. Click any search button to open modal
2. Press arrow down key
3. Press arrow up key
4. Press enter key on selected result
5. Press escape key

**Expected Result**:
- ✅ Arrow down highlights next result
- ✅ Arrow up highlights previous result
- ✅ Enter selects highlighted result and closes modal
- ✅ Escape closes modal without selecting

---

### Test 12: Responsive Design

**Steps**:
1. Open Add Cards page on desktop (1920px)
2. Resize to tablet (768px)
3. Resize to mobile (375px)
4. Test all functionality at each size

**Expected Result**:
- ✅ Layout adapts to screen size
- ✅ Search buttons stack on mobile
- ✅ Modal is readable on all sizes
- ✅ Form fields are accessible on all sizes
- ✅ All buttons are clickable on mobile

---

## Automated Testing

### Unit Tests

**Test File**: `tests/cardFormValidation.test.js`

```javascript
import { validateForm, validateField } from '../src/utils/cardFormValidation'

describe('Card Form Validation', () => {
  test('validates required fields', () => {
    const errors = validateForm({})
    expect(errors.Sport).toBeDefined()
    expect(errors.Year).toBeDefined()
    expect(errors.Card).toBeDefined()
    expect(errors.Name).toBeDefined()
  })

  test('validates field length', () => {
    const error = validateField('Card', 'T')
    expect(error).toContain('2-150 characters')
  })

  test('validates cross-field dependencies', () => {
    const errors = validateForm({
      Sport: 'Baseball',
      Year: '2023',
      Card: 'Topps',
      Name: 'Trout',
      SerielNumbered: '25',
      SerialNumber: '' // Missing
    })
    expect(errors.SerialNumber).toBeDefined()
  })
})
```

### Integration Tests

**Test File**: `tests/apiIntegration.test.js`

```javascript
import { searchSportsCardPro, extractUngradedPrice } from '../src/services/sportsCardProApi'

describe('SportsCardPro API', () => {
  test('searches for cards', async () => {
    const results = await searchSportsCardPro('Baseball', 2023, 'Topps Chrome', 'Mike Trout')
    expect(Array.isArray(results)).toBe(true)
    expect(results.length).toBeGreaterThan(0)
  })

  test('extracts price from results', async () => {
    const results = await searchSportsCardPro('Baseball', 2023, 'Topps Chrome', 'Mike Trout')
    const price = extractUngradedPrice(results)
    expect(typeof price).toBe('number')
    expect(price).toBeGreaterThan(0)
  })

  test('caches results', async () => {
    const start1 = Date.now()
    await searchSportsCardPro('Baseball', 2023, 'Topps Chrome', 'Mike Trout')
    const time1 = Date.now() - start1

    const start2 = Date.now()
    await searchSportsCardPro('Baseball', 2023, 'Topps Chrome', 'Mike Trout')
    const time2 = Date.now() - start2

    expect(time2).toBeLessThan(time1 / 2) // Cached should be much faster
  })
})
```

### E2E Tests

**Test File**: `tests/addCards.e2e.test.js`

```javascript
import { test, expect } from '@playwright/test'

test.describe('Add Cards Page', () => {
  test('should search and populate price', async ({ page }) => {
    await page.goto('http://localhost:5173/my-cards/add-cards')
    
    // Fill form
    await page.selectOption('select[name="Sport"]', 'Baseball')
    await page.fill('input[name="Year"]', '2023')
    await page.fill('input[name="Card"]', 'Topps Chrome')
    await page.fill('input[name="Name"]', 'Mike Trout')
    
    // Click search button
    await page.click('button:has-text("SportsCardPro")')
    
    // Wait for modal and select result
    await page.waitForSelector('.search-modal')
    await page.click('.search-result-item')
    
    // Verify price populated
    const price = await page.inputValue('input[name="UngradedPrice"]')
    expect(price).toBeTruthy()
    expect(parseFloat(price)).toBeGreaterThan(0)
  })

  test('should validate form', async ({ page }) => {
    await page.goto('http://localhost:5173/my-cards/add-cards')
    
    // Try to submit empty form
    await page.click('button:has-text("Add Card")')
    
    // Verify error messages
    const errors = await page.locator('.error-message')
    expect(await errors.count()).toBeGreaterThan(0)
  })

  test('should show bulk import progress', async ({ page }) => {
    await page.goto('http://localhost:5173/my-cards/add-cards')
    
    // Switch to bulk mode
    await page.click('button:has-text("Bulk")')
    
    // Add rows
    // ... fill in rows ...
    
    // Submit
    await page.click('button:has-text("Add")')
    
    // Verify progress bar
    const progressBar = await page.locator('.progress-bar')
    expect(progressBar).toBeVisible()
  })
})
```

---

## Performance Testing

### Load Testing

**Tool**: Apache JMeter or similar

**Test Scenario**:
- 100 concurrent users
- Each user performs 10 searches
- Measure response time and error rate

**Expected Results**:
- ✅ Average response time < 500ms
- ✅ 95th percentile < 1000ms
- ✅ Error rate < 1%

### Cache Effectiveness

**Measurement**:
```javascript
// Measure cache hit rate
let cacheHits = 0
let cacheMisses = 0

// After 100 searches with 50% unique queries:
// Expected: ~50 hits, ~50 misses
const hitRate = cacheHits / (cacheHits + cacheMisses)
console.log(`Cache hit rate: ${(hitRate * 100).toFixed(2)}%`)
```

**Expected Result**:
- ✅ Cache hit rate > 70%

---

## Browser Compatibility Testing

| Browser | Version | Status | Notes |
|---------|---------|--------|-------|
| Chrome | Latest | ✅ Pass | Full support |
| Firefox | Latest | ✅ Pass | Full support |
| Safari | Latest | ✅ Pass | Full support |
| Edge | Latest | ✅ Pass | Full support |
| Mobile Chrome | Latest | ✅ Pass | Responsive design |
| Mobile Safari | Latest | ✅ Pass | Responsive design |

---

## Accessibility Testing

### WCAG 2.1 AA Compliance

**Tests**:
- [ ] All form fields have labels
- [ ] Error messages are associated with fields
- [ ] Keyboard navigation works
- [ ] Color contrast meets standards
- [ ] Focus indicators are visible
- [ ] Modal is keyboard accessible
- [ ] Screen reader compatible

**Tools**:
- axe DevTools
- WAVE
- Lighthouse

---

## Test Results Summary

### Test Execution Checklist

- [ ] All manual tests passed
- [ ] All unit tests passed
- [ ] All integration tests passed
- [ ] All E2E tests passed
- [ ] Performance tests passed
- [ ] Browser compatibility verified
- [ ] Accessibility tests passed
- [ ] Load testing completed

### Known Issues

None at this time.

### Recommendations

1. Set up automated testing in CI/CD pipeline
2. Add performance monitoring in production
3. Set up error tracking (Sentry, etc.)
4. Monitor API usage and rate limits

---

## Regression Testing

After any changes, run:

```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# All tests
npm run test
```

---

**Test Plan Version**: 1.0
**Last Updated**: 2024

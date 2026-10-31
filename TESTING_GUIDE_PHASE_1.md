# Phase 1 UI Features - Testing Guide

## Quick Start

1. **Dev Server**: Running on http://localhost:5173 ✅
2. **Login**: Use any credentials or guest mode
3. **Navigate**: Click on the new tabs in the main navigation

---

## Test Cases for Each Feature

### 1. Conditions Guide (📋)
**URL**: http://localhost:5173?tab=conditions

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Content displays properly
- [ ] All condition categories are visible
- [ ] Descriptions are readable
- [ ] Images/icons load correctly (if any)
- [ ] Responsive on mobile view

**Expected Behavior**:
- Shows card condition grades and descriptions
- Displays visual examples of each condition
- Provides guidance on condition assessment

---

### 2. Imperfections Guide (🔍)
**URL**: http://localhost:5173?tab=imperfections

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Content displays properly
- [ ] All imperfection types are listed
- [ ] Descriptions are clear
- [ ] Visual examples are visible
- [ ] Responsive on mobile view

**Expected Behavior**:
- Shows types of card imperfections
- Provides visual examples of each imperfection type
- Helps users identify and assess card damage

---

### 3. Shopping Cart (🛒)
**URL**: http://localhost:5173?tab=cart

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Cart displays (empty initially)
- [ ] Can add items to cart (if integration available)
- [ ] Items persist in localStorage
- [ ] Can remove items from cart
- [ ] Cart total calculates correctly
- [ ] Grouped by seller (if applicable)
- [ ] Responsive on mobile view

**Expected Behavior**:
- Shows shopping cart with items
- Displays item details (name, price, quantity)
- Groups items by seller
- Allows quantity adjustment
- Shows cart total
- Persists data in browser storage

---

### 4. Checkout Flow (💳)
**URL**: http://localhost:5173?tab=checkout

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Checkout form displays
- [ ] All form fields are visible
- [ ] Form validation works
- [ ] Can enter shipping address
- [ ] Can enter payment information
- [ ] Order summary displays
- [ ] Responsive on mobile view

**Expected Behavior**:
- Shows multi-step checkout process
- Collects shipping and payment information
- Displays order summary
- Validates form inputs
- Provides clear error messages

---

### 5. Shipping Label Generator (📦)
**URL**: http://localhost:5173?tab=shipping

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Form displays for shipping details
- [ ] Can enter recipient address
- [ ] Can select shipping method
- [ ] Can generate shipping label
- [ ] Label preview displays
- [ ] Can print/download label
- [ ] Responsive on mobile view

**Expected Behavior**:
- Provides form to enter shipping details
- Generates shipping labels
- Shows label preview
- Allows printing or downloading
- Integrates with shipping carriers (if applicable)

---

### 6. Advanced Search (🔎)
**URL**: http://localhost:5173?tab=search

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Search input field is visible
- [ ] Can type search queries
- [ ] Suggestions appear (if implemented)
- [ ] Filter options display
- [ ] Can apply filters (brand, sport, year, condition, etc.)
- [ ] Search results display
- [ ] Can save searches
- [ ] Responsive on mobile view

**Expected Behavior**:
- Provides advanced search with multiple filters
- Shows search suggestions
- Displays search results
- Allows saving favorite searches
- Supports sorting and filtering

---

### 7. Wishlist (❤️)
**URL**: http://localhost:5173?tab=wishlist

**What to Test**:
- [ ] Tab appears in navigation
- [ ] Component loads without errors
- [ ] Can create new wishlist
- [ ] Wishlist name input works
- [ ] Can add items to wishlist
- [ ] Wishlist items display
- [ ] Can remove items from wishlist
- [ ] Can delete wishlist
- [ ] Multiple wishlists can be created
- [ ] Wishlist data persists
- [ ] Responsive on mobile view

**Expected Behavior**:
- Allows creating multiple wishlists
- Can add/remove items from wishlists
- Shows wishlist items with details
- Persists data in database or localStorage
- Allows sharing wishlists (if implemented)

---

### 8. Price Alerts (⏰) - *Optional*
**URL**: http://localhost:5173?tab=price-alerts (if added)

**What to Test**:
- [ ] Tab appears in navigation (if added)
- [ ] Component loads without errors
- [ ] Can set price alerts
- [ ] Can specify target price
- [ ] Can select cards to monitor
- [ ] Alerts display
- [ ] Can remove alerts
- [ ] Responsive on mobile view

**Expected Behavior**:
- Allows setting price alerts for cards
- Monitors price changes
- Notifies when prices drop below target
- Shows alert history

---

## Cross-Feature Tests

### Navigation
- [ ] Can click between all tabs smoothly
- [ ] Tab state persists when navigating away and back
- [ ] URL updates correctly when changing tabs
- [ ] Browser back/forward buttons work

### Performance
- [ ] Page loads quickly
- [ ] No console errors
- [ ] No memory leaks
- [ ] Smooth animations/transitions

### Styling & Layout
- [ ] All components match app theme
- [ ] Consistent spacing and typography
- [ ] Icons display correctly
- [ ] Colors are consistent
- [ ] Responsive on mobile (< 768px)
- [ ] Responsive on tablet (768px - 1024px)
- [ ] Responsive on desktop (> 1024px)

### Data Persistence
- [ ] Cart items persist after page reload
- [ ] Wishlist items persist after page reload
- [ ] User preferences are saved
- [ ] No data loss on navigation

---

## Browser Console Checks

Open browser DevTools (F12) and check:

- [ ] No JavaScript errors
- [ ] No warnings (except expected ones)
- [ ] No network errors (404, 500, etc.)
- [ ] API calls are successful (if applicable)
- [ ] No CORS issues

---

## Accessibility Checks

- [ ] All buttons are keyboard accessible
- [ ] Tab order is logical
- [ ] Form labels are associated with inputs
- [ ] Color contrast is sufficient
- [ ] Screen reader friendly (if applicable)

---

## Performance Checks

- [ ] Page load time < 3 seconds
- [ ] No layout shifts
- [ ] Smooth scrolling
- [ ] No jank during interactions
- [ ] Images load quickly

---

## Test Results Template

```
Feature: [Feature Name]
Date: [Date]
Tester: [Name]
Browser: [Browser/Version]
Device: [Device Type]

Results:
- [ ] All tests passed
- [ ] Some tests failed
- [ ] Critical issues found

Issues Found:
1. [Issue 1]
2. [Issue 2]

Notes:
[Additional notes]
```

---

## Known Limitations

1. **Price Alerts**: Not yet added to main navigation (can be added if needed)
2. **API Integration**: Some features may require backend API integration
3. **Data Persistence**: Currently uses localStorage; may need database integration
4. **Payment Processing**: Checkout flow may need payment gateway integration

---

## Next Steps After Testing

1. Fix any bugs found during testing
2. Optimize performance if needed
3. Add missing API integrations
4. Deploy to staging environment
5. Conduct user acceptance testing (UAT)
6. Deploy to production

---

## Support

For issues or questions:
1. Check browser console for errors
2. Review component files in `/src/components/`
3. Check CSS files in `/src/styles/`
4. Review the integration documentation

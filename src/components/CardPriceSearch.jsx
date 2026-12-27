import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { API } from '../config/api'
import { SPORTS_CARDPRO, CARD_PRICE_TIERS, CARD_RETAIL_BUY, CARD_RETAIL_SELL } from '../constants/cardFields'
import './CardPriceSearch.css'

/**
 * Unified card price search used by both Individual Cards (mode="link") and
 * Add Cards (mode="apply"). Consolidates the previously duplicated logic in
 * PriceChartingSearch and PriceSearchButton.
 *
 * Props:
 *  - mode: 'link' (existing card → link id + apply price to DB) | 'apply' (new card → return id/price)
 *  - sport, year, card (set), name, number, type, owner
 *  - cardId          (link mode: the DB row id)
 *  - currentValue    (link mode: current UngradedPrice, for display)
 *  - existingProductId (link mode: already-saved sportscardspro_id/pricecharting_id.
 *                        When set, skips the auto keyword search on open and goes
 *                        straight to that product's price panel instead.)
 *  - onLinked(productId)                 (link mode)
 *  - onPriceApplied(price, productId, apiType)
 *  - onClose()       (optional)
 */
export default function CardPriceSearch({
  mode = 'apply',
  sport, year, card, name, number, type, owner,
  cardId, currentValue, existingProductId,
  onLinked, onPriceApplied, onLinkOnly, onStatsSaved, onClose,
}) {
  const isSportsCard = sport && SPORTS_CARDPRO.includes(sport)
  const apiType = isSportsCard ? 'sportscardspro' : 'pricecharting'

  // Card set names usually already lead with the year (e.g. "2023 Topps Update"),
  // so only prepend the year when the set doesn't already contain it — avoids
  // "2023 2023 Topps…" in both the query and the header.
  const setHasYear = !!(year && card && String(card).includes(String(year)))
  const setLabel = [setHasYear ? '' : year, card].filter(Boolean).join(' ').trim()

  // SportsCardsPro / PriceCharting store the player + card number in the
  // product-name ("Lewis Miley #A-LW") and the year/brand/set in the
  // console-name ("Soccer Cards 2023 Topps Finest UEFA Club Autograph"). Their
  // full-text search matches tokens across both, but is very sensitive: our DB's
  // verbose set name ("2023-24 Finest UEFA Club Competitions Autographs") rarely
  // matches, so the old single query returned 0 results for most cards.
  //
  // Empirically (tested against already-mapped cards as ground truth), the
  // strongest single token is the card NUMBER, and adding the full/multi-word
  // year often HURTS. So we build an ordered chain of progressively broader
  // queries and use the first one that returns any results. This lifted match
  // rate from ~20% to ~83% in testing.
  const buildQueryChain = useCallback(() => {
    const firstYear = (String(year || '').match(/\d{4}/) || [''])[0]
    const clean = s => String(s || '').replace(/\s+/g, ' ').trim()
    const numTok = number ? `#${clean(number)}` : ''
    // First 2 words of the set with the year stripped out (brand/line, e.g. "Topps Finest")
    let setNoYear = String(card || '')
    if (firstYear) setNoYear = setNoYear.replace(new RegExp(`\\b${firstYear}(-\\d{2})?\\b`, 'g'), '')
    const set2 = clean(setNoYear).split(' ').slice(0, 2).join(' ')

    const chain = []
    if (name && numTok) chain.push(clean(`${name} ${numTok}`))                       // 1: name #num  (best)
    if (name && numTok && firstYear) chain.push(clean(`${firstYear} ${name} ${numTok}`)) // 2: year name #num
    if (name && numTok && set2) chain.push(clean(`${set2} ${name} ${numTok}`))       // 3: set name #num
    if (name && firstYear) chain.push(clean(`${firstYear} ${name}`))                 // 4: year name
    if (name) chain.push(clean(name))                                                // 5: name only
    // Last-ditch: the old verbose composed query, in case the above all miss.
    chain.push(clean([setLabel, name, numTok].filter(Boolean).join(' ')))
    // De-dupe while preserving order; drop empties.
    return [...new Set(chain.filter(Boolean))]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, number, year, card, setLabel])

  // The best/primary query — shown in the search box as the default.
  const buildQuery = useCallback(() => buildQueryChain()[0] || '', [buildQueryChain])

  const [searchQuery, setSearchQuery] = useState(buildQuery())
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState([])
  const [group, setGroup] = useState('all') // 'all' | 'base' | 'variant'
  const [selectedResult, setSelectedResult] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [priceData, setPriceData] = useState(null)
  const [loadingPrice, setLoadingPrice] = useState(false)
  const [applyingPrice, setApplyingPrice] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  // eBay snapshot capture from within Find & Link (link mode) so both prices
  // can be grabbed without switching to the eBay tab.
  const [ebaySaving, setEbaySaving] = useState(false)
  const [ebayMsg, setEbayMsg] = useState(null)
  // Which grade tier's price gets pushed to Value on Apply. Defaults to
  // Ungraded (loose-price); the user can pick any tier that has a real price
  // (e.g. the card came back PSA 10, so they apply the PSA 10 tier instead).
  const [selectedTierKey, setSelectedTierKey] = useState('loose-price')
  // Manual product-ID entry (#367): when the keyword search can't find the
  // card, let the user paste a known SportsCardPro/PriceCharting product id and
  // apply/link it directly, using the same price panel as a picked result.
  const [manualId, setManualId] = useState('')
  const debounceTimer = useRef(null)
  // Race-safety for overlapping searches: a monotonic sequence id so only the
  // latest search may mutate state, plus a handle to abort the previous
  // in-flight request. Without this, a slower earlier search could resolve
  // after a newer one and clobber it — the cause of results appearing and then
  // being replaced by "no results found".
  const searchSeqRef = useRef(0)
  const searchAbortRef = useRef(null)

  const isVariant = (r) => /\[.+\]/.test(r?.['product-name'] || '')

  // Confidence score: SET(console-name) weighted highest, then name, year, number, base/variant match
  function scoreResult(r) {
    const pname = (r['product-name'] || '').toLowerCase()
    const cname = (r['console-name'] || '').toLowerCase()
    const hay = `${cname} ${pname}`
    let score = 0
    if (card) {
      const setTokens = card.toLowerCase().split(/\s+/).filter(t => t.length > 1)
      const matched = setTokens.filter(t => cname.includes(t)).length
      if (setTokens.length) score += (matched / setTokens.length) * 50
    }
    if (name) {
      const nameTokens = name.toLowerCase().split(/\s+/).filter(t => t.length > 1)
      const matched = nameTokens.filter(t => pname.includes(t)).length
      if (nameTokens.length) score += (matched / nameTokens.length) * 25
    }
    if (year && hay.includes(String(year))) score += 12
    if (number) {
      const num = String(number).replace(/[^a-z0-9]/gi, '').toLowerCase()
      const pnum = pname.replace(/[^a-z0-9]/gi, '')
      if (num && pnum.includes(num)) score += 8
    }
    if (type) {
      const t = String(type).toLowerCase()
      if (t === 'base' && !isVariant(r)) score += 5
      if ((t === 'parallel' || t === 'insert') && isVariant(r)) score += 5
    }
    return Math.min(100, Math.round(score))
  }

  // Scored + grouped results. Base cards sort first (they're the majority of
  // what's added), then by confidence score within base and within variants.
  const scored = useMemo(() => {
    const withScore = results.map(r => ({ ...r, _score: scoreResult(r), _variant: isVariant(r) }))
    return withScore.sort((a, b) => {
      if (a._variant !== b._variant) return a._variant ? 1 : -1
      return b._score - a._score
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, card, name, year, number, type])

  const counts = useMemo(() => ({
    all: scored.length,
    base: scored.filter(r => !r._variant).length,
    variant: scored.filter(r => r._variant).length,
  }), [scored])

  const visible = useMemo(() => {
    if (group === 'base') return scored.filter(r => !r._variant)
    if (group === 'variant') return scored.filter(r => r._variant)
    return scored
  }, [scored, group])

  useEffect(() => { setSelectedIndex(0) }, [group, results])

  // Low-level single search. Resolves to an array of products, or throws
  // (AbortError on supersede/timeout, or a real error). No state mutation here
  // so it can be reused by both the single (manual) and chained (auto) search.
  async function fetchSearchOnce(q, signal) {
    const url = `${API.BASE}/api/${apiType}/search?q=${encodeURIComponent(q)}`
    const response = await fetch(url, { signal })
    if (!response.ok) {
      const txt = await response.text()
      throw new Error(`API error: ${response.status} - ${txt.substring(0, 100)}`)
    }
    const data = await response.json()
    const list = Array.isArray(data) ? data : (Array.isArray(data.products) ? data.products : null)
    if (!list) throw new Error(data.error || data['error-message'] || 'Search failed')
    return list
  }

  // Set up race-safety (sequence id + abort of the previous in-flight request)
  // and return helpers. Only the latest search may mutate state.
  function beginSearch() {
    const mySeq = ++searchSeqRef.current
    if (searchAbortRef.current) searchAbortRef.current.abort()
    const controller = new AbortController()
    searchAbortRef.current = controller
    return { controller, isCurrent: () => mySeq === searchSeqRef.current }
  }

  // Manual/single search (search box, Enter, button, back-to-results).
  async function runSearch(query) {
    const q = (query ?? searchQuery).trim()
    if (!q) { setResults([]); return }
    const { controller, isCurrent } = beginSearch()
    setSearching(true)
    setError(null)
    let timedOut = false
    const timeoutId = setTimeout(() => { timedOut = true; controller.abort() }, 15000)
    try {
      const list = await fetchSearchOnce(q, controller.signal)
      if (!isCurrent()) return
      setResults(list); setSelectedResult(null); setPriceData(null)
    } catch (err) {
      if (err.name === 'AbortError') {
        if (timedOut && isCurrent()) { setError('Search timed out. Try a more specific term.'); setResults([]) }
        return
      }
      if (!isCurrent()) return
      setError(err.message); setResults([])
    } finally {
      clearTimeout(timeoutId)
      if (isCurrent()) setSearching(false)
    }
  }

  // Smart auto-search: try progressively broader queries and use the first
  // that returns any results. Dramatically improves the auto-match rate on
  // open, since a card's verbose DB set name rarely matches SCP/PC directly.
  async function runSmartSearch(queries) {
    const list = (queries || []).map(q => q.trim()).filter(Boolean)
    if (!list.length) { setResults([]); return }
    const { controller, isCurrent } = beginSearch()
    setSearching(true)
    setError(null)
    let timedOut = false
    const timeoutId = setTimeout(() => { timedOut = true; controller.abort() }, 15000)
    let lastErr = null
    try {
      for (const q of list) {
        let products = []
        try {
          products = await fetchSearchOnce(q, controller.signal)
        } catch (err) {
          if (err.name === 'AbortError') throw err // supersede/timeout — bail out
          lastErr = err // real error for this query; try the next broader one
          continue
        }
        if (!isCurrent()) return // a newer search took over
        if (products.length > 0) {
          setResults(products); setSelectedResult(null); setPriceData(null)
          setSearchQuery(q) // reflect the query that actually worked
          return
        }
      }
      // Nothing matched across the whole chain.
      if (!isCurrent()) return
      setResults([])
      if (lastErr) setError(lastErr.message)
    } catch (err) {
      if (err.name === 'AbortError') {
        if (timedOut && isCurrent()) { setError('Search timed out. Try a more specific term.'); setResults([]) }
        return
      }
      if (!isCurrent()) return
      setError(err.message); setResults([])
    } finally {
      clearTimeout(timeoutId)
      if (isCurrent()) setSearching(false)
    }
  }

  function handleInput(v) {
    setSearchQuery(v)
    clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => runSearch(v), 350)
  }

  // On open: if the card already has a saved SCP/PriceCharting id, skip the
  // keyword search entirely and pull that exact product's price instead —
  // avoids re-searching (and possibly re-matching to the wrong product) for
  // a card that's already linked. Otherwise run the smart chained auto-search.
  useEffect(() => {
    const chain = buildQueryChain()
    setSearchQuery(chain[0] || '')
    if (existingProductId) {
      handleSelectResult({ id: existingProductId }, { skipLink: true })
    } else if (chain.length) {
      runSmartSearch(chain)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSelectResult(result, { skipLink = false } = {}) {
    setSelectedResult(result)
    setLoadingPrice(true)
    setError(null)
    try {
      // Link mode: attach the product id to the existing card first
      // (skipped when we're just re-pulling a product the card is already
      // linked to — no need to re-write the same id).
      if (mode === 'link' && !skipLink) {
        const linkEndpoint = isSportsCard ? '/api/mycards/link-sportscardspro' : '/api/mycards/link-pricecharting'
        const linkBody = isSportsCard
          ? { cardId, sportscardsproProdId: result.id, owner }
          : { cardId, pricechartingId: result.id, owner }
        const linkRes = await fetch(`${API.BASE}${linkEndpoint}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(linkBody),
        })
        if (!linkRes.ok) throw new Error('Failed to link card')
        onLinked?.(result.id)
      }
      const priceRes = await fetch(`${API.BASE}/api/${apiType}/price/${result.id}?owner=${encodeURIComponent(owner || '')}`)
      const info = await priceRes.json().catch(() => ({}))
      if (!priceRes.ok) {
        // Surface plan-limit messages (429/403) cleanly
        throw new Error(info.error || `Failed to fetch price (${priceRes.status})`)
      }
      if (info.error) throw new Error(info.error)
      setPriceData(info)
      setSelectedTierKey('loose-price')
    } catch (err) {
      setError(err.message)
      setSelectedResult(null)
    } finally {
      setLoadingPrice(false)
    }
  }

  const loosePrice = priceData ? priceData['loose-price'] : null
  const looseUnavailable = loosePrice === null || loosePrice === 'N/A' || loosePrice === undefined

  // Price for whichever tier is currently selected (defaults to Ungraded).
  const selectedTier = CARD_PRICE_TIERS.find(t => t.key === selectedTierKey) || CARD_PRICE_TIERS[0]
  const selectedTierPrice = priceData ? priceData[selectedTierKey] : null
  const selectedTierUnavailable = selectedTierPrice === null || selectedTierPrice === 'N/A' || selectedTierPrice === undefined

  async function handleApplyPrice() {
    if (!priceData || selectedTierUnavailable) return
    setApplyingPrice(true)
    setError(null)
    try {
      const price = parseFloat(selectedTierPrice) || 0
      if (mode === 'link') {
        const updates = [{ column: 'UngradedPrice', value: price }]
        // Record which grade this applied price corresponds to, so the
        // Graded column reflects what was actually pushed to Value. The
        // ungraded (loose-price) tier's label is "Ungraded" - we store that
        // rather than an empty string, matching the Value tab's behavior.
        updates.push({ column: 'Graded', value: selectedTier.label })
        for (const u of updates) {
          const res = await fetch(`${API.BASE}/api/mycards/individual/${cardId}`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ column: u.column, value: u.value, owner }),
          })
          if (!res.ok) {
            const info = await res.json().catch(() => ({}))
            throw new Error(info.error || 'Failed to apply price')
          }
        }
      }
      setSuccess(true)
      onPriceApplied?.(price, selectedResult?.id, apiType, selectedTier.label)
      setTimeout(() => setSuccess(false), 2000)
    } catch (err) {
      setError(err.message)
    } finally {
      setApplyingPrice(false)
    }
  }

  // Fetch the current eBay active-listing summary and save it to the card,
  // right here in Find & Link — so linking + both prices happen in one place.
  // Fetches on demand (only when clicked) so it never spends an eBay API call
  // unless the user wants the snapshot. Guarded to never save an empty result.
  async function saveEbaySnapshot() {
    if (mode !== 'link' || !cardId) return
    setEbaySaving(true); setEbayMsg(null)
    try {
      const searchRes = await fetch(`${API.BASE}/api/mycards/ebay-search`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId, cardName: name, cardNumber: number, year, sport, owner }),
      })
      const data = await searchRes.json()
      if (!searchRes.ok) throw new Error(data.error || 'eBay search failed')
      const count = data.count || 0
      if (count === 0) { setEbayMsg('No eBay listings found for this card.'); return }
      const avg = data.averagePrice || 0
      const median = data.medianPrice || 0
      const saveRes = await fetch(`${API.BASE}/api/mycards/save-ebay-stats/${cardId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner, avg, median, count }),
      })
      const sd = await saveRes.json().catch(() => ({}))
      if (!saveRes.ok) throw new Error(sd.error || 'Failed to save eBay stats')
      setEbayMsg(`Saved eBay: avg $${avg.toFixed(2)}, median $${median.toFixed(2)}, ${count} listings.`)
      onStatsSaved?.(cardId, { avg, median, count })
    } catch (err) {
      setEbayMsg(`Error: ${err.message}`)
    } finally {
      setEbaySaving(false)
    }
  }

  // One button (link mode): apply the selected price AND save the eBay snapshot,
  // mirroring the single combined action shown when a card is already linked.
  async function handleApplyBoth() {
    await handleApplyPrice()
    await saveEbaySnapshot()
    // Save-and-close: parent grid is updated via onPriceApplied/onStatsSaved.
    onClose?.()
  }

  // Keyboard: Esc close, Enter search, Arrows navigate, Cmd/Ctrl+S apply
  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') { onClose?.() }
      else if (e.key === 'Enter' && !selectedResult && e.target?.classList?.contains('cps-input')) {
        e.preventDefault(); runSearch()
      } else if (!selectedResult && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        setSelectedIndex(i => Math.max(0, Math.min(visible.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))))
      } else if (!selectedResult && e.key === 'Enter' && visible[selectedIndex]) {
        e.preventDefault(); handleSelectResult(visible[selectedIndex])
      } else if ((e.metaKey || e.ctrlKey) && (e.key === 's' || e.key === 'Enter')) {
        e.preventDefault(); if (priceData && !selectedTierUnavailable && !applyingPrice) handleApplyPrice()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, selectedIndex, selectedResult, priceData, selectedTierUnavailable, applyingPrice])

  const money = (v) => (v === null || v === undefined || v === 'N/A') ? null : `$${v}`
  const confBadge = (s) => s >= 70 ? { label: 'High', cls: 'high' } : s >= 40 ? { label: 'Med', cls: 'med' } : { label: 'Low', cls: 'low' }

  return (
    <div className="cps">
      {/* Card context header — shown only in Add Cards (apply mode). In the
          Price Lookup modal (link mode) the modal header already shows the
          set / name / current value, so this would just duplicate it. */}
      {mode !== 'link' && (
        <div className="cps-context">
          <div className="cps-context-title">{setLabel}</div>
          <div className="cps-context-meta">
            <span>{name}{number ? ` · #${number}` : ''}</span>
          </div>
        </div>
      )}

      {/* Search input */}
      <div className="cps-search-row">
        <input
          className="cps-input"
          type="text"
          placeholder="Search by set, year, name, #number…"
          value={searchQuery}
          onChange={e => handleInput(e.target.value)}
          autoFocus
        />
        <button className="cps-search-btn" onClick={() => runSearch()} disabled={searching || !searchQuery.trim()} title="Search (Enter)">
          {searching ? '⏳' : '🔎'}
        </button>
      </div>

      {error && <div className="cps-error">⚠️ {error}</div>}
      {success && <div className="cps-success">✓ Price applied</div>}

      {/* Results view */}
      {!selectedResult && !loadingPrice && (
        <>
          {scored.length > 0 && (
            <div className="cps-toggle">
              {[
                { v: 'all', label: `All (${counts.all})` },
                { v: 'base', label: `Base (${counts.base})` },
                { v: 'variant', label: `Parallel/Insert (${counts.variant})` },
              ].map(opt => (
                <button
                  key={opt.v}
                  className={group === opt.v ? 'active' : ''}
                  onClick={() => setGroup(opt.v)}
                >{opt.label}</button>
              ))}
            </div>
          )}

          {visible.length > 0 ? (
            <div className="cps-results">
              {visible.slice(0, 25).map((r, idx) => {
                const b = confBadge(r._score)
                return (
                  <div
                    key={r.id || idx}
                    className={`cps-result ${idx === selectedIndex ? 'sel' : ''}`}
                    onClick={() => handleSelectResult(r)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    <div className="cps-result-main">
                      <div className="cps-result-name">
                        {r['product-name']}
                        <span className={`cps-tag ${r._variant ? 'variant' : 'base'}`}>{r._variant ? 'Parallel/Insert' : 'Base'}</span>
                      </div>
                      <div className="cps-result-meta">{r['console-name']} · ID {r.id}</div>
                    </div>
                    <div className="cps-result-side">
                      <span className={`cps-conf ${b.cls}`} title={`Match confidence ${r._score}%`}>{b.label} {r._score}%</span>
                      {r['loose-price'] != null && !isNaN(Number(r['loose-price'])) && (
                        <span className="cps-result-price">${(Number(r['loose-price']) / 100).toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (!searching && searchQuery && (
            <div className="cps-empty">
              <div>No {group !== 'all' ? group : ''} results found</div>
              <div className="cps-manual-id">
                <div className="cps-manual-id-label">Know the {isSportsCard ? 'SportsCardPro' : 'PriceCharting'} product ID? Apply it directly:</div>
                <div className="cps-search-row">
                  <input
                    className="cps-input"
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter product ID (e.g. 11742257)"
                    value={manualId}
                    onChange={e => setManualId(e.target.value.replace(/[^0-9]/g, ''))}
                    onKeyDown={e => { if (e.key === 'Enter' && manualId.trim()) handleSelectResult({ id: manualId.trim() }) }}
                  />
                  <button
                    className="cps-search-btn"
                    onClick={() => manualId.trim() && handleSelectResult({ id: manualId.trim() })}
                    disabled={!manualId.trim()}
                    title="Look up this product ID"
                  >Apply ID</button>
                </div>
              </div>
            </div>
          ))}
        </>
      )}

      {/* Price panel */}
      {(loadingPrice || (priceData && selectedResult)) && (
        <div className="cps-price-panel">
          {loadingPrice ? (
            <div className="cps-loading">Loading price data…</div>
          ) : (
            <>
              <div className="cps-price-head">
                <div>
                  <div className="cps-price-name">{priceData['product-name']}</div>
                  <div className="cps-result-meta">{priceData['console-name']}</div>
                </div>
                <button
                  className="cps-back"
                  onClick={() => {
                    setSelectedResult(null)
                    setPriceData(null)
                    // If we jumped straight here via existingProductId, there's no
                    // results list yet — run the smart chained search so the user
                    // can pick a different product if the saved link is wrong.
                    if (existingProductId && results.length === 0) runSmartSearch(buildQueryChain())
                  }}
                >← Back to results</button>
              </div>

              {/* Grade tiers — click one to choose which price gets pushed to Value on Apply */}
              <div className="cps-tiers">
                {CARD_PRICE_TIERS.map(t => {
                  const val = money(priceData[t.key])
                  const available = !!val
                  const isSelected = selectedTierKey === t.key
                  return (
                    <button
                      key={t.key}
                      type="button"
                      disabled={!available}
                      onClick={() => available && setSelectedTierKey(t.key)}
                      className={`cps-tier ${t.primary ? 'primary' : ''} ${isSelected ? 'selected' : ''}`}
                      title={available ? `Apply this as Value (${t.label})` : 'No price available for this grade'}
                    >
                      <span className="cps-tier-label">{t.label}</span>
                      <span className="cps-tier-value">{val || <span className="cps-na">N/A</span>}</span>
                    </button>
                  )
                })}
              </div>
              <div className="cps-tier-hint">Selected grade for Value: <strong>{selectedTier.label}</strong></div>

              {/* Dealer retail buy / sell */}
              {[...CARD_RETAIL_BUY, ...CARD_RETAIL_SELL].some(t => money(priceData[t.key])) && (
                <div className="cps-retail">
                  <div className="cps-retail-col">
                    <div className="cps-retail-head">Dealer Buy</div>
                    {CARD_RETAIL_BUY.map(t => (
                      <div key={t.key} className="cps-retail-row">
                        <span>{t.label.replace('Buy ', '')}</span>
                        <strong>{money(priceData[t.key]) || <span className="cps-na">N/A</span>}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="cps-retail-col">
                    <div className="cps-retail-head">Dealer Sell</div>
                    {CARD_RETAIL_SELL.map(t => (
                      <div key={t.key} className="cps-retail-row">
                        <span>{t.label.replace('Sell ', '')}</span>
                        <strong>{money(priceData[t.key]) || <span className="cps-na">N/A</span>}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra API signals */}
              <div className="cps-signals">
                {priceData['release-date'] && <span>📅 Released {priceData['release-date']}</span>}
                {priceData['sales-volume'] != null && <span>📈 {priceData['sales-volume']}/yr sold</span>}
              </div>

              {selectedTierUnavailable && (
                <div className="cps-note">No price available for {selectedTier.label} on this product — pick a different grade above.</div>
              )}

              <div className="cps-actions">
                {mode === 'link' ? (
                  <button
                    className="cps-apply"
                    onClick={handleApplyBoth}
                    disabled={applyingPrice || ebaySaving || selectedTierUnavailable}
                    title="Apply this price to the card and save the current eBay snapshot"
                  >
                    {(applyingPrice || ebaySaving) ? '⏳ Saving…' : `✓ Apply ${selectedTier.label} ${money(selectedTierPrice) || ''} + 🛒 eBay`.trim()}
                  </button>
                ) : (
                  <>
                    <button className="cps-apply" onClick={handleApplyPrice} disabled={applyingPrice || selectedTierUnavailable}>
                      {applyingPrice ? '⏳ Applying…' : `✓ Apply ${selectedTier.label} ${money(selectedTierPrice) || ''}`.trim()}
                    </button>
                    {/* Link only (#2045/#2071): attach the product ID without a
                        price, so a product with no price (tier N/A) can still
                        be mapped. Enabled whenever a product is selected. */}
                    {onLinkOnly && selectedResult?.id && (
                      <button
                        type="button"
                        className="cps-back"
                        onClick={() => { onLinkOnly(selectedResult.id, apiType); onClose?.() }}
                        title="Attach this product ID to the card without applying a price"
                      >
                        🔗 Link only (no price)
                      </button>
                    )}
                  </>
                )}
              </div>
              {ebayMsg && (
                <div className={ebayMsg.startsWith('Error') ? 'cps-error' : 'cps-note'}>
                  {ebayMsg.startsWith('Error') ? '⚠️ ' : ''}{ebayMsg}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

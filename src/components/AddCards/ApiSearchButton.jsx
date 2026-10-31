import { useState, useCallback } from 'react'
import SearchModal from './SearchModal'
import './ApiSearchButton.css'

/**
 * API Search Button Component
 * Provides search functionality for external APIs (SportsCardPro, PriceCharting, eBay)
 */
export default function ApiSearchButton({
  apiName,
  sport,
  year,
  card,
  name,
  onPriceSelect,
  searchFn,
  renderResultFn,
  extractPriceFn,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSearch = useCallback(async () => {
    if (!sport || !year || !card || !name) {
      setError('Please fill in Sport, Year, Card, and Name first')
      setIsOpen(true)
      return
    }

    setLoading(true)
    setError(null)
    setResults([])
    setIsOpen(true)

    try {
      const searchResults = await searchFn(sport, year, card, name)
      setResults(searchResults)

      if (searchResults.length === 0) {
        setError('No results found')
      }
    } catch (err) {
      setError(err.message || `Failed to search ${apiName}`)
      console.error(`${apiName} search error:`, err)
    } finally {
      setLoading(false)
    }
  }, [sport, year, card, name, searchFn, apiName])

  const handleSelect = useCallback((result) => {
    const price = extractPriceFn([result])
    if (price !== null && onPriceSelect) {
      onPriceSelect(price)
    }
  }, [extractPriceFn, onPriceSelect])

  return (
    <>
      <button
        type="button"
        className="api-search-btn"
        onClick={handleSearch}
        title={`Search ${apiName} for prices`}
      >
        🔍 {apiName}
      </button>

      <SearchModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={`${apiName} Search Results`}
        results={results}
        loading={loading}
        error={error}
        onSelect={handleSelect}
        renderResult={renderResultFn}
      />
    </>
  )
}

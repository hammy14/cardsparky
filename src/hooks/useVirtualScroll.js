/**
 * Virtual Scroll Hook
 * Task 1605: Performance Optimization
 * 
 * Implements virtual scrolling for large lists
 * Only renders visible items to improve performance
 */

import { useState, useEffect, useCallback, useRef } from 'react'

export function useVirtualScroll(items, itemHeight, containerHeight, overscan = 5) {
  const [scrollTop, setScrollTop] = useState(0)
  const containerRef = useRef(null)

  // Calculate visible range
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan)
  const endIndex = Math.min(
    items.length,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  )

  const visibleItems = items.slice(startIndex, endIndex)
  const offsetY = startIndex * itemHeight

  // Handle scroll
  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop)
  }, [])

  // Total height for the virtual container
  const totalHeight = items.length * itemHeight

  return {
    containerRef,
    handleScroll,
    visibleItems,
    offsetY,
    totalHeight,
    startIndex,
    endIndex,
    visibleCount: endIndex - startIndex
  }
}

export default useVirtualScroll

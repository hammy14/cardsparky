/**
 * Task 1806: Virtual Table component using react-window
 * Renders only visible rows for tables with 100+ rows.
 * Falls back to normal rendering for smaller datasets.
 */
import { useRef, useCallback } from 'react'
import { FixedSizeList as List } from 'react-window'

const VIRTUAL_THRESHOLD = 80 // Only virtualize when row count exceeds this

export default function VirtualTable({ rows, rowHeight = 42, maxHeight = '65vh', renderRow, headerRow, emptyState, className = 'opp-table' }) {
  const containerRef = useRef(null)

  // Calculate container height in pixels from maxHeight
  const getContainerHeight = useCallback(() => {
    if (containerRef.current) {
      return containerRef.current.clientHeight || 500
    }
    // Default height if container not measured yet
    return Math.min(rows.length * rowHeight, 600)
  }, [rows.length, rowHeight])

  // For small datasets, render normally without virtualization
  if (rows.length <= VIRTUAL_THRESHOLD) {
    return (
      <div className="opp-table-wrap" style={{ maxHeight }} ref={containerRef}>
        {rows.length === 0 ? emptyState : (
          <table className={className}>
            <thead className="sticky-header">
              {headerRow}
            </thead>
            <tbody>
              {rows.map((row, index) => renderRow({ row, index, style: {} }))}
            </tbody>
          </table>
        )}
      </div>
    )
  }

  // Virtualized rendering for large datasets
  const listHeight = Math.min(rows.length * rowHeight, parseInt(maxHeight) || 600)

  return (
    <div className="opp-table-wrap" style={{ maxHeight }} ref={containerRef}>
      {rows.length === 0 ? emptyState : (
        <div>
          <table className={className} style={{ tableLayout: 'fixed' }}>
            <thead className="sticky-header">
              {headerRow}
            </thead>
          </table>
          <div style={{ height: Math.min(rows.length * rowHeight, 550), overflow: 'auto' }}>
            <List
              height={Math.min(rows.length * rowHeight, 550)}
              itemCount={rows.length}
              itemSize={rowHeight}
              width="100%"
            >
              {({ index, style }) => {
                const row = rows[index]
                return (
                  <div style={{ ...style, display: 'table', width: '100%', tableLayout: 'fixed' }} className={className}>
                    {renderRow({ row, index, style: {} })}
                  </div>
                )
              }}
            </List>
          </div>
        </div>
      )}
    </div>
  )
}

export { VIRTUAL_THRESHOLD }

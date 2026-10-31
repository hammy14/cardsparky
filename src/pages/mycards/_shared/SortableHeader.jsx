// Shared sortable table header cell for the My Cards summary tabs.
// Announces sort state via aria-sort for accessibility.

export default function SortableHeader({ col, label, sortCol, sortDir, onSort, style = {} }) {
  const active = sortCol === col
  const ariaSort = active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'
  return (
    <th
      className="sortable"
      style={{ cursor: 'pointer', ...style }}
      aria-sort={ariaSort}
      tabIndex={0}
      role="columnheader"
      onClick={() => onSort(col)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSort(col) } }}
    >
      {label} {active ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
    </th>
  )
}

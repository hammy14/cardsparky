// Shared stable, type-aware sorting for the My Cards summary tabs.

// Detect whether a value should be compared numerically.
function isNumericValue(v) {
  if (v === null || v === undefined || v === '') return false
  return !isNaN(Number(v))
}

/**
 * Stable, type-aware sort.
 * - Numeric columns compare as numbers; string columns compare with localeCompare.
 * - Ties preserve original order (stable) via an index tie-breaker.
 * @param {Array<Object>} rows
 * @param {string} col - key to sort by
 * @param {'asc'|'desc'} dir
 * @returns {Array<Object>} a new sorted array
 */
export function stableSort(rows, col, dir = 'asc') {
  const mult = dir === 'asc' ? 1 : -1
  // Decide numeric vs string based on the column's values (ignore blanks)
  const numeric = rows.every(r => isNumericValue(r[col]) || r[col] === null || r[col] === undefined || r[col] === '')
    && rows.some(r => isNumericValue(r[col]))

  return rows
    .map((row, i) => [row, i])
    .sort(([a, ai], [b, bi]) => {
      let cmp
      if (numeric) {
        cmp = (Number(a[col] ?? 0) - Number(b[col] ?? 0))
      } else {
        cmp = String(a[col] ?? '').localeCompare(String(b[col] ?? ''), undefined, { sensitivity: 'base', numeric: true })
      }
      if (cmp !== 0) return cmp * mult
      return ai - bi // stable tie-breaker (original order)
    })
    .map(([row]) => row)
}

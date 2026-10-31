// Shared CSV export helper for the My Cards tabs

/**
 * Download an array-of-arrays as a CSV file.
 * @param {string} filename - download filename (e.g. 'export.csv')
 * @param {string[]} headers - header row
 * @param {Array<Array<any>>} rows - data rows
 */
export function downloadCSV(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map(row => row.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

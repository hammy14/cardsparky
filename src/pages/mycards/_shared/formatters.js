// Shared formatters for the My Cards tabs

export function fcur(n) {
  return '$' + Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function fnum(n) {
  return Number(n ?? 0).toLocaleString()
}

export function fpct(n) {
  return Number(n ?? 0).toFixed(1) + '%'
}

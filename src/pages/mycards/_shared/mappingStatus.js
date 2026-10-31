// Shared mapping-status badge helper for the My Cards tabs

export function getMappingStatusBadge(percentage) {
  if (percentage >= 90) {
    return { icon: '✓', label: 'Complete', color: 'var(--green)', bg: 'rgba(3,194,82,0.15)' }
  } else if (percentage > 0) {
    return { icon: '⚠', label: 'In Progress', color: 'var(--orange)', bg: 'rgba(255,152,0,0.15)' }
  } else {
    return { icon: '✗', label: 'Not Started', color: 'var(--red)', bg: 'rgba(229,62,62,0.15)' }
  }
}

export function statusLabel(percentage) {
  return getMappingStatusBadge(percentage).label
}

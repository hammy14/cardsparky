/**
 * Sport Images Utility
 * Maps sports to emoji icons for visual consistency
 */

export const SPORT_IMAGES = {
  'Baseball': '⚾',
  'Basketball': '🏀',
  'Football': '🏈',
  'Soccer': '⚽',
  'Hockey': '🏒',
  'UFC': '🥊',
  'Wrestling': '🤼',
  'Racing': '🏎️',
  'Formula 1': '🏁',
  'Boxing': '🥊',
  'Golf': '⛳',
  'Tennis': '🎾',
  'Pokemon': '🎮',
  'Magic': '✨',
  'YuGiOh': '🃏',
  'Funko': '🎭',
}

export function getSportImage(sport) {
  return SPORT_IMAGES[sport] || '📦'
}

export function getSportColor(sport) {
  const colors = {
    'Baseball': '#E81B23',
    'Basketball': '#FF6B35',
    'Football': '#003366',
    'Soccer': '#1F4788',
    'Hockey': '#000000',
    'UFC': '#FF6B00',
    'Wrestling': '#FFD700',
    'Racing': '#FF0000',
    'Formula 1': '#FF0000',
    'Boxing': '#000000',
    'Golf': '#2D5016',
    'Tennis': '#FFD700',
    'Pokemon': '#FFCB05',
    'Magic': '#663399',
    'YuGiOh': '#0066CC',
    'Funko': '#FF1493',
  }
  return colors[sport] || '#999999'
}

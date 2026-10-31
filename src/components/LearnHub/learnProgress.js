// Learner progress: completion, points, level, streak, and badges.
// Backed by localStorage. Completion is shared with LearningPaths (cs_learn_progress).

const PROGRESS_KEY = 'cs_learn_progress'   // array of completed section keys
const STREAK_KEY = 'cs_learn_streak'       // { last: 'YYYY-MM-DD', count: n }

const POINTS_PER_LESSON = 10
const LESSONS_PER_LEVEL = 5

function todayStr() { return new Date().toISOString().slice(0, 10) }
function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000)
}

export function getCompleted() {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || [] }
  catch { return [] }
}

// Call on Learn Hub mount: update the daily streak.
export function touchStreak() {
  let s
  try { s = JSON.parse(localStorage.getItem(STREAK_KEY)) } catch {}
  const today = todayStr()
  if (!s || !s.last) s = { last: today, count: 1 }
  else if (s.last === today) { /* already counted today */ }
  else {
    const gap = daysBetween(s.last, today)
    s = gap === 1 ? { last: today, count: (s.count || 0) + 1 } : { last: today, count: 1 }
  }
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(s)) } catch {}
  return s.count
}

export function getStreak() {
  try {
    const s = JSON.parse(localStorage.getItem(STREAK_KEY))
    if (!s || !s.last) return 0
    const gap = daysBetween(s.last, todayStr())
    return gap <= 1 ? (s.count || 0) : 0
  } catch { return 0 }
}

export function getStats() {
  const completed = getCompleted().length
  const points = completed * POINTS_PER_LESSON
  const level = 1 + Math.floor(completed / LESSONS_PER_LEVEL)
  const intoLevel = completed % LESSONS_PER_LEVEL
  const toNext = LESSONS_PER_LEVEL - intoLevel
  const levelPct = Math.round((intoLevel / LESSONS_PER_LEVEL) * 100)
  return { completed, points, level, toNext, levelPct, streak: getStreak() }
}

export const BADGES = [
  { id: 'first-steps', icon: '🎯', name: 'First Steps', desc: 'Complete your first lesson', test: s => s.completed >= 1 },
  { id: 'getting-going', icon: '📚', name: 'Getting Going', desc: 'Complete 5 lessons', test: s => s.completed >= 5 },
  { id: 'scholar', icon: '🎓', name: 'Scholar', desc: 'Complete 10 lessons', test: s => s.completed >= 10 },
  { id: 'expert', icon: '🏆', name: 'Hobby Expert', desc: 'Complete 20 lessons', test: s => s.completed >= 20 },
  { id: 'streak-3', icon: '🔥', name: 'On a Roll', desc: '3-day learning streak', test: s => s.streak >= 3 },
  { id: 'streak-7', icon: '⚡', name: 'Streak Master', desc: '7-day learning streak', test: s => s.streak >= 7 },
  { id: 'level-5', icon: '👑', name: 'Level 5', desc: 'Reach level 5', test: s => s.level >= 5 },
]

export function getBadges() {
  const s = getStats()
  return BADGES.map(b => ({ ...b, earned: b.test(s) }))
}

// Learner progress: completion, points, level, streak, and badges.
// localStorage is the fast local cache + guest store; for signed-in users it is
// synced with the server (/api/learn) so progress persists per-account and
// across devices. Sync getters stay synchronous (read the cache); server writes
// happen in the background.

import { API } from '../../config/api'

const PROGRESS_KEY = 'cs_learn_progress'   // array of completed section keys
const STREAK_KEY = 'cs_learn_streak'       // { last: 'YYYY-MM-DD', count: n }
const TOKEN_KEY = 'cs_token'

const token = () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } }
function setCompletedLocal(arr) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...new Set(arr)])) } catch {}
}
function emitChange() {
  try { window.dispatchEvent(new Event('cs-learn-progress')) } catch {}
}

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

// ── Server sync (signed-in users) ────────────────────────────────────────────
// Pull server progress, union with any local-only completions, push those up
// (migrates existing localStorage progress), and adopt the server streak.
export async function syncFromServer() {
  if (!token()) return
  try {
    const [touchRes, progRes] = await Promise.all([
      fetch(`${API.BASE}/api/learn/streak/touch`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
      fetch(`${API.BASE}/api/learn/progress`),
    ])
    if (progRes.ok) {
      const d = await progRes.json()
      const server = new Set(Array.isArray(d.completed) ? d.completed : [])
      const local = new Set(getCompleted())
      const localOnly = [...local].filter(k => !server.has(k))
      setCompletedLocal([...server, ...local])
      if (localOnly.length) {
        fetch(`${API.BASE}/api/learn/progress/bulk`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: localOnly }),
        }).catch(() => {})
      }
    }
    if (touchRes.ok) {
      const t = await touchRes.json()
      if (typeof t.streak === 'number') {
        try { localStorage.setItem(STREAK_KEY, JSON.stringify({ last: todayStr(), count: t.streak })) } catch {}
      }
    }
    emitChange()
  } catch { /* offline / not critical */ }
}

export function markComplete(key) {
  if (!key) return
  const set = new Set(getCompleted())
  if (!set.has(key)) { set.add(key); setCompletedLocal([...set]); emitChange() }
  if (token()) {
    fetch(`${API.BASE}/api/learn/progress/${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    }).catch(() => {})
  }
}

export function unmarkComplete(key) {
  const set = new Set(getCompleted())
  if (set.has(key)) { set.delete(key); setCompletedLocal([...set]); emitChange() }
  if (token()) {
    fetch(`${API.BASE}/api/learn/progress/${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {})
  }
}

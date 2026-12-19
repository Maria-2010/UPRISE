import { toISODate } from './dates'

export function sessionMinutes(s) {
  const mins = Number(s.duration) || 0
  return mins > 0 ? mins : 0
}

export function totalStudyMinutes(sessions) {
  return sessions.reduce((sum, s) => sum + sessionMinutes(s), 0)
}

export function minutesOn(sessions, iso) {
  return sessions.filter((s) => s.date === iso).reduce((sum, s) => sum + sessionMinutes(s), 0)
}

export function focusMinutes(focusSessions) {
  return focusSessions.filter((f) => !f.breakKind).reduce((sum, f) => sum + (Number(f.duration) || 0), 0)
}

export function minutesInRange(sessions, startISO, endISO) {
  return sessions
    .filter((s) => s.date && s.date >= startISO && s.date <= endISO)
    .reduce((sum, s) => sum + sessionMinutes(s), 0)
}

export function rangeDays(n) {
  const days = []
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(d)
    day.setDate(d.getDate() - i)
    days.push(toISODate(day))
  }
  return days
}

export function computeStreak(sessions) {
  const daysWith = new Set(sessions.filter((s) => sessionMinutes(s) > 0).map((s) => s.date))
  if (daysWith.size === 0) return { current: 0, longest: 0 }
  const today = toISODate(new Date())
  const yesterday = toISODate(new Date(Date.now() - 86400000))
  let current = 0
  if (daysWith.has(today) || daysWith.has(yesterday)) {
    const cursor = new Date(daysWith.has(today) ? today : yesterday)
    while (daysWith.has(toISODate(cursor))) {
      current++
      cursor.setDate(cursor.getDate() - 1)
    }
  }
  const sorted = [...daysWith].sort()
  let longest = 0
  let run = 0
  let prev = null
  for (const iso of sorted) {
    if (prev !== null) {
      const diff = Math.round((new Date(iso) - new Date(prev)) / 86400000)
      run = diff === 1 ? run + 1 : 1
    } else {
      run = 1
    }
    longest = Math.max(longest, run)
    prev = iso
  }
  return { current, longest }
}

export function subjectTotals(sessions) {
  const map = new Map()
  for (const s of sessions) {
    const key = s.subject && s.subject.trim() ? s.subject.trim() : 'General'
    map.set(key, (map.get(key) || 0) + sessionMinutes(s))
  }
  return [...map.entries()].map(([subject, minutes]) => ({ subject, minutes })).sort((a, b) => b.minutes - a.minutes)
}

export function allSubjects({ sessions = [], tasks = [], timetable = [], goals = [] } = {}) {
  const set = new Set()
  const push = (v) => { const t = (v || '').trim(); if (t) set.add(t) }
  sessions.forEach((s) => push(s.subject))
  tasks.forEach((t) => push(t.subject))
  timetable.forEach((e) => push(e.subject))
  goals.forEach((g) => push(g.subject))
  return [...set].sort((a, b) => a.localeCompare(b))
}

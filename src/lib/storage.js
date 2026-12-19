export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage may be unavailable (private mode); app still works in memory.
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // Ignore
  }
}

export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export const STORAGE_VERSION = 2

export const STORAGE_KEYS = {
  version: 'uprise.version',
  profile: 'uprise.profile',
  tasks: 'uprise.tasks',
  view: 'uprise.view',
  sessions: 'uprise.sessions',
  focus: 'uprise.focus',
  goals: 'uprise.goals',
  timetable: 'uprise.timetable',
  settings: 'uprise.settings',
}

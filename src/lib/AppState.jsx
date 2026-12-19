import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { STORAGE_KEYS, STORAGE_VERSION, load, remove, save } from './storage'

const AppStateContext = createContext(null)

function usePersistentState(key, fallback, validate) {
  const [value, setValue] = useState(() => {
    const raw = load(key, fallback)
    return validate ? validate(raw) ?? fallback : raw
  })
  useEffect(() => save(key, value), [key, value])
  return [value, setValue]
}

const nowISO = () => new Date().toISOString()
const isArr = (v) => (Array.isArray(v) ? v : null)
const validTasks = (v) => {
  const arr = isArr(v)
  if (!arr) return null
  return arr.filter((t) => t && typeof t === 'object' && typeof t.title === 'string')
}

const DEFAULT_SETTINGS = { theme: 'midnight', remindersEnabled: false, dailyReminderTime: '18:00' }
const validSettings = (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null
  return { ...DEFAULT_SETTINGS, ...v }
}

export function AppStateProvider({ children }) {
  // Migration: stamp storage version once.
  useEffect(() => {
    if (load(STORAGE_KEYS.version, null) === null) {
      save(STORAGE_KEYS.version, STORAGE_VERSION)
    }
  }, [])

  const [name, setName] = usePersistentState(STORAGE_KEYS.profile, '')
  const [tasks, setTasks] = usePersistentState(STORAGE_KEYS.tasks, [], validTasks)
  const [view, setView] = usePersistentState(STORAGE_KEYS.view, null)
  const [sessions, setSessions] = usePersistentState(STORAGE_KEYS.sessions, [], isArr)
  const [focusSessions, setFocusSessions] = usePersistentState(STORAGE_KEYS.focus, [], isArr)
  const [goals, setGoals] = usePersistentState(STORAGE_KEYS.goals, [], isArr)
  const [timetable, setTimetable] = usePersistentState(STORAGE_KEYS.timetable, [], isArr)
  const [settings, setSettings] = usePersistentState(STORAGE_KEYS.settings, DEFAULT_SETTINGS, validSettings)

  const updateSettings = useCallback((patch) => {
    setSettings((s) => ({ ...s, ...patch }))
  }, [setSettings])

  const addTask = useCallback((task) => {
    setTasks((prev) => [{ ...task, id: crypto.randomUUID(), createdAt: nowISO() }, ...prev])
  }, [setTasks])

  const updateTask = useCallback((id, changes) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...changes, updatedAt: nowISO() } : t)))
  }, [setTasks])

  const deleteTask = useCallback((id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [setTasks])

  const clearTasks = useCallback(() => {
    remove(STORAGE_KEYS.tasks)
    setTasks([])
  }, [setTasks])

  const resetAll = useCallback(() => {
    Object.values(STORAGE_KEYS).forEach((k) => remove(k))
    setTasks([]); setSessions([]); setFocusSessions([]); setGoals([]); setTimetable([])
    setSettings(DEFAULT_SETTINGS); setName(''); setView(null)
  }, [setTasks, setSessions, setFocusSessions, setGoals, setTimetable, setSettings, setName, setView])

  const exportData = useCallback(() => ({
    app: 'UPRISE', version: STORAGE_VERSION, exportedAt: nowISO(),
    data: { profile: name, tasks, sessions, focusSessions, goals, timetable, settings },
  }), [name, tasks, sessions, focusSessions, goals, timetable, settings])

  const importData = useCallback((payload) => {
    if (!payload || payload.app !== 'UPRISE' || !payload.data) {
      throw new Error('That file is not a valid UPRISE backup.')
    }
    const d = payload.data
    if (isArr(d.tasks)) setTasks(validTasks(d.tasks) || [])
    if (isArr(d.sessions)) setSessions(d.sessions)
    if (isArr(d.focusSessions)) setFocusSessions(d.focusSessions)
    if (isArr(d.goals)) setGoals(d.goals)
    if (isArr(d.timetable)) setTimetable(d.timetable)
    if (d.settings && typeof d.settings === 'object') setSettings(validSettings(d.settings) || DEFAULT_SETTINGS)
    if (typeof d.profile === 'string') setName(d.profile)
  }, [setTasks, setSessions, setFocusSessions, setGoals, setTimetable, setSettings, setName])

  const value = useMemo(() => ({
    name, setName, tasks, addTask, updateTask, deleteTask, clearTasks, resetAll, exportData, importData,
    sessions, setSessions, focusSessions, setFocusSessions, goals, setGoals,
    timetable, setTimetable, settings, updateSettings, view, setView,
  }), [name, setName, tasks, addTask, updateTask, deleteTask, clearTasks, resetAll, exportData, importData,
    sessions, setSessions, focusSessions, setFocusSessions, goals, setGoals,
    timetable, setTimetable, settings, updateSettings, view, setView])

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  const ctx = useContext(AppStateContext)
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider')
  return ctx
}

import { useEffect, useRef, useState } from 'react'
import { Bell, Database, Download, Palette, ShieldCheck, Upload, UserRound } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { Modal } from '../components/ui'
import { notificationsSupported, notificationPermission, requestPermission, startDailyReminder, showNotification } from '../lib/reminders'

const THEMES = [
  { id: 'midnight', label: 'Midnight', swatch: ['#070a13', '#4f8cff'] },
  { id: 'ink', label: 'Deep Ink', swatch: ['#0c111c', '#22d3ee'] },
  { id: 'slate', label: 'Slate', swatch: ['#131a2b', '#8b7cf6'] },
  { id: 'forest', label: 'Forest Night', swatch: ['#0a1410', '#34d399'] },
]

function Section({ icon: Icon, title, children }) {
  return (
    <section className="panel">
      <div className="panel-head"><h2><Icon size={17} className="panel-title-icon" /> {title}</h2></div>
      {children}
    </section>
  )
}

export default function Settings() {
  const state = useAppState()
  const { name, setName, tasks, sessions, focusSessions, goals, timetable, settings, updateSettings, resetAll, clearTasks, exportData, importData } = state
  const [draftName, setDraftName] = useState(name)
  const [nameSaved, setNameSaved] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmClear, setConfirmClear] = useState(null)
  const [notice, setNotice] = useState('')
  const fileRef = useRef(null)

  const saveName = () => {
    const clean = draftName.trim().slice(0, 40)
    setName(clean)
    setDraftName(clean)
    setNameSaved(true)
    setTimeout(() => setNameSaved(false), 2000)
  }

  const applyTheme = (themeId) => {
    updateSettings({ theme: themeId })
    document.documentElement.dataset.theme = themeId
  }

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || 'midnight'
  }, [settings.theme])

  useEffect(() => {
    if (!settings.remindersEnabled) return
    const stop = startDailyReminder({
      enabled: settings.remindersEnabled,
      time: settings.dailyReminderTime || '18:00',
      onFire: () => {
        const pending = tasks.filter((t) => t.status === 'pending').length
        showNotification('UPRISE — study reminder', pending > 0 ? `${pending} task${pending > 1 ? 's' : ''} still pending. A short session keeps the streak alive.` : 'Time for today\u2019s study session.')
      },
    })
    return stop
  }, [settings.remindersEnabled, settings.dailyReminderTime, tasks])

  const enableReminders = async () => {
    const result = await requestPermission()
    if (result === 'granted') {
      updateSettings({ remindersEnabled: true })
      showNotification('Reminders are on', 'You\u2019ll get a gentle nudge at your chosen time while UPRISE is open in a tab.')
      setNotice('')
    } else if (result === 'denied') {
      setNotice('Your browser blocked notifications. Re-enable them in the browser\u2019s site settings if you change your mind.')
    } else {
      setNotice('This browser does not support notifications.')
    }
  }

  const doExport = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `uprise-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const doImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      importData(JSON.parse(text))
      setNotice('Backup imported successfully.')
    } catch (err) {
      setNotice(err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message)
    }
  }

  const categories = [
    { id: 'tasks', label: 'Tasks', count: tasks.length, clear: clearTasks },
    { id: 'sessions', label: 'Study sessions', count: sessions.length, clear: () => state.setSessions([]) },
    { id: 'focus', label: 'Focus sessions', count: focusSessions.length, clear: () => state.setFocusSessions([]) },
    { id: 'goals', label: 'Goals', count: goals.length, clear: () => state.setGoals([]) },
    { id: 'timetable', label: 'Timetable', count: timetable.length, clear: () => state.setTimetable([]) },
  ]

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Settings</p>
          <h1>Make it yours</h1>
        </div>
      </header>

      <Section icon={UserRound} title="Display name">
        <div className="settings-row">
          <input type="text" maxLength={40} value={draftName} placeholder="How should we greet you?" onChange={(e) => { setDraftName(e.target.value); setNameSaved(false) }} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
          <button type="button" className="btn btn-primary" onClick={saveName}>{nameSaved ? 'Saved' : 'Save'}</button>
        </div>
        <p className="settings-hint">Leave empty to be greeted as a guest.</p>
      </Section>

      <Section icon={Palette} title="Theme">
        <div className="theme-grid">
          {THEMES.map((t) => (
            <button key={t.id} type="button" className={`theme-card ${settings.theme === t.id ? 'is-active' : ''}`} onClick={() => applyTheme(t.id)}>
              <span className="theme-swatch" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}, ${t.swatch[1]})` }} />
              {t.label}
              {settings.theme === t.id && <span className="theme-check">Selected</span>}
            </button>
          ))}
        </div>
      </Section>

      <Section icon={Bell} title="Reminders">
        {!notificationsSupported() ? (
          <p className="settings-hint">This browser does not support notifications, so reminders are unavailable.</p>
        ) : settings.remindersEnabled && notificationPermission() === 'granted' ? (
          <>
            <div className="settings-row">
              <label className="field">
                <span className="field-label">Daily reminder time</span>
                <input type="time" value={settings.dailyReminderTime || '18:00'} onChange={(e) => updateSettings({ dailyReminderTime: e.target.value })} />
              </label>
              <button type="button" className="btn btn-ghost" onClick={() => updateSettings({ remindersEnabled: false })}>Turn off</button>
            </div>
            <p className="settings-hint">Reminders fire while UPRISE is open in a browser tab. They cannot reach you when the browser is closed — no app can promise that from a web page.</p>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={enableReminders}><Bell size={15} /> Enable study reminders</button>
            <p className="settings-hint">Your browser will ask for permission first. If you decline, reminders stay off until you allow them in the browser settings.</p>
            {notice && <p className="settings-hint" style={{ color: 'var(--warning)' }}>{notice}</p>}
          </>
        )}
      </Section>

      <Section icon={Database} title="Data management">
        <div className="data-summary">
          {categories.map((c) => <div key={c.id}><strong>{c.count}</strong><span>{c.label}</span></div>)}
        </div>
        <p className="settings-hint">Everything is stored privately in this browser. Export a JSON backup regularly if the data matters to you.</p>
        <div className="settings-actions">
          <button type="button" className="btn btn-ghost" onClick={doExport}><Download size={15} /> Export backup</button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={doImport} />
        </div>
        <div className="settings-actions">
          {categories.map((c) => (
            <button key={c.id} type="button" className="btn btn-ghost danger-text" disabled={c.count === 0} onClick={() => setConfirmClear(c)}>
              Clear {c.label.toLowerCase()}
            </button>
          ))}
        </div>
        {notice && <p className="settings-hint" style={{ color: 'var(--success)' }}>{notice}</p>}
      </Section>

      <Section icon={ShieldCheck} title="Reset & privacy">
        <div className="settings-actions">
          <button type="button" className="btn btn-danger" onClick={() => setConfirmReset(true)}>Reset everything</button>
        </div>
        <p className="settings-hint">UPRISE keeps every record in your browser's local storage. No account, no tracking, no data leaving your device.</p>
      </Section>

      {confirmClear && (
        <Modal title={`Clear ${confirmClear.label.toLowerCase()}?`} onClose={() => setConfirmClear(null)}>
          <p className="confirm-text">All {confirmClear.count} {confirmClear.label.toLowerCase()} will be permanently deleted. This cannot be undone.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { confirmClear.clear(); setConfirmClear(null) }}>Clear</button>
          </div>
        </Modal>
      )}

      {confirmReset && (
        <Modal title="Reset everything?" onClose={() => setConfirmReset(false)}>
          <p className="confirm-text">This wipes your display name and all records — tasks, sessions, focus history, goals and timetable — returning UPRISE to its first-run state. This cannot be undone.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { resetAll(); setConfirmReset(false) }}>Reset everything</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

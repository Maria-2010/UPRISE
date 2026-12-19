import { useEffect, useMemo, useRef, useState } from 'react'
import { Coffee, Pause, Play, RotateCcw, Timer, Zap } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDuration, relativeTime, todayISO } from '../lib/dates'
import { allSubjects } from '../lib/stats'
import { EmptyState, Modal } from '../components/ui'

const PRESETS = [15, 25, 30, 45, 60]
const BREAKS = { short: 5, long: 15 }

function fmt(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function FocusRunner({ minutes, label, breakKind, onClose, onComplete }) {
  // Derived from absolute end timestamp: refresh-safe, background-tab-safe.
  const endAtRef = useRef(Date.now() + minutes * 60000)
  const [remaining, setRemaining] = useState(minutes * 60)
  const [running, setRunning] = useState(true)
  const doneRef = useRef(false)

  useEffect(() => {
    if (!running) return
    endAtRef.current = Date.now() + remaining * 1000
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000))
      setRemaining(left)
      if (left === 0) clearInterval(id)
    }, 500)
    return () => clearInterval(id)
  }, [running]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (remaining === 0 && !doneRef.current) {
      doneRef.current = true
      onComplete(minutes, breakKind)
      onClose()
    }
  }, [remaining, minutes, breakKind, onComplete, onClose])

  const pct = 100 - Math.round((remaining / (minutes * 60)) * 100)

  return (
    <Modal title={breakKind ? `${breakKind === 'short' ? 'Short' : 'Long'} break` : 'Focus session'} onClose={onClose}>
      <div className="focus-runner">
        <div className="focus-ring" style={{ background: `conic-gradient(var(--accent) ${pct}%, rgba(148,163,184,0.12) ${pct}%)` }}>
          <div className="focus-inner">
            <span className="focus-count">{fmt(remaining)}</span>
            <span className="focus-label">{breakKind ? 'Recharge' : label || 'Stay on task'}</span>
          </div>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-ghost" onClick={() => setRunning((r) => !r)}>
            {running ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Resume</>}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => { endAtRef.current = Date.now() + minutes * 60000; setRemaining(minutes * 60); setRunning(true) }}><RotateCcw size={15} /> Reset</button>
          <button type="button" className="btn btn-danger" onClick={onClose}>End</button>
        </div>
        {!breakKind && <p className="settings-hint">Keep this tab open while the timer runs. Completed sessions are saved automatically.</p>}
      </div>
    </Modal>
  )
}

export default function FocusMode() {
  const { focusSessions, setFocusSessions, tasks, sessions, goals, name, setView } = useAppState()
  const [minutes, setMinutes] = useState(25)
  const [subject, setSubject] = useState('')
  const [taskId, setTaskId] = useState('')
  const [running, setRunning] = useState(null)
  const [breakKind, setBreakKind] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const [error, setError] = useState('')

  const subjects = useMemo(() => allSubjects({ sessions, tasks, goals }), [sessions, tasks, goals])
  const openTasks = useMemo(() => tasks.filter((t) => t.status !== 'completed').slice(0, 20), [tasks])

  const start = (mins, kind = null) => {
    setError('')
    if (!kind && !subject.trim()) return setError('Pick or type a subject before starting a focus session.')
    setRunning(mins); setBreakKind(kind)
  }

  const complete = (mins, kind) => {
    setFocusSessions((prev) => [{
      id: crypto.randomUUID(), kind: 'focus', duration: mins, breakKind: kind || null,
      subject: kind ? null : subject.trim().slice(0, 60),
      taskId: kind || !taskId ? null : taskId,
      date: todayISO(), createdAt: new Date().toISOString(), updatedAt: null,
    }, ...prev])
  }

  const completed = focusSessions.filter((f) => !f.breakKind)
  const today = todayISO()
  const todayFocus = completed.filter((f) => f.date === today)
  const todayMin = todayFocus.reduce((n, f) => n + f.duration, 0)

  const closeRunner = () => { setRunning(null); setBreakKind(null) }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Focus Mode</p>
          <h1>{name ? `${name}, protect your attention` : 'Protect your attention'}</h1>
        </div>
      </header>

      <section className="panel focus-panel">
        <div className="focus-presets">
          {PRESETS.map((p) => (
            <button key={p} type="button" className={`preset-chip ${minutes === p ? 'is-active' : ''}`} onClick={() => setMinutes(p)}>{p}m</button>
          ))}
          <label className="preset-custom">
            <input type="number" min="1" max="180" value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(180, Number(e.target.value) || 1)))} aria-label="Custom duration in minutes" />
            <span>min</span>
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Subject *</span>
            <input list="focus-subjects" type="text" maxLength={60} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Chemistry" />
            <datalist id="focus-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          {openTasks.length > 0 && (
            <label className="field">
              <span className="field-label">Work on task</span>
              <select value={taskId} onChange={(e) => setTaskId(e.target.value)}>
                <option value="">No specific task</option>
                {openTasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </select>
            </label>
          )}
        </div>

        {error && <p className="error-note" role="alert">{error}</p>}

        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={() => start(minutes)}><Zap size={16} /> Start focus</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(BREAKS.short, 'short')}><Coffee size={15} /> Short break</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(BREAKS.long, 'long')}><Coffee size={15} /> Long break</button>
        </div>
      </section>

      <div className="stat-grid stat-grid-2">
        <div className="stat-card">
          <div className="stat-icon"><Timer size={17} /></div>
          <div><span className="stat-value">{todayFocus.length}</span><span className="stat-label">Focus sessions today</span><span className="stat-sub">{formatDuration(todayMin)} deep work</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-icon"><Zap size={17} /></div>
          <div><span className="stat-value">{completed.length}</span><span className="stat-label">All-time sessions</span><span className="stat-sub">{formatDuration(completed.reduce((n, f) => n + f.duration, 0))} focused</span></div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Completed focus sessions</h2>
          {completed.length > 5 && <button type="button" className="link-btn" onClick={() => setShowAll((v) => !v)}>{showAll ? 'Show less' : 'Show all'}</button>}
        </div>
        {completed.length === 0 ? (
          <EmptyState icon={Zap} title="No focus sessions yet" message="Start the timer above — finished sessions are recorded here and count toward your progress." />
        ) : (
          <ul className="task-mini-list">
            {(showAll ? completed : completed.slice(0, 5)).map((f) => {
              const task = tasks.find((t) => t.id === f.taskId)
              return (
                <li key={f.id}>
                  <span className="priority-dot done" />
                  <div className="task-mini-body">
                    <strong>{f.subject || 'Focus'}{task ? ` — ${task.title}` : ''}</strong>
                    <span>{f.duration} minutes · {relativeTime(f.createdAt)}</span>
                  </div>
                  <span className="chip">{f.duration}m</span>
                </li>
              )
            })}
          </ul>
        )}
        {completed.length > 0 && (
          <button type="button" className="link-btn" onClick={() => setView('sessions')}>Open Study Sessions for full history</button>
        )}
      </section>

      {running !== null && (
        <FocusRunner
          key={`${running}-${breakKind}-${subject}-${taskId}`}
          minutes={running} label={subject} breakKind={breakKind}
          onClose={closeRunner} onComplete={complete}
        />
      )}
    </div>
  )
}

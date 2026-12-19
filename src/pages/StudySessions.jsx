import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock3, Pencil, Play, Plus, Square, Timer, Trash2 } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDate, formatDuration, relativeTime, todayISO } from '../lib/dates'
import { allSubjects } from '../lib/stats'
import { EmptyState, ErrorNote, Modal } from '../components/ui'

const emptyLog = { subject: '', topic: '', notes: '', date: todayISO(), duration: 30 }
const nowISO = () => new Date().toISOString()

function LiveTimer({ onClose, subjects, defaultSubject }) {
  const { sessions, setSessions } = useAppState()
  // Elapsed is derived from an absolute start timestamp, so a re-render
  // or background tab can never accumulate wrong time.
  const [startAt, setStartAt] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [paused, setPaused] = useState(false)
  const [pausedAt, setPausedAt] = useState(null)
  const [state, setState] = useState({ subject: defaultSubject || '', topic: '', notes: '' })
  const [error, setError] = useState('')
  const savedRef = useRef(false)

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startAt) / 1000)), 1000)
    return () => clearInterval(t)
  }, [paused, startAt])

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  const finish = () => {
    if (savedRef.current) return
    const minutes = Math.floor(elapsed / 60)
    if (minutes < 1) return setError('Study for at least a minute before finishing the session.')
    if (!state.subject.trim()) return setError('Pick or type a subject first.')
    savedRef.current = true
    setSessions((prev) => [{
      id: crypto.randomUUID(),
      subject: state.subject.trim().slice(0, 60),
      topic: state.topic.trim().slice(0, 80),
      notes: state.notes.trim().slice(0, 2000),
      duration: minutes,
      date: todayISO(),
      kind: 'live',
      createdAt: new Date().toISOString(),
      updatedAt: null,
    }, ...prev])
    onClose()
  }

  return (
    <Modal title="Live study session" onClose={onClose}>
      <div className="live-timer" role="timer">{mm}:{ss}</div>
      {paused && <p className="settings-hint" style={{ marginTop: -6 }}>Paused — the clock is not running.</p>}
      <div className="task-form" style={{ marginTop: 12 }}>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Subject</span>
            <input list="sess-subjects" type="text" maxLength={60} value={state.subject} onChange={(e) => setState({ ...state, subject: e.target.value })} placeholder="e.g. Mathematics" />
            <datalist id="sess-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <label className="field">
            <span className="field-label">Topic</span>
            <input type="text" maxLength={80} value={state.topic} onChange={(e) => setState({ ...state, topic: e.target.value })} placeholder="e.g. Integration" />
          </label>
        </div>
        <label className="field">
          <span className="field-label">Notes</span>
          <textarea rows={3} maxLength={2000} value={state.notes} onChange={(e) => setState({ ...state, notes: e.target.value })} placeholder="What did you cover?" />
        </label>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="form-actions">
          {!paused
            ? <button type="button" className="btn btn-ghost" onClick={() => { setPaused(true); setPausedAt(Date.now()) }}>Pause</button>
            : <button type="button" className="btn btn-ghost" onClick={() => { if (pausedAt !== null) setStartAt((t) => t + Date.now() - pausedAt); setPausedAt(null); setPaused(false) }}>Resume</button>}
          <button type="button" className="btn btn-ghost" onClick={onClose}>Discard</button>
          <button type="button" className="btn btn-primary" onClick={finish}><Square size={15} /> Finish</button>
        </div>
      </div>
    </Modal>
  )
}

function SessionForm({ initial, onClose, onSubmit }) {
  const { sessions, tasks, goals } = useAppState()
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const subjects = useMemo(() => allSubjects({ sessions, tasks, goals }), [sessions, tasks, goals])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const subject = form.subject.trim()
    if (!subject) return setError('Subject is required.')
    const duration = Number(form.duration)
    if (!Number.isFinite(duration) || duration <= 0 || duration > 1440) return setError('Duration must be between 1 and 1440 minutes.')
    if (!form.date) return setError('Pick the date you studied.')
    onSubmit({ ...form, subject: subject.slice(0, 60), topic: form.topic.trim().slice(0, 80), notes: form.notes.trim().slice(0, 2000), duration: Math.round(duration) })
  }

  return (
    <Modal title={initial.id ? 'Edit session' : 'Log a session'} onClose={onClose}>
      <form className="task-form" onSubmit={submit}>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Subject *</span>
            <input list="sess-subjects-2" type="text" maxLength={60} value={form.subject} onChange={set('subject')} placeholder="e.g. Physics" />
            <datalist id="sess-subjects-2">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <label className="field">
            <span className="field-label">Topic</span>
            <input type="text" maxLength={80} value={form.topic} onChange={set('topic')} placeholder="e.g. Optics" />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Actual duration (min) *</span>
            <input type="number" min="1" max="1440" value={form.duration} onChange={set('duration')} />
          </label>
          <label className="field">
            <span className="field-label">Date *</span>
            <input type="date" value={form.date} onChange={set('date')} />
          </label>
        </div>
        <label className="field">
          <span className="field-label">Notes</span>
          <textarea rows={3} maxLength={2000} value={form.notes} onChange={set('notes')} placeholder="What did you cover?" />
        </label>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{initial.id ? 'Save Changes' : 'Log Session'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function StudySessions() {
  const { sessions, setSessions, tasks, goals } = useAppState()
  const [liveOpen, setLiveOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('all')

  const subjects = useMemo(() => allSubjects({ sessions, tasks, goals }), [sessions, tasks, goals])
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sessions
      .filter((s) => (subjectFilter === 'all' || s.subject === subjectFilter) && (!q || [s.subject, s.topic, s.notes].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || ''))
  }, [sessions, search, subjectFilter])

  const totalMin = filtered.reduce((n, s) => n + (Number(s.duration) || 0), 0)
  const today = todayISO()
  const todayMin = sessions.filter((s) => s.date === today).reduce((n, s) => n + (Number(s.duration) || 0), 0)

  const save = (data) => {
    if (editing) setSessions((prev) => prev.map((s) => (s.id === editing.id ? { ...s, ...data, updatedAt: nowISO() } : s)))
    else setSessions((prev) => [{ ...data, id: crypto.randomUUID(), kind: 'manual', createdAt: nowISO(), updatedAt: null }, ...prev])
    setEditing(null); setLogOpen(false)
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Study Sessions</p>
          <h1>Time in, results out</h1>
        </div>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={() => setLiveOpen(true)}><Play size={15} /> Start timer</button>
          <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setLogOpen(true) }}><Plus size={15} /> Log manually</button>
        </div>
      </header>

      {sessions.length > 0 && (
        <div className="stat-grid stat-grid-2">
          <div className="stat-card">
            <div className="stat-icon"><Clock3 size={17} /></div>
            <div><span className="stat-value">{formatDuration(todayMin)}</span><span className="stat-label">Studied today (actual)</span></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><Timer size={17} /></div>
            <div><span className="stat-value">{formatDuration(totalMin)}</span><span className="stat-label">Total shown below</span><span className="stat-sub">{filtered.length} sessions</span></div>
          </div>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="filter-bar">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sessions…" aria-label="Search sessions" />
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Filter by subject">
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      )}

      {sessions.length === 0 ? (
        <EmptyState
          icon={Clock3}
          title="No sessions yet"
          message="Start the timer while you study, or log a session you just finished. Actual study time feeds your dashboard, goals and progress charts."
          action={<button type="button" className="btn btn-primary" onClick={() => setLiveOpen(true)}><Play size={15} /> Start your first session</button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Clock3} title="No matching sessions" message="Try a different search or subject filter." />
      ) : (
        <ul className="task-list">
          {filtered.map((s) => (
            <li key={s.id} className="task-row">
              <span className="history-dot kind-session" />
              <div className="task-body">
                <strong>{s.subject}{s.topic ? ` — ${s.topic}` : ''}</strong>
                <span className="task-meta">
                  <span className="chip">{formatDate(s.date)}</span>
                  <span>{formatDuration(s.duration)}</span>
                  {s.kind === 'live' && <span className="chip chip-success">Timed</span>}
                  <span>logged {relativeTime(s.createdAt)}</span>
                </span>
                {s.notes && <p className="task-desc">{s.notes}</p>}
              </div>
              <div className="task-side">
                <div className="task-actions">
                  <button type="button" className="icon-btn" onClick={() => setEditing(s)} aria-label="Edit session"><Pencil size={15} /></button>
                  <button type="button" className="icon-btn danger" onClick={() => setConfirmDelete(s)} aria-label="Delete session"><Trash2 size={15} /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {liveOpen && <LiveTimer onClose={() => setLiveOpen(false)} subjects={subjects} />}
      {logOpen && <SessionForm initial={{ ...emptyLog }} onClose={() => setLogOpen(false)} onSubmit={save} />}
      {editing && <SessionForm initial={{ ...emptyLog, ...editing }} onClose={() => setEditing(null)} onSubmit={save} />}

      {confirmDelete && (
        <Modal title="Delete session?" onClose={() => setConfirmDelete(null)}>
          <p className="confirm-text">The {confirmDelete.duration}-minute {confirmDelete.subject} session on {formatDate(confirmDelete.date)} will be permanently removed. Charts and goals will update.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { setSessions((prev) => prev.filter((s) => s.id !== confirmDelete.id)); setConfirmDelete(null) }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

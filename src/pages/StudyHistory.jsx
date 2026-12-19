import { useMemo, useState } from 'react'
import { History, Pencil, SearchX, Trash2 } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDate, formatDuration, rangeDays, toISODate } from '../lib/dates'
import { EmptyState, Modal, SearchInput } from '../components/ui'

const KIND_LABELS = { session: 'Study session', focus: 'Focus session', task: 'Task' }
const SOURCES = [
  { id: 'all', label: 'Everything' },
  { id: 'session', label: 'Study sessions' },
  { id: 'focus', label: 'Focus sessions' },
  { id: 'task', label: 'Completed tasks' },
]

export default function StudyHistory() {
  const { sessions, setSessions, tasks, setTasks, focusSessions, setFocusSessions } = useAppState()
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState('recent')
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const entries = useMemo(() => {
    const rows = []
    for (const s of sessions) rows.push({ key: `s-${s.id}`, id: s.id, kind: 'session', date: s.date, subject: s.subject, topic: s.topic || '', title: s.topic ? `${s.subject} — ${s.topic}` : s.subject, detail: s.notes, duration: s.duration })
    for (const f of focusSessions) if (!f.breakKind) rows.push({ key: `f-${f.id}`, id: f.id, kind: 'focus', date: f.date, subject: f.subject, title: f.subject || 'Focus session', detail: '', duration: f.duration })
    for (const t of tasks) if (t.status === 'completed') rows.push({ key: `t-${t.id}`, id: t.id, kind: 'task', date: t.date, subject: t.subject, title: t.title, detail: t.description, duration: t.duration })
    return rows
  }, [sessions, focusSessions, tasks])

  const subjects = useMemo(() => [...new Set(entries.map((e) => e.subject).filter(Boolean))].sort(), [entries])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const rows = entries.filter((e) => {
      if (source !== 'all' && e.kind !== source) return false
      if (subjectFilter !== 'all' && e.subject !== subjectFilter) return false
      if (dateFrom && (!e.date || e.date < dateFrom)) return false
      if (dateTo && (!e.date || e.date > dateTo)) return false
      if (q && ![e.title, e.subject, e.detail].join(' ').toLowerCase().includes(q)) return false
      return true
    })
    rows.sort((a, b) => {
      if (sort === 'oldest') return (a.date || '').localeCompare(b.date || '')
      if (sort === 'duration') return (b.duration || 0) - (a.duration || 0)
      return (b.date || '').localeCompare(a.date || '')
    })
    return rows
  }, [entries, search, source, subjectFilter, dateFrom, dateTo, sort])

  // Daily + weekly summaries from ALL records (not the filtered view).
  const todayISO = toISODate(new Date())
  const studyEntries = entries.filter((e) => e.kind !== 'task')
  const todayMin = studyEntries.filter((e) => e.date === todayISO).reduce((n, e) => n + (e.duration || 0), 0)
  const weekIsos = rangeDays(7)
  const weekMin = studyEntries.filter((e) => weekIsos.includes(e.date)).reduce((n, e) => n + (e.duration || 0), 0)
  const shownMin = filtered.reduce((n, e) => n + (e.duration || 0), 0)

  const saveEdit = (form) => {
    const dur = Number(form.duration)
    if (editing.kind === 'session') {
      setSessions((prev) => prev.map((s) => (s.id === editing.id ? { ...s, subject: form.subject, topic: form.topic, notes: form.notes, date: form.date, duration: dur, updatedAt: new Date().toISOString() } : s)))
    } else if (editing.kind === 'focus') {
      setFocusSessions((prev) => prev.map((f) => (f.id === editing.id ? { ...f, subject: form.subject, date: form.date, duration: dur, updatedAt: new Date().toISOString() } : f)))
    } else if (editing.kind === 'task') {
      setTasks((prev) => prev.map((t) => (t.id === editing.id ? { ...t, title: form.title, subject: form.subject, date: form.date, updatedAt: new Date().toISOString() } : t)))
    }
    setEditing(null)
  }

  const doDelete = () => {
    const e = confirmDelete
    if (e.kind === 'session') setSessions((prev) => prev.filter((s) => s.id !== e.id))
    else if (e.kind === 'focus') setFocusSessions((prev) => prev.filter((f) => f.id !== e.id))
    else if (e.kind === 'task') setTasks((prev) => prev.map((t) => (t.id === e.id ? { ...t, status: 'pending' } : t)))
    setConfirmDelete(null)
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Study History</p>
          <h1>Everything you've put in</h1>
        </div>
        {entries.length > 0 && <span className="chip">{entries.length} records</span>}
      </header>

      {entries.length > 0 && (
        <div className="stat-grid stat-grid-2">
          <div className="stat-card">
            <div className="stat-icon"><History size={17} /></div>
            <div><span className="stat-value">{formatDuration(todayMin)}</span><span className="stat-label">Studied today</span></div>
          </div>
          <div className="stat-card">
            <div className="stat-icon"><History size={17} /></div>
            <div><span className="stat-value">{formatDuration(weekMin)}</span><span className="stat-label">Studied last 7 days</span></div>
          </div>
        </div>
      )}

      <div className="filter-bar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search subjects, topics, notes…" />
        <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by record type">
          {SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Filter by subject">
          <option value="all">All subjects</option>
          {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
          <option value="recent">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="duration">Longest first</option>
        </select>
        <div className="field-row">
          <label className="field"><span className="field-label">From</span><input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></label>
          <label className="field"><span className="field-label">To</span><input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></label>
        </div>
        <span className="chip">{filtered.length} shown · {formatDuration(shownMin)}</span>
      </div>

      {entries.length === 0 ? (
        <EmptyState icon={History} title="No history yet" message="Once you log study sessions, run focus timers or complete tasks, everything lands here — grouped by date, searchable and filterable." />
      ) : filtered.length === 0 ? (
        <EmptyState icon={SearchX} title="Nothing matches" message="Try different words or widen the date range." action={<button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); setSource('all'); setSubjectFilter('all'); setDateFrom(''); setDateTo('') }}>Clear filters</button>} />
      ) : (
        <ul className="task-list">
          {filtered.map((e) => (
            <li key={e.key} className="task-row">
              <span className={`history-dot kind-${e.kind}`} />
              <div className="task-body">
                <strong>{e.title}</strong>
                <span className="task-meta">
                  <span className="chip">{KIND_LABELS[e.kind]}</span>
                  {e.subject && <span>{e.subject}</span>}
                  {e.date && <span>{formatDate(e.date)}</span>}
                  {e.duration > 0 && <span>{formatDuration(e.duration)}</span>}
                </span>
                {e.detail && <p className="task-desc">{e.detail}</p>}
              </div>
              <div className="task-side">
                <div className="task-actions">
                  <button type="button" className="icon-btn" onClick={() => setEditing(e)} aria-label="Edit record"><Pencil size={15} /></button>
                  <button type="button" className="icon-btn danger" onClick={() => setConfirmDelete(e)} aria-label="Delete record"><Trash2 size={15} /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={`Edit ${KIND_LABELS[editing.kind].toLowerCase()}`} onClose={() => setEditing(null)}>
          <HistoryEditForm entry={editing} onClose={() => setEditing(null)} onSave={saveEdit} />
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete record?" onClose={() => setConfirmDelete(null)}>
          <p className="confirm-text">
            {confirmDelete.kind === 'task'
              ? `"${confirmDelete.title}" will be moved back to pending tasks rather than deleted, so you never lose a planned task by accident.`
              : `This ${KIND_LABELS[confirmDelete.kind].toLowerCase()} will be permanently removed and progress charts will update.`}
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={doDelete}>{confirmDelete.kind === 'task' ? 'Move to pending' : 'Delete'}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function HistoryEditForm({ entry, onSave, onClose }) {
  const [form, setForm] = useState({
    title: entry.title, subject: entry.subject || '', topic: entry.kind === 'session' ? (entry.topic || '') : '',
    notes: entry.kind === 'session' ? entry.detail : '', date: entry.date || '', duration: entry.duration || 30,
  })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    if (entry.kind !== 'task' && !form.subject.trim()) return setError('Subject is required.')
    if (entry.kind === 'task' && !form.title.trim()) return setError('Title is required.')
    if (!form.date) return setError('Pick a date.')
    if (Number(form.duration) <= 0 || Number(form.duration) > 1440) return setError('Duration must be between 1 and 1440 minutes.')
    onSave(form)
  }

  return (
    <form className="task-form" onSubmit={submit}>
      {entry.kind === 'task'
        ? <label className="field"><span className="field-label">Title</span><input type="text" maxLength={120} value={form.title} onChange={set('title')} /></label>
        : <label className="field"><span className="field-label">Subject</span><input type="text" maxLength={60} value={form.subject} onChange={set('subject')} /></label>}
      {entry.kind === 'session' && <label className="field"><span className="field-label">Topic</span><input type="text" maxLength={80} value={form.topic} onChange={set('topic')} /></label>}
      <div className="field-row">
        <label className="field"><span className="field-label">Date</span><input type="date" value={form.date} onChange={set('date')} /></label>
        {entry.kind !== 'task' && <label className="field"><span className="field-label">Duration (min)</span><input type="number" min="1" max="1440" value={form.duration} onChange={set('duration')} /></label>}
      </div>
      {entry.kind === 'session' && <label className="field"><span className="field-label">Notes</span><textarea rows={3} maxLength={2000} value={form.notes} onChange={set('notes')} /></label>}
      {error && <p className="error-note" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">Save Changes</button>
      </div>
    </form>
  )
}

import { useMemo, useState } from 'react'
import { CalendarDays, ClipboardList, Pencil, Plus, Trash2 } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDate, formatDuration, formatTime, todayISO } from '../lib/dates'
import { EmptyState, ErrorNote, Modal, SearchInput } from '../components/ui'

export const PRIORITY_META = {
  high: { label: 'High' },
  medium: { label: 'Medium' },
  low: { label: 'Low' },
}
const STATUSES = ['pending', 'in-progress', 'completed']
const STATUS_LABELS = { pending: 'Pending', 'in-progress': 'In Progress', completed: 'Completed' }
const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History', 'Geography', 'Computer Science', 'Economics', 'Other']

const emptyForm = { title: '', subject: '', topic: '', description: '', date: todayISO(), time: '', duration: 60, priority: 'medium', status: 'pending' }

function TaskForm({ initial, onSubmit, onClose }) {
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const title = form.title.trim()
    if (!title) return setError('Give your task a title.')
    if (title.length > 120) return setError('Titles work best under 120 characters.')
    if (!form.date) return setError('Pick a date for this task.')
    const duration = Number(form.duration)
    if (!Number.isFinite(duration) || duration <= 0 || duration > 600) {
      return setError('Estimated duration must be between 1 and 600 minutes.')
    }
    onSubmit({ ...form, title, subject: form.subject.trim(), topic: form.topic.trim(), description: form.description.trim(), duration })
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <label className="field">
        <span className="field-label">Title *</span>
        <input type="text" maxLength={120} value={form.title} onChange={set('title')} placeholder="e.g. Finish integration problem set" />
      </label>
      <div className="field-row">
        <label className="field">
          <span className="field-label">Subject</span>
          <input list="uprise-subjects" type="text" value={form.subject} onChange={set('subject')} placeholder="e.g. Mathematics" />
          <datalist id="uprise-subjects">
            {SUBJECTS.map((s) => <option key={s} value={s} />)}
          </datalist>
        </label>
        <label className="field">
          <span className="field-label">Topic</span>
          <input type="text" value={form.topic} onChange={set('topic')} placeholder="e.g. Integration by parts" />
        </label>
      </div>
      <label className="field">
        <span className="field-label">Description</span>
        <textarea rows={2} maxLength={500} value={form.description} onChange={set('description')} placeholder="Any notes for future you…" />
      </label>
      <div className="field-row">
        <label className="field">
          <span className="field-label">Date *</span>
          <input type="date" value={form.date} onChange={set('date')} />
        </label>
        <label className="field">
          <span className="field-label">Time</span>
          <input type="time" value={form.time} onChange={set('time')} />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span className="field-label">Estimated duration (min) *</span>
          <input type="number" min="1" max="600" value={form.duration} onChange={set('duration')} />
        </label>
        <label className="field">
          <span className="field-label">Priority</span>
          <select value={form.priority} onChange={set('priority')}>
            {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span className="field-label">Status</span>
        <select value={form.status} onChange={set('status')}>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </label>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary">{initial.id ? 'Save Changes' : 'Add Task'}</button>
      </div>
    </form>
  )
}

function TaskRow({ task, onEdit, onDelete, onToggle, isOverdue }) {
  const done = task.status === 'completed'
  return (
    <li className={`task-row ${done ? 'is-done' : ''} ${isOverdue ? 'is-overdue' : ''}`}>
      <button type="button" className="check-btn" onClick={() => onToggle(task)} aria-label={done ? 'Mark as pending' : 'Mark as completed'}>
        {done && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>}
      </button>
      <div className="task-body">
        <strong>{task.title}</strong>
        <span className="task-meta">
          {task.subject && <span className="chip">{task.subject}</span>}
          {task.topic && <span className="task-topic">{task.topic}</span>}
          {task.date && <span className={`task-date${isOverdue ? ' overdue-text' : ''}`}><CalendarDays size={13} /> {formatDate(task.date)}{task.time ? ` · ${formatTime(task.time)}` : ''}{isOverdue ? ' · overdue' : ''}</span>}
          {task.duration > 0 && <span>{formatDuration(task.duration)}</span>}
        </span>
        {task.description && <p className="task-desc">{task.description}</p>}
      </div>
      <div className="task-side">
        <span className={`chip priority-${task.priority}`}>{PRIORITY_META[task.priority]?.label || 'Medium'}</span>
        <span className={`chip status-${task.status}`}>{STATUS_LABELS[task.status]}</span>
        <div className="task-actions">
          <button type="button" className="icon-btn" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}><Pencil size={15} /></button>
          <button type="button" className="icon-btn danger" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`}><Trash2 size={15} /></button>
        </div>
      </div>
    </li>
  )
}

export default function Planner() {
  const { tasks, addTask, updateTask, deleteTask } = useAppState()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortBy, setSortBy] = useState('deadline')
  const [confirmDelete, setConfirmDelete] = useState(null)
  const today = todayISO()

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const rows = tasks.filter((t) => {
      if (q && ![t.title, t.subject, t.topic, t.description].join(' ').toLowerCase().includes(q)) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (dateFilter === 'overdue' && !(t.status === 'pending' && t.date && t.date < today)) return false
      if (dateFilter === 'today' && t.date !== today) return false
      if (dateFilter === 'upcoming' && !(t.date && t.date > today)) return false
      if (dateFilter === 'none' && t.date) return false
      return true
    })
    rows.sort((a, b) => {
      if (sortBy === 'created') return (b.createdAt || '').localeCompare(a.createdAt || '')
      if (sortBy === 'priority') {
        const order = { high: 0, medium: 1, low: 2 }
        return (order[a.priority] ?? 1) - (order[b.priority] ?? 1)
      }
      return (a.date || '9999').localeCompare(b.date || '9999') || (a.time || '').localeCompare(b.time || '')
    })
    return rows
  }, [tasks, search, priorityFilter, statusFilter, dateFilter, sortBy, today])

  const openAdd = () => { setEditing(null); setModalOpen(true) }
  const openEdit = (task) => { setEditing(task); setModalOpen(true) }
  const close = () => { setModalOpen(false); setEditing(null) }

  const handleSubmit = (data) => {
    if (editing) updateTask(editing.id, data)
    else addTask(data)
    close()
  }

  const toggle = (task) => {
    updateTask(task.id, { status: task.status === 'completed' ? 'pending' : 'completed' })
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Study Planner</p>
          <h1>Plan it, then own it</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={16} /> Add Task</button>
      </header>

      <div className="filter-bar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tasks, subjects, topics…" />
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
          <option value="all">All priorities</option>
          {Object.entries(PRIORITY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} aria-label="Filter by date">
          <option value="all">Any date</option>
          <option value="overdue">Overdue</option>
          <option value="today">Today</option>
          <option value="upcoming">Upcoming</option>
          <option value="none">No date</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort tasks">
          <option value="deadline">Sort by deadline</option>
          <option value="priority">Sort by priority</option>
          <option value="created">Sort by newest</option>
        </select>
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Your planner is empty"
          message="Break your studying into clear, scheduled tasks and momentum builds itself."
          action={<button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Create your first task</button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No matching tasks" message="Try a different search term or clear the filters." action={<button type="button" className="btn btn-ghost" onClick={() => { setSearch(''); setPriorityFilter('all'); setStatusFilter('all'); setDateFilter('all') }}>Clear filters</button>} />
      ) : (
        <ul className="task-list">
          {filtered.map((t) => (
            <TaskRow key={t.id} task={t} isOverdue={t.status === 'pending' && t.date && t.date < today} onEdit={openEdit} onDelete={setConfirmDelete} onToggle={toggle} />
          ))}
        </ul>
      )}

      {modalOpen && (
        <Modal title={editing ? 'Edit Task' : 'New Task'} onClose={close}>
          <TaskForm initial={editing ? { ...editing } : emptyForm} onSubmit={handleSubmit} onClose={close} />
        </Modal>
      )}

      {confirmDelete && (
        <Modal title="Delete task?" onClose={() => setConfirmDelete(null)}>
          <p className="confirm-text">"{confirmDelete.title}" will be permanently removed.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { deleteTask(confirmDelete.id); setConfirmDelete(null) }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

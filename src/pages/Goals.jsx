import { useMemo, useState } from 'react'
import { CheckCircle2, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDate, formatDuration, toISODate, todayISO } from '../lib/dates'
import { allSubjects, minutesInRange } from '../lib/stats'
import { EmptyState, ErrorNote, Modal } from '../components/ui'

const PERIODS = ['daily', 'weekly', 'monthly', 'custom']
const METRICS = [
  { id: 'study_time', label: 'Study time (minutes)' },
  { id: 'tasks_completed', label: 'Tasks completed' },
  { id: 'focus_sessions', label: 'Focus sessions completed' },
]

const SUGGESTIONS = [
  { title: 'Study 30 minutes', metric: 'study_time', target: 30, period: 'daily' },
  { title: 'Complete 3 tasks this week', metric: 'tasks_completed', target: 3, period: 'weekly' },
  { title: '10 study hours this month', metric: 'study_time', target: 600, period: 'monthly' },
]

const empty = { title: '', metric: 'study_time', target: 60, period: 'daily', subject: '', startDate: todayISO(), deadline: '', notes: '' }
const nowISO = () => new Date().toISOString()

function goalWindow(goal, today = new Date()) {
  if (goal.period === 'daily') {
    const iso = toISODate(today)
    return { start: iso, end: iso, label: 'today' }
  }
  if (goal.period === 'weekly') {
    const start = new Date(today)
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7))
    const end = new Date(start); end.setDate(start.getDate() + 6)
    return { start: toISODate(start), end: toISODate(end), label: 'this week' }
  }
  if (goal.period === 'monthly') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1)
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    return { start: toISODate(start), end: toISODate(end), label: 'this month' }
  }
  return { start: goal.startDate || toISODate(today), end: goal.deadline || toISODate(today), label: goal.deadline ? `until ${formatDate(goal.deadline)}` : 'no deadline' }
}

export function evaluateGoal(goal, data) {
  const { sessions, tasks, focusSessions } = data
  const win = goalWindow(goal)
  const inWin = (arr) => arr.filter((x) => x.date && x.date >= win.start && x.date <= win.end)
  const subj = (goal.subject || '').trim().toLowerCase()
  const bySubj = (arr) => (subj ? arr.filter((x) => (x.subject || '').trim().toLowerCase() === subj) : arr)

  let value = 0
  let unit = ''
  if (goal.metric === 'study_time') {
    value = minutesInRange(bySubj(sessions), win.start, win.end)
    unit = 'min'
  } else if (goal.metric === 'tasks_completed') {
    value = inWin(bySubj(tasks)).filter((t) => t.status === 'completed').length
    unit = 'tasks'
  } else if (goal.metric === 'focus_sessions') {
    value = inWin(bySubj(focusSessions).filter((f) => !f.breakKind)).length
    unit = 'sessions'
  }
  const target = Math.max(1, Number(goal.target) || 1)
  const pct = Math.min(100, Math.round((value / target) * 100))
  const complete = value >= target
  const overdue = goal.period === 'custom' && Boolean(goal.deadline) && goal.deadline < toISODate(new Date()) && !complete
  return { value, unit, pct, window: win, complete, overdue }
}

function GoalForm({ initial, onClose, onSubmit }) {
  const { sessions, tasks, goals } = useAppState()
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const subjects = useMemo(() => allSubjects({ sessions, tasks, goals }), [sessions, tasks, goals])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return setError('Give the goal a clear title.')
    const target = Number(form.target)
    if (!Number.isFinite(target) || target <= 0) return setError('The target must be a positive number.')
    if (form.period === 'custom' && !form.deadline) return setError('Custom goals need a deadline.')
    if (form.period === 'custom' && form.deadline && form.startDate && form.deadline < form.startDate) return setError('The deadline cannot be before the start date.')
    onSubmit({ ...form, title: form.title.trim().slice(0, 100), subject: form.subject.trim().slice(0, 60), notes: form.notes.trim().slice(0, 500), target })
  }

  return (
    <Modal title={initial.id ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form className="task-form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Goal title *</span>
          <input type="text" maxLength={100} value={form.title} onChange={set('title')} placeholder="e.g. Revise calculus 45 minutes daily" />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Metric *</span>
            <select value={form.metric} onChange={set('metric')}>
              {METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Target *</span>
            <input type="number" min="1" value={form.target} onChange={set('target')} />
          </label>
        </div>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Period *</span>
            <select value={form.period} onChange={set('period')}>
              {PERIODS.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </label>
          {form.period === 'custom'
            ? <label className="field"><span className="field-label">Deadline *</span><input type="date" value={form.deadline} onChange={set('deadline')} /></label>
            : (
              <label className="field">
                <span className="field-label">Subject (optional)</span>
                <input list="goal-subjects" type="text" maxLength={60} value={form.subject} onChange={set('subject')} placeholder="Any subject" />
                <datalist id="goal-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
              </label>
            )}
        </div>
        {form.period === 'custom' && (
          <div className="field-row">
            <label className="field">
              <span className="field-label">Start date</span>
              <input type="date" value={form.startDate} onChange={set('startDate')} />
            </label>
            <label className="field">
              <span className="field-label">Subject (optional)</span>
              <input list="goal-subjects" type="text" maxLength={60} value={form.subject} onChange={set('subject')} placeholder="Any subject" />
            </label>
          </div>
        )}
        <label className="field">
          <span className="field-label">Notes</span>
          <textarea rows={2} maxLength={500} value={form.notes} onChange={set('notes')} placeholder="Why does this goal matter?" />
        </label>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{initial.id ? 'Save Changes' : 'Create Goal'}</button>
        </div>
      </form>
    </Modal>
  )
}

function GoalCard({ goal, data, onEdit, onDelete, onToggleComplete }) {
  const { value, unit, pct, window: win, complete, overdue } = evaluateGoal(goal, data)
  const metric = METRICS.find((m) => m.id === goal.metric)
  const fmt = (m) => (goal.metric === 'study_time' ? formatDuration(m) : `${m} ${unit}`)
  const markedComplete = goal.status === 'completed'
  return (
    <article className={`goal-card ${complete || markedComplete ? 'is-complete' : ''}`}>
      <div className="goal-head">
        <div>
          <strong>{goal.title}</strong>
          <span className="task-meta">{metric.label}{goal.subject ? ` · ${goal.subject}` : ''} · {win.label}</span>
        </div>
        <div className="task-actions">
          <button type="button" className="icon-btn" onClick={() => onEdit(goal)} aria-label={`Edit ${goal.title}`}><Pencil size={15} /></button>
          <button type="button" className="icon-btn danger" onClick={() => onDelete(goal)} aria-label={`Delete ${goal.title}`}><Trash2 size={15} /></button>
        </div>
      </div>
      <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
      <div className="goal-foot">
        <span>{fmt(value)} of {fmt(goal.target)}</span>
        <span className={`chip ${complete ? 'chip-success' : overdue ? 'chip-danger' : ''}`}>
          {complete ? 'Achieved' : markedComplete ? 'Marked complete' : overdue ? 'Overdue' : `${pct}%`}
        </span>
      </div>
      <button type="button" className="link-btn" onClick={() => onToggleComplete(goal)}>
        <CheckCircle2 size={14} /> {markedComplete ? 'Move back to active' : 'Mark completed'}
      </button>
      {goal.notes && <p className="task-desc">{goal.notes}</p>}
    </article>
  )
}

export default function Goals() {
  const state = useAppState()
  const { goals, setGoals, sessions, tasks, focusSessions } = state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [periodFilter, setPeriodFilter] = useState('all')

  const data = { sessions, tasks, focusSessions }
  const visible = goals.filter((g) => periodFilter === 'all' || g.period === periodFilter)

  const save = (form) => {
    if (editing) setGoals((prev) => prev.map((g) => (g.id === editing.id ? { ...g, ...form, updatedAt: nowISO() } : g)))
    else setGoals((prev) => [{ ...form, id: crypto.randomUUID(), createdAt: nowISO(), updatedAt: null }, ...prev])
    setEditing(null); setModalOpen(false)
  }

  const toggleComplete = (goal) => {
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? { ...g, status: g.status === 'completed' ? 'active' : 'completed' } : g)))
  }

  const addSuggested = (s) => {
    setGoals((prev) => [{ ...s, subject: '', startDate: todayISO(), deadline: '', notes: 'Suggested goal — edit to fit you.', id: crypto.randomUUID(), createdAt: nowISO(), updatedAt: null, status: 'active' }, ...prev])
  }

  const usedSuggestions = new Set(goals.map((g) => g.title))
  const achieved = goals.filter((g) => evaluateGoal(g, data).complete).length

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Goals</p>
          <h1>Aim, then measure</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true) }}><Plus size={15} /> New Goal</button>
      </header>

      {goals.length > 0 && (
        <div className="filter-bar">
          <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)} aria-label="Filter goals by period">
            <option value="all">All periods</option>
            {PERIODS.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
          <span className="chip">{achieved} of {goals.length} currently achieved</span>
        </div>
      )}

      {goals.length === 0 && (
        <>
          <EmptyState
            icon={Target}
            title="No goals set yet"
            message="Goals are measured from your real sessions, tasks and focus timers — never estimated. Start from a suggestion or build your own."
            action={<button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true) }}><Plus size={15} /> Set your first goal</button>}
          />
          <div className="goal-grid">
            {SUGGESTIONS.filter((s) => !usedSuggestions.has(s.title)).map((s) => (
              <button key={s.title} type="button" className="goal-card suggestion" onClick={() => addSuggested(s)}>
                <Plus size={15} />
                <div>
                  <strong>{s.title}</strong>
                  <span className="task-meta">{s.period} · {s.metric === 'study_time' ? formatDuration(s.target) : `${s.target} ${s.metric === 'tasks_completed' ? 'tasks' : 'sessions'}`}</span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {goals.length > 0 && visible.length === 0 && (
        <EmptyState icon={Target} title="No goals in this period" message="Try another period filter." />
      )}

      {visible.length > 0 && (
        <div className="goal-grid">
          {visible.map((g) => (
            <GoalCard key={g.id} goal={g} data={data} onEdit={(goal) => { setEditing(goal); setModalOpen(true) }} onDelete={setConfirmDelete} onToggleComplete={toggleComplete} />
          ))}
        </div>
      )}

      {modalOpen && <GoalForm initial={editing ? { ...editing } : { ...empty }} onClose={() => { setModalOpen(false); setEditing(null) }} onSubmit={save} />}

      {confirmDelete && (
        <Modal title="Delete goal?" onClose={() => setConfirmDelete(null)}>
          <p className="confirm-text">"{confirmDelete.title}" will be permanently removed. Your sessions and tasks are not affected.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { setGoals((prev) => prev.filter((g) => g.id !== confirmDelete.id)); setConfirmDelete(null) }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

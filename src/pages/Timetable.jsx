import { useMemo, useState } from 'react'
import { CalendarClock, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { EmptyState, ErrorNote, Modal } from '../components/ui'
import { allSubjects } from '../lib/stats'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const KIND_LABELS = { study: 'Study', break: 'Break' }
const empty = { day: 'Mon', start: '16:00', end: '17:00', subject: '', topic: '', activity: '', kind: 'study' }

function toMin(hhmm) {
  const [h, m] = (hhmm || '').split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h * 60 + m
}

const overlaps = (aS, aE, bS, bE) => aS < bE && bS < aE

function EntryForm({ initial, existing, onClose, onSubmit }) {
  const { sessions, tasks, goals } = useAppState()
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const subjects = useMemo(() => allSubjects({ sessions, tasks, goals }), [sessions, tasks, goals])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = (e) => {
    e.preventDefault()
    const start = toMin(form.start); const end = toMin(form.end)
    if (start === null || end === null) return setError('Set both start and end times.')
    if (end <= start) return setError('The end time must be after the start time.')
    if (end - start < 5) return setError('Blocks should be at least 5 minutes long.')
    if (form.kind === 'study' && !form.subject.trim()) return setError('Study blocks need a subject.')
    const clash = existing.find((x) => x.day === form.day && x.id !== initial.id && overlaps(start, end, toMin(x.start), toMin(x.end)))
    if (clash) return setError(`Overlaps with ${clash.kind === 'study' ? clash.subject : 'break'} on ${clash.day} ${clash.start}–${clash.end}. Adjust the times.`)
    onSubmit({ ...form, subject: form.subject.trim().slice(0, 60), topic: form.topic.trim().slice(0, 80), activity: form.activity.trim().slice(0, 120) })
  }

  return (
    <Modal title={initial.id ? 'Edit timetable block' : 'New timetable block'} onClose={onClose}>
      <form className="task-form" onSubmit={submit}>
        <div className="field-row">
          <label className="field">
            <span className="field-label">Day *</span>
            <select value={form.day} onChange={set('day')}>{DAYS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          </label>
          <label className="field">
            <span className="field-label">Type *</span>
            <select value={form.kind} onChange={set('kind')}>{Object.entries(KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
        </div>
        <div className="field-row">
          <label className="field"><span className="field-label">Start *</span><input type="time" value={form.start} onChange={set('start')} /></label>
          <label className="field"><span className="field-label">End *</span><input type="time" value={form.end} onChange={set('end')} /></label>
        </div>
        {form.kind === 'study' && (
          <div className="field-row">
            <label className="field">
              <span className="field-label">Subject *</span>
              <input list="tt-subjects" type="text" maxLength={60} value={form.subject} onChange={set('subject')} placeholder="e.g. Biology" />
              <datalist id="tt-subjects">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
            </label>
            <label className="field">
              <span className="field-label">Topic</span>
              <input type="text" maxLength={80} value={form.topic} onChange={set('topic')} placeholder="e.g. Genetics" />
            </label>
          </div>
        )}
        <label className="field">
          <span className="field-label">{form.kind === 'study' ? 'Activity / focus' : 'Break label'}</span>
          <input type="text" maxLength={120} value={form.activity} onChange={set('activity')} placeholder={form.kind === 'study' ? 'e.g. Practice problems' : 'e.g. Walk'} />
        </label>
        <p className="settings-hint">Every block repeats weekly on its day.</p>
        {error && <ErrorNote>{error}</ErrorNote>}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">{initial.id ? 'Save Changes' : 'Add Block'}</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Timetable() {
  const { timetable, setTimetable } = useAppState()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [newEntryDay, setNewEntryDay] = useState('Mon')

  const byDay = useMemo(() => {
    const map = Object.fromEntries(DAYS.map((d) => [d, []]))
    for (const e of timetable) if (map[e.day]) map[e.day].push(e)
    for (const d of DAYS) map[d].sort((a, b) => (a.start || '').localeCompare(b.start || ''))
    return map
  }, [timetable])

  const todayName = DAYS[(new Date().getDay() + 6) % 7]

  const save = (form) => {
    if (editing) setTimetable((prev) => prev.map((x) => (x.id === editing.id ? { ...x, ...form, updatedAt: new Date().toISOString() } : x)))
    else setTimetable((prev) => [...prev, { ...form, id: crypto.randomUUID(), createdAt: new Date().toISOString() }])
    setEditing(null); setModalOpen(false)
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Timetable</p>
          <h1>Your weekly rhythm</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setNewEntryDay('Mon'); setModalOpen(true) }}><Plus size={15} /> Add Block</button>
      </header>

      {timetable.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Your week is a blank canvas"
          message="Add recurring study blocks and breaks to build a weekly routine. Overlapping blocks are flagged so your schedule stays realistic."
          action={<button type="button" className="btn btn-primary" onClick={() => { setEditing(null); setModalOpen(true) }}><Plus size={15} /> Add your first block</button>}
        />
      ) : (
        <div className="tt-grid">
          {DAYS.map((day) => (
            <section key={day} className={`panel tt-col ${day === todayName ? 'is-today' : ''}`}>
              <div className="panel-head" style={{ marginBottom: 10 }}>
                <h2>{day}{day === todayName && <span className="chip chip-success">Today</span>}</h2>
                <button type="button" className="icon-btn" onClick={() => { setEditing(null); setNewEntryDay(day); setModalOpen(true) }} aria-label={`Add block on ${day}`}><Plus size={15} /></button>
              </div>
              {byDay[day].length === 0 ? (
                <p className="settings-hint">Nothing scheduled.</p>
              ) : (
                <ul className="tt-list">
                  {byDay[day].map((e, idx, arr) => {
                    const prev = arr[idx - 1]
                    const clash = prev && overlaps(toMin(prev.start), toMin(prev.end), toMin(e.start), toMin(e.end))
                    return (
                      <li key={e.id} className={`tt-entry kind-${e.kind} ${clash ? 'has-clash' : ''}`}>
                        <div className="tt-time">{e.start}–{e.end}{clash && <TriangleAlert size={12} color="var(--warning)" />}</div>
                        <div className="tt-body">
                          <strong>{e.kind === 'study' ? (e.subject || 'Study') : (e.activity || 'Break')}</strong>
                          {e.kind === 'study' && e.topic && <span>{e.topic}</span>}
                          {e.kind === 'study' && e.activity && <span>{e.activity}</span>}
                        </div>
                        <div className="task-actions">
                          <button type="button" className="icon-btn" onClick={() => { setEditing(e); setModalOpen(true) }} aria-label="Edit block"><Pencil size={13} /></button>
                          <button type="button" className="icon-btn danger" onClick={() => setConfirmDelete(e)} aria-label="Delete block"><Trash2 size={13} /></button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {modalOpen && (
        <EntryForm
          initial={editing ? { ...editing } : { ...empty, day: newEntryDay }}
          existing={timetable}
          onClose={() => { setModalOpen(false); setEditing(null) }}
          onSubmit={save}
        />
      )}

      {confirmDelete && (
        <Modal title="Delete block?" onClose={() => setConfirmDelete(null)}>
          <p className="confirm-text">The {confirmDelete.day} {confirmDelete.start}–{confirmDelete.end} block will be removed from your weekly timetable.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => { setTimetable((prev) => prev.filter((x) => x.id !== confirmDelete.id)); setConfirmDelete(null) }}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

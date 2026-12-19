import {
  BarChart3, CheckCircle2, ChevronRight, Clock3, Flame, ListTodo,
  Sparkles, Target, Zap,
} from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDate, formatDuration, greeting, relativeTime, todayISO } from '../lib/dates'
import { computeStreak, minutesOn, rangeDays } from '../lib/stats'
import { EmptyState } from '../components/ui'

const PRIORITY_META = { high: { label: 'High' }, medium: { label: 'Medium' }, low: { label: 'Low' } }

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-icon"><Icon size={17} /></div>
      <div>
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
        {sub && <span className="stat-sub">{sub}</span>}
      </div>
    </div>
  )
}

function QuickCard({ icon: Icon, label, onClick }) {
  return (
    <button type="button" className="quick-card" onClick={onClick}>
      <Icon size={18} /> {label} <ChevronRight size={15} />
    </button>
  )
}

export default function Dashboard() {
  const { name, tasks, sessions, goals, focusSessions, setView } = useAppState()
  const today = todayISO()

  const pending = tasks.filter((t) => t.status === 'pending')
  const done = tasks.filter((t) => t.status === 'completed')
  const todays = tasks.filter((t) => t.date === today)
  const todaysPending = todays.filter((t) => t.status === 'pending')
  const overdue = pending.filter((t) => t.date && t.date < today)
  const upcoming = pending
    .filter((t) => t.date && t.date >= today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '').localeCompare(b.time || '')))
    .slice(0, 5)

  const todayMin = minutesOn(sessions, today) + focusSessions.filter((f) => !f.breakKind && f.date === today).reduce((n, f) => n + f.duration, 0)
  const streak = computeStreak([...sessions, ...focusSessions.filter((f) => !f.breakKind)])

  const weekIsos = rangeDays(7)
  const weekDays = weekIsos.map((iso) => {
    const d = new Date(iso)
    return {
      label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
      minutes: minutesOn(sessions, iso) + focusSessions.filter((f) => !f.breakKind && f.date === iso).reduce((n, f) => n + (Number(f.duration) || 0), 0),
    }
  })
  const weekMax = Math.max(30, ...weekDays.map((d) => d.minutes))

  const dailyGoals = goals.filter((g) => g.period === 'daily')
  const recent = [...tasks]
    .filter((t) => t.updatedAt || t.createdAt)
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
    .slice(0, 5)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{greeting()}{name ? `, ${name}` : ''}</p>
          <h1>{formatDate(today)}</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setView('planner')}>
          <Zap size={16} /> New Task
        </button>
      </header>

      <section className="stat-grid">
        <StatCard icon={Clock3} label="Studied today" value={formatDuration(todayMin) || '0m'} sub="Actual, from sessions" />
        <StatCard icon={Flame} label="Study streak" value={`${streak.current}d`} sub={`best: ${streak.longest}d`} />
        <StatCard icon={ListTodo} label="Completed tasks" value={String(done.length)} sub={`${tasks.length} total`} />
        <StatCard icon={CheckCircle2} label="Pending tasks" value={String(pending.length)} sub={overdue.length > 0 ? `${overdue.length} overdue` : `${todaysPending.length} due today`} />
      </section>

      {overdue.length > 0 && (
        <button type="button" className="overdue-banner" onClick={() => setView('planner')}>
          <Flame size={16} /> {overdue.length} task{overdue.length > 1 ? 's' : ''} overdue — review {overdue.length > 1 ? 'them' : 'it'} in the planner <ChevronRight size={15} />
        </button>
      )}

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Weekly study overview</h2>
            <span className="panel-hint">Actual minutes, last 7 days</span>
          </div>
          {sessions.length === 0 && focusSessions.filter((f) => !f.breakKind).length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Nothing to chart yet"
              message="Your weekly study time appears here once you log sessions or run focus timers."
              action={<button type="button" className="btn btn-ghost" onClick={() => setView('sessions')}>Log a session <ChevronRight size={15} /></button>}
            />
          ) : (
            <div className="week-chart">
              {weekDays.map((d, i) => (
                <div key={i} className="week-col" title={`${d.label}: ${d.minutes} minutes`}>
                  <div className="week-bar-track">
                    <div className="week-bar" style={{ height: `${(d.minutes / weekMax) * 100}%` }} />
                  </div>
                  <span className="week-label">{d.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Today's goals</h2>
            <button type="button" className="link-btn" onClick={() => setView('goals')}>View all</button>
          </div>
          {dailyGoals.length === 0 ? (
            <EmptyState icon={Target} title="No daily goals" message="Set a daily study-time target and watch it fill up as you log sessions." action={<button type="button" className="btn btn-ghost" onClick={() => setView('goals')}>Set a goal <ChevronRight size={15} /></button>} />
          ) : (
            <ul className="task-mini-list">
              {dailyGoals.slice(0, 4).map((g) => {
                const subject = (g.subject || '').trim().toLowerCase()
                const matchesSubject = (item) => !subject || (item.subject || '').trim().toLowerCase() === subject
                const value = g.metric === 'study_time'
                  ? sessions.filter((s) => s.date === today && matchesSubject(s)).reduce((n, s) => n + (Number(s.duration) || 0), 0) + focusSessions.filter((f) => !f.breakKind && f.date === today && matchesSubject(f)).reduce((n, f) => n + (Number(f.duration) || 0), 0)
                  : g.metric === 'tasks_completed'
                    ? tasks.filter((t) => t.date === today && t.status === 'completed' && matchesSubject(t)).length
                    : focusSessions.filter((f) => !f.breakKind && f.date === today && matchesSubject(f)).length
                const pct = Math.min(100, Math.round((value / Math.max(1, g.target)) * 100))
                return (
                  <li key={g.id}>
                    <span className={`priority-dot ${pct >= 100 ? 'done' : 'medium'}`} />
                    <div className="task-mini-body">
                      <strong>{g.title}</strong>
                      <div className="progress-track slim"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                    </div>
                    <span className={`chip ${pct >= 100 ? 'chip-success' : ''}`}>{pct}%</span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Upcoming tasks</h2>
            <button type="button" className="link-btn" onClick={() => setView('planner')}>View all</button>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={pending.length === 0 ? 'All clear' : 'Nothing scheduled'}
              message={pending.length === 0 ? 'No pending tasks. Add one from the Study Planner.' : 'Pending tasks with a future date will show up here.'}
              action={<button type="button" className="btn btn-ghost" onClick={() => setView('planner')}>Plan a task <ChevronRight size={15} /></button>}
            />
          ) : (
            <ul className="task-mini-list">
              {upcoming.map((t) => (
                <li key={t.id}>
                  <span className={`priority-dot ${t.priority}`} />
                  <div className="task-mini-body">
                    <strong>{t.title}</strong>
                    <span>{formatDate(t.date)}{t.time ? ` · ${t.time}` : ''}</span>
                  </div>
                  <span className="chip">{PRIORITY_META[t.priority]?.label}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Recent activity</h2>
          </div>
          {recent.length === 0 && sessions.length === 0 ? (
            <EmptyState icon={Sparkles} title="No activity yet" message="Every task you create or complete, and every session you log, is reflected here." />
          ) : (
            <ul className="task-mini-list">
              {recent.map((t) => (
                <li key={t.id}>
                  <span className={`priority-dot ${t.status === 'completed' ? 'done' : t.priority}`} />
                  <div className="task-mini-body">
                    <strong>{t.title}</strong>
                    <span>{relativeTime(t.updatedAt || t.createdAt)}</span>
                  </div>
                  <span className={`chip ${t.status === 'completed' ? 'chip-success' : ''}`}>
                    {t.status === 'completed' ? 'Completed' : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Quick actions</h2></div>
        <div className="quick-grid">
          <QuickCard icon={Clock3} label="Log a session" onClick={() => setView('sessions')} />
          <QuickCard icon={Zap} label="Focus mode" onClick={() => setView('focus')} />
          <QuickCard icon={Target} label="Set a goal" onClick={() => setView('goals')} />
          <QuickCard icon={ListTodo} label="Open planner" onClick={() => setView('planner')} />
        </div>
      </section>
    </div>
  )
}

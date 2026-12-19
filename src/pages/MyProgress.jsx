import { useMemo } from 'react'
import { Activity, BarChart3, Flame, ListTodo, Target, Zap } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { formatDuration, toISODate } from '../lib/dates'
import { computeStreak, focusMinutes, minutesInRange, minutesOn, rangeDays, subjectTotals, totalStudyMinutes } from '../lib/stats'
import { EmptyState } from '../components/ui'

function BarGroup({ data, unit }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="week-chart">
      {data.map((d, i) => (
        <div key={i} className="week-col" title={`${d.label}: ${d.value} ${unit}`}>
          <div className="week-bar-track">
            <div className="week-bar" style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <span className="week-label">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function MyProgress() {
  const { sessions, tasks, goals, focusSessions, setView } = useAppState()

  const streak = useMemo(() => computeStreak(sessions), [sessions])
  const totalMin = totalStudyMinutes(sessions)
  const focusMin = focusMinutes(focusSessions)
  const completed = tasks.filter((t) => t.status === 'completed').length
  const pending = tasks.filter((t) => t.status !== 'completed').length

  const daily = useMemo(() => rangeDays(7).map((iso) => ({
    label: new Date(iso).toLocaleDateString(undefined, { weekday: 'narrow' }),
    value: minutesOn(sessions, iso),
  })), [sessions])

  const weekly = useMemo(() => {
    const out = []
    for (let i = 5; i >= 0; i--) {
      const start = new Date(); start.setHours(0, 0, 0, 0)
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - i * 7)
      const end = new Date(start); end.setDate(start.getDate() + 6)
      out.push({ label: i === 0 ? 'Now' : `W-${i}`, value: minutesInRange(sessions, toISODate(start), toISODate(end)) })
    }
    return out
  }, [sessions])

  const monthly = useMemo(() => {
    const out = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0)
      out.push({ label: d.toLocaleDateString(undefined, { month: 'short' }), value: minutesInRange(sessions, toISODate(d), toISODate(end)) })
    }
    return out
  }, [sessions])

  const bySubject = useMemo(() => subjectTotals(sessions), [sessions])
  const subjMax = Math.max(1, ...bySubject.map((s) => s.minutes))

  const focusList = focusSessions.filter((f) => !f.breakKind)
  const avgFocus = focusList.length ? Math.round(focusList.reduce((n, f) => n + f.duration, 0) / focusList.length) : 0

  const now = new Date()
  const monthStart = toISODate(new Date(now.getFullYear(), now.getMonth(), 1))
  const monthEnd = toISODate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const monthMin = minutesInRange(sessions, monthStart, monthEnd)

  if (sessions.length === 0 && focusSessions.length === 0 && tasks.length === 0) {
    return (
      <div className="page">
        <header className="page-head">
          <div><p className="eyebrow">My Progress</p><h1>Your honest numbers</h1></div>
        </header>
        <EmptyState
          icon={BarChart3}
          title="No data to chart yet"
          message="Progress is built from your real study sessions, focus timers and completed tasks — never estimates. Log your first study session to bring this page to life."
          action={<button type="button" className="btn btn-primary" onClick={() => setView('sessions')}>Log a study session</button>}
        />
      </div>
    )
  }

  return (
    <div className="page">
      <header className="page-head">
        <div><p className="eyebrow">My Progress</p><h1>Your honest numbers</h1></div>
      </header>

      <section className="stat-grid">
        <div className="stat-card"><div className="stat-icon"><Activity size={17} /></div><div><span className="stat-value">{formatDuration(totalMin)}</span><span className="stat-label">Total study time</span></div></div>
        <div className="stat-card"><div className="stat-icon"><Zap size={17} /></div><div><span className="stat-value">{formatDuration(focusMin)}</span><span className="stat-label">Focus time</span><span className="stat-sub">avg {avgFocus}m per session</span></div></div>
        <div className="stat-card"><div className="stat-icon"><Flame size={17} /></div><div><span className="stat-value">{streak.current}</span><span className="stat-label">Current streak (days)</span><span className="stat-sub">best: {streak.longest}</span></div></div>
        <div className="stat-card"><div className="stat-icon"><ListTodo size={17} /></div><div><span className="stat-value">{completed}</span><span className="stat-label">Tasks completed</span><span className="stat-sub">{pending} pending</span></div></div>
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head"><h2>Daily study time</h2><span className="panel-hint">Last 7 days</span></div>
          <BarGroup data={daily} unit="min" />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Weekly study time</h2><span className="panel-hint">Last 6 weeks</span></div>
          <BarGroup data={weekly} unit="min" />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Monthly study time</h2><span className="panel-hint">Last 6 months</span></div>
          <BarGroup data={monthly} unit="min" />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Subject distribution</h2></div>
          {bySubject.length === 0 ? (
            <EmptyState icon={BarChart3} title="No subjects yet" message="Log sessions with subjects to see where your time goes." />
          ) : (
            <ul className="subject-bars">
              {bySubject.map((s) => (
                <li key={s.subject}>
                  <div className="subject-row"><span>{s.subject}</span><span>{formatDuration(s.minutes)}</span></div>
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${(s.minutes / subjMax) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Tasks</h2></div>
          <div className="goal-summary">
            <div><strong>{completed}</strong><span>Completed</span></div>
            <div><strong>{pending}</strong><span>Pending</span></div>
            <div><strong>{completed + pending > 0 ? `${Math.round((completed / (completed + pending)) * 100)}%` : '—'}</strong><span>Completion rate</span></div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Goal completion</h2></div>
          {goals.length === 0 ? (
            <EmptyState icon={Target} title="No goals set" message="Set goals to track them here." action={<button type="button" className="btn btn-ghost" onClick={() => setView('goals')}>Set a goal</button>} />
          ) : (
            <div className="goal-summary">
              <div><strong>{goals.length}</strong><span>Goals defined</span></div>
              <div><strong>{formatDuration(monthMin)}</strong><span>Studied this month</span></div>
              <div><strong>{goals.filter((g) => g.status === 'completed').length}</strong><span>Marked completed</span></div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

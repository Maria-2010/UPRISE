import { LayoutDashboard, ClipboardList, Clock3, Target, CalendarClock, History,
  Zap, TrendingUp, Settings as SettingsIcon, Sparkles,
} from 'lucide-react'
import { AppStateProvider, useAppState } from './lib/AppState'
import { NAV_ITEMS } from './lib/navigation'
import Welcome from './pages/Welcome'
import Dashboard from './pages/Dashboard'
import Planner from './pages/Planner'
import StudySessions from './pages/StudySessions'
import Goals from './pages/Goals'
import Timetable from './pages/Timetable'
import StudyHistory from './pages/StudyHistory'
import FocusMode from './pages/FocusMode'
import MyProgress from './pages/MyProgress'
import SettingsPage from './pages/Settings'
import ComingSoon from './pages/ComingSoon'

const ICONS = {
  dashboard: LayoutDashboard,
  planner: ClipboardList,
  sessions: Clock3,
  goals: Target,
  timetable: CalendarClock,
  history: History,
  focus: Zap,
  progress: TrendingUp,
  settings: SettingsIcon,
}
const FULL_PAGES = [
  'dashboard',
  'planner',
  'sessions',
  'goals',
  'timetable',
  'history',
  'focus',
  'progress',
  'settings',
]
const MOBILE_NAV = ['dashboard', 'planner', 'focus', 'progress', 'settings']

function NavItems({ current, onNavigate }) {
  return NAV_ITEMS.map(({ id, label }) => {
    const Icon = ICONS[id]
    return (
      <button
        key={id}
        type="button"
        className={`nav-item ${current === id ? 'is-active' : ''}`}
        onClick={() => onNavigate(id)}
        aria-current={current === id ? 'page' : undefined}
      >
        <Icon size={18} />
        <span>{label}</span>
      </button>
    )
  })
}

function Shell() {
  const { name, view, setView } = useAppState()

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Sparkles size={18} /></div>
          <div className="brand-text">
            <span className="brand-name">UPRISE</span>
            <span className="brand-tagline">Rise beyond yesterday</span>
          </div>
        </div>
        <nav className="sidebar-nav" aria-label="Main">
          <NavItems current={view} onNavigate={setView} />
        </nav>
        <div className="sidebar-foot">
          <span className="user-dot" />
          <span>{name || 'Guest'} · saved on this device</span>
        </div>
      </aside>

      <main className="main">
        {view === 'dashboard' && <Dashboard />}
{view === 'planner' && <Planner />}
{view === 'sessions' && <StudySessions />}
{view === 'goals' && <Goals />}
{view === 'timetable' && <Timetable />}
{view === 'history' && <StudyHistory />}
{view === 'focus' && <FocusMode />}
{view === 'progress' && <MyProgress />}
{view === 'settings' && <SettingsPage />}
{!FULL_PAGES.includes(view) && <ComingSoon pageId={view} />}
      </main>
      <nav className="bottom-nav" aria-label="Main">
        {MOBILE_NAV.map((id) => {
          const Icon = ICONS[id]
          const item = NAV_ITEMS.find((n) => n.id === id)
          return (
            <button
              key={id}
              type="button"
              className={`bottom-nav-item ${view === id ? 'is-active' : ''}`}
              onClick={() => setView(id)}
              aria-current={view === id ? 'page' : undefined}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <AppStateProvider>
      <AppContent />
    </AppStateProvider>
  )
}

function AppContent() {
  const { view } = useAppState()
  if (view === null) return <Welcome />
  return <Shell />
}

import { Construction, ChevronRight } from 'lucide-react'
import { useAppState } from '../lib/AppState'
import { NAV_ITEMS } from '../lib/navigation'

export default function ComingSoon({ pageId }) {
  const { setView } = useAppState()
  const item = NAV_ITEMS.find((n) => n.id === pageId)

  return (
    <div className="page">
      <div className="coming-soon">
        <div className="coming-soon-icon"><Construction size={24} /></div>
        <p className="eyebrow">{item?.label || 'Page'}</p>
        <h1>Taking shape</h1>
        <p className="lede">This section is on the roadmap and will arrive in an upcoming update. The Dashboard, Study Planner and Settings are fully live now.</p>
        <div className="coming-soon-actions">
          <button type="button" className="btn btn-primary" onClick={() => setView('dashboard')}>Back to Dashboard</button>
          <button type="button" className="btn btn-ghost" onClick={() => setView('planner')}>Open Planner <ChevronRight size={15} /></button>
        </div>
      </div>
    </div>
  )
}

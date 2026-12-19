import { useState } from 'react'
import { ArrowRight, BarChart3, CalendarCheck, Compass, Sparkles, Timer, TrendingUp } from 'lucide-react'
import { useAppState } from '../lib/AppState'

const HIGHLIGHTS = [
  { icon: CalendarCheck, title: 'Plan with intent', text: 'Structure your study days around what actually matters.' },
  { icon: Timer, title: 'Focus deeply', text: 'Protect your attention and let the hours compound.' },
  { icon: TrendingUp, title: 'Rise daily', text: 'Small, honest progress — measured against yesterday.' },
]

export default function Welcome() {
  const { setName, setView } = useAppState()
  const [draft, setDraft] = useState('')

  const start = () => {
    const clean = draft.trim().slice(0, 40)
    if (clean) setName(clean)
    setView('dashboard')
  }

  return (
    <div className="welcome-screen">
      <div className="welcome-glow" aria-hidden="true" />
      <header className="welcome-top">
        <div className="brand">
          <div className="brand-mark"><Sparkles size={18} /></div>
          <span className="brand-name">UPRISE</span>
        </div>
        <span className="brand-tagline">Rise beyond yesterday</span>
      </header>

      <main className="welcome-main">
        <div className="welcome-copy">
          <span className="eyebrow">Your personal study command center</span>
          <h1>Ready for your new journey?</h1>
          <p className="lede">Plan your days, track your progress, and make every moment count.</p>

          <div className="welcome-form">
            <label className="field-label" htmlFor="welcome-name">Display name <span className="muted">(optional)</span></label>
            <div className="welcome-input-row">
              <input
                id="welcome-name"
                type="text"
                maxLength={40}
                placeholder="How should we greet you?"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && start()}
              />
            </div>
            <div className="welcome-actions">
              <button type="button" className="btn btn-primary" onClick={start}>
                Let's Get Started <ArrowRight size={17} />
              </button>
              <button type="button" className="btn btn-ghost" onClick={start}>
                <Compass size={16} /> Continue as Guest
              </button>
            </div>
          </div>
        </div>

        <section className="welcome-highlights">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <article key={title} className="highlight-card">
              <div className="highlight-icon"><Icon size={18} /></div>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
          <article className="highlight-card philosophy">
            <div className="highlight-icon"><BarChart3 size={18} /></div>
            <div>
              <h3>Our philosophy</h3>
              <p>Don't compete with the world. Grow beyond your yesterday.</p>
            </div>
          </article>
        </section>
      </main>

      <footer className="welcome-foot">UPRISE — Rise beyond yesterday.</footer>
    </div>
  )
}

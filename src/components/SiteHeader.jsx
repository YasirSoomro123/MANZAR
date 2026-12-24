import { openEmergency } from './Emergency.jsx'
import { navigate } from '../lib/router.js'
import { ArrowUpRight, Globe2, Sparkles } from 'lucide-react'
import Brand from './Brand.jsx'

const links = [
  { label: 'Venues', action: 'find' },
  { label: 'How it works', action: 'vision' },
  { label: 'Crowd safety', action: 'safety', soon: true },
  { label: 'For venues', action: 'builder', soon: true },
]

export default function SiteHeader({ onFind, onVision, onToast }) {
  const handleNav = (link) => {
    if (link.action === 'find') onFind()
    else if (link.action === 'vision') onVision()
    else if (link.action === 'safety')
      openEmergency()
    else navigate('/admin')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/80 backdrop-blur-xl">
      <div className="shell flex h-[66px] items-center justify-between gap-4">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {links.map((link) => (
            <button
              key={link.label}
              onClick={() => handleNav(link)}
              className="group flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-medium text-ink-soft transition-colors hover:bg-white/70 hover:text-ink"
            >
              {link.label}
              {link.soon && (
                <span className="rounded-full bg-gold-soft px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] text-[#7a5a00]">
                  soon
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              navigate('/settings')
            }
            className="hidden items-center gap-1.5 rounded-full border border-line bg-white/60 px-3 py-2 text-[11px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:text-ink sm:flex"
            aria-label="Language: English and Urdu"
          >
            <Globe2 size={13} />
            EN <span className="text-muted">/</span> <span className="font-urdu text-[12px] leading-none">اردو</span>
          </button>
          <button
            onClick={() => navigate('/auth')}
            className="hidden rounded-full px-3 py-2 text-[12px] font-semibold text-ink-soft transition-colors hover:text-ink md:block"
          >
            Sign in
          </button>
          <button onClick={onFind} className="btn btn-primary !px-4 !py-2.5 text-[12px]">
            <Sparkles size={14} className="text-gold" />
            Find seats
            <ArrowUpRight size={14} className="opacity-70" />
          </button>
        </div>
      </div>
    </header>
  )
}

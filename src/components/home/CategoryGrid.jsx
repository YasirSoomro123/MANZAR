import { motion } from 'framer-motion'
import {
  BusFront,
  Clapperboard,
  Drama,
  Lock,
  Music,
  Sparkles,
  Trophy,
  ArrowUpRight,
  Zap,
} from 'lucide-react'
import { CATEGORIES } from '../../data/venues.js'

const icons = {
  trophy: Trophy,
  clapperboard: Clapperboard,
  music: Music,
  sparkles: Sparkles,
  bus: BusFront,
  drama: Drama,
}

const copies = {
  sports: 'Stadiums & cricket',
  cinema: 'Screens & recliners',
  theatre: 'Stage & sound',
  events: 'Expos & festivals',
  travel: 'Bus, train & flight',
}

export default function CategoryGrid({ onSelect, onToast }) {
  return (
    <section className="shell pb-14 pt-4 lg:pb-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            One app, every seat
          </span>
          <h2 className="mt-3 max-w-[18ch] text-[30px] leading-[1.03] sm:text-[38px]">
            Pick your kind of night out.
          </h2>
        </div>
        <p className="max-w-[330px] text-[12.5px] leading-6 text-muted">
          Same 3D engine for a 34,000-seat cricket bowl, a recliner cinema, a theatre balcony
          or a window seat on the motorway.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {CATEGORIES.map((cat, i) => {
          const Icon = icons[cat.icon] || Sparkles
          const live = cat.live
          return (
            <motion.button
              key={cat.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => (live ? onSelect(cat.id) : onToast(`${cat.name} is being mapped next. Sports is live in 3D today.`, 'info'))}
              className={`group relative overflow-hidden rounded-[22px] border p-4 text-left transition-all duration-300 hover:-translate-y-0.5 ${
                live
                  ? 'border-navy bg-navy text-cream shadow-[0_24px_45px_-26px_rgba(0,24,72,0.7)]'
                  : 'border-line bg-white/75 text-ink hover:border-[#d6c7ab] hover:bg-white'
              }`}
            >
              {live && <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gold/15 blur-xl" />}
              <div className="relative flex items-start justify-between">
                <span
                  className={`grid h-10 w-10 place-items-center rounded-[13px] ${
                    live ? 'bg-gold text-navy' : 'bg-cream text-ink-soft'
                  }`}
                >
                  <Icon size={18} strokeWidth={1.7} />
                </span>
                {live ? (
                  <span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-gold">
                    <Zap size={9} className="fill-gold" /> Live
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[8px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                    <Lock size={9} /> soon
                  </span>
                )}
              </div>

              <div className="relative mt-5">
                <div className={`text-[9px] font-semibold uppercase tracking-[0.18em] ${live ? 'text-cream/45' : 'text-muted/70'}`}>
                  {cat.urdu}
                </div>
                <div className={`mt-1 font-display text-[18px] leading-snug ${live ? 'text-cream' : 'text-ink'}`}>
                  {cat.name}
                </div>
                <div className={`mt-1 text-[10.5px] ${live ? 'text-cream/55' : 'text-muted'}`}>
                  {copies[cat.id]}
                </div>
              </div>

              <div className={`relative mt-4 flex items-center justify-between border-t pt-3 text-[9.5px] font-semibold uppercase tracking-[0.1em] ${
                live ? 'border-white/10 text-gold' : 'border-line/80 text-muted'
              }`}>
                <span>{live ? 'Open 3D maps' : 'Coming soon'}</span>
                {live ? <ArrowUpRight size={13} /> : <Lock size={11} />}
              </div>
            </motion.button>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 px-1 text-[10px] text-muted/80">
        <span className="h-1 w-1 rounded-full bg-sage" />
        Sports is live now. Cinema, auditorium and bus templates come after checkout and crowd safety.
        <span className="hidden sm:inline">Train and flight are marked “coming soon”.</span>
      </div>
    </section>
  )
}

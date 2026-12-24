import { navigate } from '../../lib/router.js'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BusFront,
  CalendarDays,
  Check,
  Clock,
  Clapperboard,
  Drama,
  Info,
  Lock,
  MapPin,
  Sparkles,
  Timer,
  Trophy,
  Users,
} from 'lucide-react'
import { CITIES, CATEGORIES, VENUES, eventsForVenue } from '../../data/venues.js'
import { formatRs } from '../../lib/seatEngine.js'

const categoryIcons = {
  trophy: Trophy,
  clapperboard: Clapperboard,
  music: Drama,
  sparkles: Sparkles,
  bus: BusFront,
}

const cityStatus = {
  lahore: '1 live map',
  karachi: 'map next',
  rawalpindi: 'map next',
}

const extras = [
  { id: 'nueplex-dha', icon: Clapperboard, label: 'Nueplex DHA', phase: 'Cinema halls' },
  { id: 'alhamra-arts', icon: Drama, label: 'Alhamra', phase: 'Auditoriums' },
  { id: 'daewoo-lahore-islamabad', icon: BusFront, label: 'Daewoo', phase: 'Bus cabins' },
]

function StepLabel({ n, title, aside }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-[8px] bg-navy text-[9px] font-bold text-gold">
          {n}
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft">{title}</span>
      </div>
      {aside}
    </div>
  )
}

const exploreFor = (id) => (/bus|train|flight|travel|transport|coach|daewoo/.test(id) ? '/explore/travel' : /sport|cricket|stadium/.test(id) ? '/explore/sports' : '/explore/entertainment')
export default function Finder({ onOpenVenue, onToast }) {
  const [city, setCity] = useState('lahore')
  const [venueId, setVenueId] = useState('gaddafi-stadium')

  const venues = VENUES.filter((v) => v.city === city && v.category === 'sports')
  const venue = venues.find((v) => v.id === venueId) || venues[0]
  const events = venue ? eventsForVenue(venue.id) : []

  const pickCity = (nextCity) => {
    const next = VENUES.find((v) => v.city === nextCity && v.category === 'sports')
    setCity(nextCity)
    if (next) setVenueId(next.id)
  }

  return (
    <section id="find" className="shell scroll-mt-24 pb-16 lg:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
            Book in four taps
          </span>
          <h2 className="mt-3 max-w-[20ch] text-[30px] leading-[1.03] sm:text-[38px]">
            The whole venue, in your hand.
          </h2>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line bg-white/60 px-3 py-2 text-[10px] font-semibold text-muted">
          <Info size={12} className="text-gold-2" />
          Live demo
        </div>
      </div>

      <div className="card mt-6 overflow-hidden shadow-premium">
        <div className="grid lg:grid-cols-[1.04fr_0.96fr]">
          <div className="p-5 sm:p-7 lg:p-8">
            <StepLabel
              n="01"
              title="Category"
              aside={<span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Sports is live</span>}
            />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const Icon = categoryIcons[cat.icon] || Sparkles
                const active = cat.id === 'sports'
                return (
                  <button
                    key={cat.id}
                    onClick={() =>
                      !active &&
                      navigate(exploreFor(cat.id))
                    }
                    aria-pressed={active}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-2 text-[10.5px] font-semibold transition-all ${
                      active
                        ? 'border-navy bg-navy text-cream'
                        : 'border-line bg-white/60 text-ink-soft hover:border-ink/20 hover:bg-white'
                    }`}
                  >
                    <Icon size={12} className={active ? 'text-gold' : 'text-muted'} />
                    {cat.name}
                    {!active && <Lock size={9} className="text-muted/60" />}
                  </button>
                )
              })}
            </div>

            <div className="mt-6">
              <StepLabel n="02" title="City" />
              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-line bg-paper/70 p-1.5">
                {CITIES.map((c) => {
                  const active = c.id === city
                  return (
                    <button
                      key={c.id}
                      onClick={() => pickCity(c.id)}
                      aria-pressed={active}
                      className={`rounded-xl px-2 py-2.5 text-left transition-all ${
                        active
                          ? 'bg-white shadow-[0_8px_18px_-14px_rgba(8,26,51,0.5)] ring-1 ring-line'
                          : 'hover:bg-white/50'
                      }`}
                    >
                      <div className={`text-[11.5px] font-semibold ${active ? 'text-ink' : 'text-ink-soft'}`}>
                        {c.name}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="text-[8px] font-medium uppercase tracking-[0.08em] text-muted/80">
                          {cityStatus[c.id]}
                        </span>
                        <span className={`text-[9px] ${active ? 'text-sage' : 'text-muted/50'} font-urdu leading-none`}>
                          {c.urdu}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-6">
              <StepLabel
                n="03"
                title="Venue"
                aside={
                  <span className="text-[9px] font-medium text-muted">
                    {venues.length} in {CITIES.find((c) => c.id === city)?.name}
                  </span>
                }
              />

              <div className="space-y-2">
                {venues.map((v) => {
                  const selected = v.id === venue?.id
                  return (
                    <button
                      key={v.id}
                      onClick={() => setVenueId(v.id)}
                      className={`group flex w-full items-stretch gap-3 rounded-2xl border p-2 text-left transition-all ${
                        selected
                          ? 'border-gold bg-gold-soft/25 shadow-[0_12px_24px_-22px_rgba(150,110,0,0.55)]'
                          : 'border-line bg-white/60 hover:border-[#d4c5a9] hover:bg-white'
                      }`}
                    >
                      <div className="relative h-[92px] w-[118px] shrink-0 overflow-hidden rounded-xl bg-cream">
                        <img src={v.photo} alt={v.photoAlt} className="h-full w-full object-cover" loading="lazy" />
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-navy/75 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-[0.1em] text-cream backdrop-blur">
                          {v.status === 'live' ? 'Live 3D' : 'Next'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 py-1 pr-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-[16px] leading-tight text-ink">{v.name}</div>
                            <div className="mt-1 flex items-center gap-1 text-[9.5px] text-muted">
                              <MapPin size={10} />
                              {v.address}
                            </div>
                          </div>
                          <span
                            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                              selected ? 'border-gold bg-gold text-navy' : 'border-line text-transparent'
                            }`}
                          >
                            <Check size={11} strokeWidth={3} />
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[8px] font-semibold text-ink-soft ring-1 ring-line/70">
                            {v.capacityLabel} capacity
                          </span>
                          <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[8px] font-semibold text-ink-soft ring-1 ring-line/70">
                            Opened {v.opened}
                          </span>
                          <span className="hidden rounded-full bg-white/80 px-1.5 py-0.5 text-[8px] font-semibold text-ink-soft ring-1 ring-line/70 sm:inline">
                            {v.status === 'live' ? '3D seats live' : '3D map next'}
                          </span>
                        </div>
                        <div className="mt-1.5 truncate text-[8.5px] text-muted/80">{v.factLine}</div>
                      </div>
                    </button>
                  )
                })}
              </div>

              {city === 'lahore' && (
                <div className="mt-3 rounded-2xl border border-dashed border-line bg-white/35 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.13em] text-muted">
                      Also being mapped in Lahore
                    </span>
                    <span className="text-[8px] font-medium text-muted/70">Open now</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {extras.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => navigate(exploreFor(item.id))}
                        className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-1.5 text-[9px] font-semibold text-ink-soft transition-colors hover:border-gold-2 hover:text-ink"
                      >
                        <item.icon size={10} className="text-sage" />
                        {item.label}
                        <Lock size={8} className="text-muted/50" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="relative border-t border-line bg-cream/55 p-5 sm:p-7 lg:border-l lg:border-t-0 lg:p-8">
            <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-gold/10 blur-3xl" />
            <StepLabel
              n="04"
              title={venue?.status === 'live' ? 'Event' : 'Venue status'}
              aside={
                <span className="flex items-center gap-1 rounded-full bg-white/80 px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.1em] text-muted ring-1 ring-line">
                  <CalendarDays size={9} /> Demo fixtures
                </span>
              }
            />

            <AnimatePresence mode="wait">
              {venue?.status === 'live' ? (
                <motion.div
                  key={venue.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <h3 className="font-display text-[21px] leading-tight text-ink">{venue.shortName}</h3>
                      <p className="mt-0.5 text-[10px] text-muted">
                        {venue.cityName} · {venue.address.split(',').slice(-1)[0].trim()}
                      </p>
                    </div>
                    <span className="flex items-center gap-1 text-[9px] font-semibold text-sage">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage" />
                      map live
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {events.map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => onOpenVenue(venue.id, ev.id)}
                        className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white/80 p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-gold-2 hover:bg-white hover:shadow-[0_18px_30px_-26px_rgba(0,24,72,0.6)]"
                      >
                        <div className="flex w-[48px] shrink-0 flex-col items-center rounded-xl border border-line bg-cream py-1.5 transition-colors group-hover:border-gold group-hover:bg-gold-soft/40">
                          <span className="text-[7.5px] font-bold tracking-[0.16em] text-muted">{ev.weekday}</span>
                          <span className="font-display text-[19px] leading-none text-ink">{ev.day}</span>
                          <span className="text-[7.5px] font-bold tracking-[0.16em] text-muted">{ev.month}</span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[8.5px] font-bold uppercase tracking-[0.12em] text-sage">
                              {ev.series}
                            </span>
                            <span className="hidden rounded bg-cream px-1 py-0.5 text-[7px] font-semibold uppercase tracking-wide text-muted sm:inline">
                              Demo
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-display text-[14.5px] leading-tight text-ink">
                            {ev.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-muted">
                            <span className="flex items-center gap-0.5">
                              <Clock size={9} /> {ev.time}
                            </span>
                            <span className="text-line">|</span>
                            <span>{ev.gates}</span>
                          </div>
                        </div>

                        <div className="hidden shrink-0 text-right sm:block">
                          <div className="text-[8px] uppercase tracking-[0.08em] text-muted">from</div>
                          <div className="text-[12px] font-semibold text-ink">{formatRs(ev.priceFrom)}</div>
                        </div>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-ink-soft transition-all group-hover:bg-navy group-hover:text-gold">
                          <ArrowUpRight size={14} />
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-sage-soft/60 px-3 py-2.5 text-[9.5px] leading-4 text-sage">
                    <Users size={13} className="shrink-0" />
                    Tap a fixture to open the 3D bowl, pick a stand and sit in your exact seat.
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={venue?.id || 'pending'}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="mt-4"
                >
                  <div className="relative overflow-hidden rounded-2xl border border-line">
                    <img src={venue.photo} alt={venue.photoAlt} className="h-32 w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy/80 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3">
                      <div>
                        <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-gold">3D map in progress</div>
                        <div className="mt-0.5 font-display text-[17px] leading-tight text-cream">{venue.name}</div>
                      </div>
                      <Timer size={18} className="text-cream/80" />
                    </div>
                  </div>
                  <p className="mt-3 text-[11.5px] leading-5 text-muted">{venue.note}</p>
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {venue.facts.map((fact) => (
                      <div key={fact.label} className="rounded-xl border border-line bg-white/70 px-2.5 py-2">
                        <div className="text-[7.5px] font-bold uppercase tracking-[0.1em] text-muted">{fact.label}</div>
                        <div className="mt-0.5 text-[10.5px] font-semibold text-ink">{fact.value}</div>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => navigate('/explore/sports')}
                    className="mt-3 flex w-full items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-gold-2 hover:text-ink"
                  >
                    Tell me when it’s live
                    <ArrowRight size={13} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 flex items-start gap-2 border-t border-line/80 pt-3 text-[9px] leading-4 text-muted/80">
              <Info size={11} className="mt-0.5 shrink-0 text-gold-2" />
              Fixtures are demo data. Layouts are approximate. Checkout is simulated; card and wallet
              entries are never stored in full.
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

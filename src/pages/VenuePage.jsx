import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Armchair,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  DoorOpen,
  Eye,
  Info,
  Layers,
  Lock,
  MapPin,
  Move3d,
  QrCode,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import StadiumCanvas from '../components/venue/StadiumCanvas.jsx'
import Brand from '../components/Brand.jsx'
import { Toast, useToast } from '../components/Toast.jsx'
import { buildSeatMap, formatRs } from '../lib/seatEngine.js'
import { applyBowlInventory, fetchSeatAvailability, saveBowlDraft, useInventoryVersion } from '../lib/inventory.js'
import { useApp } from '../lib/store.jsx'
import { eventsForVenue, venueById } from '../data/venues.js'
import { SPORTS } from '../data/catalog.js'
import { navigate } from '../lib/router.js'

const MAX_SEATS = 6

const LEGEND = [
  { label: 'Available', color: '#3f967c' },
  { label: 'Selected', color: '#0a2a56' },
  { label: 'Pending', color: '#f29424' },
  { label: 'On hold', color: '#e7a23c' },
  { label: 'Booked', color: '#8f877b' },
]

const TIER_STYLES = {
  Gold: 'bg-gold-soft/70 text-[#7a5a00]',
  Silver: 'bg-[#eef0f2] text-[#4d5a68]',
  Terrace: 'bg-sage-soft text-sage',
}

function sightlineFor(seat) {
  if (seat.row <= 3) return 'Front row'
  if (seat.row <= 10) return 'Low & close'
  if (seat.row <= 17) return 'Clear'
  return 'High angle'
}

function pitchDistance(seat) {
  return Math.round(Math.hypot(seat.x, seat.z))
}

function StepRail({ stage }) {
  const labels = ['Bowl', 'Stand', 'Row', 'Seat']
  return (
    <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl border border-line bg-white/60 p-1.5">
      {labels.map((label, i) => {
        const active = stage === i
        const done = stage > i
        return (
          <div
            key={label}
            className={`rounded-xl px-1 py-2 text-center transition-colors ${
              active ? 'bg-navy text-cream' : done ? 'bg-sage-soft/80 text-sage' : 'text-muted'
            }`}
          >
            <div className="flex items-center justify-center gap-1 text-[8px] font-bold uppercase tracking-[0.1em]">
              {done ? <Check size={9} strokeWidth={3} /> : <span>{i + 1}</span>}
              {label}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function EventCard({ event, venue, onPick }) {
  if (!event) return null
  return (
    <div className="grain relative overflow-hidden rounded-[22px] bg-navy p-4 text-cream shadow-lift">
      <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-gold/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-sage/25 blur-2xl" />

      <div className="relative flex items-start gap-3">
        <div className="grid w-[52px] shrink-0 place-items-center rounded-xl border border-white/15 bg-white/5 py-2">
          <span className="text-[8px] font-bold tracking-[0.16em] text-cream/60">{event.weekday}</span>
          <span className="font-display text-[22px] leading-none text-gold">{event.day}</span>
          <span className="text-[8px] font-bold tracking-[0.16em] text-cream/60">{event.month}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.14em] text-gold">
            <Trophy size={9} />
            {event.series}
          </div>
          <h1 className="mt-1 font-display text-[20px] leading-[1.05] text-cream">{event.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9.5px] text-cream/60">
            <span className="flex items-center gap-1">
              <Clock size={9} /> {event.time}
            </span>
            <span className="text-cream/25">|</span>
            <span>{event.format}</span>
            <span className="text-cream/25">|</span>
            <span>{event.gates}</span>
          </div>
        </div>
      </div>

      <div className="relative mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ background: event.teamA.color }} />
          {event.teamA.short}
        </span>
        <span className="text-[8px] font-bold tracking-wide text-cream/40">VS</span>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold">
          <span className="h-2 w-2 rounded-full" style={{ background: event.teamB.color }} />
          {event.teamB.short}
        </span>
        <span className="ml-auto flex items-center gap-1 text-[8px] font-medium text-cream/50">
          <MapPin size={9} /> {venue.shortName}
        </span>
      </div>

      <div className="relative mt-3">
        <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-[0.14em] text-cream/45">
          <span>Change fixture</span>
          <span>Demo dates</span>
        </div>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {eventsForVenue(venue.id).map((ev) => {
            const active = ev.id === event.id
            return (
              <button
                key={ev.id}
                onClick={() => onPick(ev.id)}
                aria-pressed={active}
                className={`rounded-xl border px-1.5 py-1.5 text-[9px] font-semibold leading-tight transition-all ${
                  active
                    ? 'border-gold bg-gold text-navy'
                    : 'border-white/10 bg-white/5 text-cream/70 hover:border-white/25 hover:text-cream'
                }`}
              >
                <span className="block text-[8px] font-bold tracking-[0.1em] opacity-70">{ev.weekday}</span>
                {ev.day} {ev.month}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function StandCard({ sec, isActive, currentRow, onSelect, onRow, onLook }) {
  return (
    <div
      className={`section-card overflow-hidden rounded-2xl border bg-white/75 ${
        isActive ? 'border-navy/35 bg-white shadow-[0_18px_34px_-30px_rgba(8,26,51,0.7)]' : 'border-line'
      }`}
    >
      <button onClick={onSelect} className="flex w-full items-start gap-3 p-3 text-left" aria-expanded={isActive}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cream">
          <Armchair size={17} className={isActive ? 'text-navy' : 'text-ink-soft'} strokeWidth={1.7} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block truncate font-display text-[14.5px] leading-tight text-ink">{sec.name}</span>
              <span className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className={`rounded-full px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.08em] ${TIER_STYLES[sec.tier] || TIER_STYLES.Terrace}`}>
                  {sec.tier}
                </span>
                <span className="rounded-full bg-cream px-1.5 py-0.5 text-[7.5px] font-semibold text-ink-soft ring-1 ring-line/70">
                  {sec.gate}
                </span>
                {sec.accessible && (
                  <span className="flex items-center gap-0.5 rounded-full bg-sage-soft px-1.5 py-0.5 text-[7.5px] font-semibold text-sage">
                    <Accessibility size={8} /> step-free
                  </span>
                )}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block text-[12px] font-semibold text-ink">{formatRs(sec.price)}</span>
              <span className="block text-[7.5px] uppercase tracking-[0.08em] text-muted">per seat</span>
            </span>
          </span>

          <span className="mt-2 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/70">
              <span
                className="block h-full rounded-full bg-sage transition-all duration-500"
                style={{ width: `${sec.availablePct}%` }}
              />
            </span>
            <span className="shrink-0 text-[8px] font-semibold text-sage">{sec.availablePct}% free</span>
          </span>
          <span className="mt-1 block truncate text-[8.5px] text-muted">{sec.note}</span>
        </span>
        <ChevronDown
          size={15}
          className={`mt-1 shrink-0 text-muted transition-transform ${isActive ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {isActive && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-line/80"
          >
            <div className="p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[8px] font-bold uppercase tracking-[0.13em] text-muted">
                  Rows 1–{sec.rows}
                </span>
                <span className="text-[8px] text-muted/80">tap a row to fly in</span>
              </div>
              <div className="mt-1.5 grid grid-cols-8 gap-1">
                {Array.from({ length: sec.rows }, (_, i) => i + 1).map((row) => {
                  const active = currentRow === row
                  return (
                    <button
                      key={row}
                      onClick={() => onRow(row)}
                      aria-pressed={active}
                      className={`rounded-md py-1.5 text-[9.5px] font-semibold transition-colors ${
                        active
                          ? 'bg-navy text-gold'
                          : 'bg-cream text-ink-soft hover:bg-sage-soft hover:text-sage'
                      }`}
                    >
                      {row}
                    </button>
                  )
                })}
              </div>

              <div className="mt-2.5 flex gap-1.5">
                <button
                  onClick={onSelect}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2 py-2 text-[9.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:text-ink"
                >
                  <Layers size={11} /> Whole stand
                </button>
                <button
                  onClick={onLook}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2 py-2 text-[9.5px] font-semibold text-ink-soft transition-colors hover:border-gold-2 hover:text-ink"
                >
                  <Eye size={11} className="text-sage" /> Look from a seat
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SeatTicket({ seat, onEye, onRemove }) {
  return (
    <div className="group flex items-center gap-2.5 py-2">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line bg-cream leading-none">
        <span className="text-[6.5px] font-bold uppercase tracking-[0.08em] text-muted">Row</span>
        <span className="text-[10.5px] font-bold leading-tight text-ink">{seat.row}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[11px] font-semibold text-ink">
          {seat.sectionShort} · Seat {seat.number}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-[8.5px] text-muted">
          <span>{seat.tier}</span>
          <span className="h-2 w-px bg-line" />
          <span>{seat.gate}</span>
          {seat.accessible && (
            <>
              <span className="h-2 w-px bg-line" />
              <Accessibility size={9} className="text-sage" />
            </>
          )}
        </div>
      </div>
      <div className="shrink-0 text-right text-[11px] font-semibold text-ink">{formatRs(seat.price)}</div>
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          onClick={() => onEye(seat.id)}
          className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-cream hover:text-sage"
          aria-label={`See the view from row ${seat.row}, seat ${seat.number}`}
        >
          <Eye size={13} />
        </button>
        <button
          onClick={() => onRemove(seat.id)}
          className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-rose/10 hover:text-rose"
          aria-label={`Remove row ${seat.row}, seat ${seat.number}`}
        >
          <X size={13} />
        </button>
      </div>
    </div>
  )
}

function PhaseTwoModal({ open, seats, event, venue, onClose }) {
  const total = seats.reduce((sum, seat) => sum + seat.price, 0)
  const ticketItem = SPORTS.find((item) => item.eventId === event?.id)

  const goToCheckout = () => {
    if (event && venue && seats.length) {
      saveBowlDraft({
        eventId: event.id,
        venueId: venue.id,
        itemId: ticketItem?.id || '',
        seats: seats.map((s) => ({
          id: s.id,
          sectionId: s.sectionId,
          sectionName: s.sectionName,
          sectionShort: s.sectionShort,
          tier: s.tier,
          gate: s.gate,
          gateLabel: s.gateLabel,
          row: s.row,
          number: s.number,
          price: s.price,
          angle: s.angle,
          x: s.x,
          y: s.y,
          z: s.z,
        })),
      })
    }
    onClose()
    if (ticketItem) navigate(`/book/${ticketItem.id}`)
  }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[150] flex items-end justify-center bg-navy/45 p-3 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[26px] border border-white/70 bg-cream shadow-[0_40px_80px_-30px_rgba(0,24,72,0.65)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="phase-two-title"
          >
            <div className="relative overflow-hidden bg-navy px-5 pb-5 pt-4 text-cream">
              <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold/20 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.16em] text-gold">
                    <Sparkles size={9} /> 3D preview
                  </div>
                  <h2 id="phase-two-title" className="mt-1.5 font-display text-[23px] leading-tight">
                    You’ve seen the view.
                  </h2>
                  <p className="mt-1 text-[10px] text-cream/60">
                    {seats.length} {seats.length === 1 ? 'seat' : 'seats'} · {event?.title || 'Demo fixture'}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-cream/70 transition-colors hover:bg-white/10 hover:text-cream"
                  aria-label="Close"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="relative mt-4 flex flex-wrap gap-1.5">
                {seats.map((seat) => (
                  <span
                    key={seat.id}
                    className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[9px] font-semibold text-cream/85"
                  >
                    {seat.sectionShort} · R{seat.row} S{seat.number}
                  </span>
                ))}
                <span className="rounded-full bg-gold px-2.5 py-1 text-[9px] font-bold text-navy">
                  {formatRs(total)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 px-5 py-4">
              <div className="flex items-start gap-3 rounded-xl border border-line bg-white/70 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-navy">
                  <Lock size={14} />
                </span>
                <div>
                  <div className="text-[11px] font-semibold text-ink">5-minute seat hold</div>
                  <div className="mt-0.5 text-[9.5px] leading-4 text-muted">
                    Checkout starts a visible countdown and releases unpaid seats automatically.
                  </div>
                </div>
                <span className="ml-auto shrink-0 rounded-full bg-cream px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-muted">
                  Now live
                </span>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-line bg-white/70 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-navy">
                  <Wallet size={14} />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-ink">Pay in demo mode</div>
                  <div className="mt-0.5 text-[9.5px] leading-4 text-muted">
                    JazzCash, Easypaisa, Raast or card — simulated end to end. No real card or wallet
                    details are ever collected.
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {['JazzCash', 'Easypaisa', 'Raast', 'Card'].map((method) => (
                      <span key={method} className="rounded-full bg-cream px-1.5 py-0.5 text-[7.5px] font-semibold text-ink-soft ring-1 ring-line/70">
                        {method}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-line bg-white/70 p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-navy">
                  <QrCode size={14} />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-ink">E-ticket with rotating QR</div>
                  <div className="mt-0.5 text-[9.5px] leading-4 text-muted">
                    The QR refreshes every 30 seconds so screenshots go stale. Gate and arrival slot
                    are printed on every ticket.
                  </div>
                </div>
                <div className="ml-auto grid shrink-0 grid-cols-4 gap-[2px] rounded-md bg-white p-1 ring-1 ring-line">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-[3px] w-[3px] rounded-[1px] ${(i * 7) % 5 < 2 ? 'bg-navy' : 'bg-line'}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-gold-soft/40 px-3 py-2.5 text-[9px] leading-4 text-[#7a5a00]">
                <Info size={11} className="mt-0.5 shrink-0" />
                Your 3D picks are a preview. The stand map is where you choose the exact seat, hold
                it for 5 minutes and pay in demo mode.
              </div>
            </div>

            <div className="flex gap-2 border-t border-line px-5 py-3">
              <button onClick={onClose} className="btn btn-ghost flex-1 !py-2.5 text-[11.5px]">
                Back to bowl
              </button>
              <button onClick={goToCheckout} className="btn btn-primary flex-1 !py-2.5 text-[11.5px]">
                Pick seats & pay <ArrowRight size={13} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function NotMapped({ venue, onBack }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line/80 bg-paper/85">
        <div className="shell flex h-[60px] items-center gap-3">
          <button
            onClick={onBack}
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white/70 text-ink-soft hover:text-ink"
            aria-label="Back to home"
          >
            <ArrowLeft size={16} />
          </button>
          <Brand compact onClick={onBack} />
        </div>
      </header>
      <div className="shell max-w-2xl py-12">
        <div className="overflow-hidden rounded-3xl border border-line bg-cream shadow-premium">
          {venue.photo && <img src={venue.photo} alt={venue.photoAlt} className="h-52 w-full object-cover" />}
          <div className="p-6">
            <span className="chip">
              <Move3d size={11} className="text-sage" /> 3D bowl being mapped
            </span>
            <h1 className="mt-3 font-display text-[30px] leading-tight">{venue.name}</h1>
            <p className="mt-1 text-[12.5px] text-muted">
              {venue.cityName} · {venue.tagline}
            </p>
            <p className="mt-3 text-[12px] leading-6 text-muted">{venue.note}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {venue.facts.map((fact) => (
                <div key={fact.label} className="rounded-xl border border-line bg-white/70 p-2.5">
                  <div className="text-[7.5px] font-bold uppercase tracking-[0.1em] text-muted">{fact.label}</div>
                  <div className="mt-0.5 text-[11px] font-semibold text-ink">{fact.value}</div>
                </div>
              ))}
            </div>
            <button onClick={onBack} className="btn btn-primary mt-5 w-full !py-3 text-[12px]">
              Explore the live Gaddafi bowl <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function VenuePage({ venueId, eventId: initialEventId, onBack }) {
  const { bookings, dbStatus } = useApp()
  const inventoryVersion = useInventoryVersion()
  const venue = venueById(venueId)
  const baseSeatMap = useMemo(() => (venue?.bowl ? buildSeatMap(venue) : null), [venue])
  const events = useMemo(() => (venue ? eventsForVenue(venue.id) : []), [venue])
  const { toast, show } = useToast()

  const [eventId, setEventId] = useState(
    () => events.find((ev) => ev.id === initialEventId)?.id || events[0]?.id,
  )
  const [selectedIds, setSelectedIds] = useState([])
  const [activeSection, setActiveSection] = useState(null)
  const [view, setView] = useState({ mode: 'venue', key: 0 })
  const [ready, setReady] = useState(false)
  const [phaseTwo, setPhaseTwo] = useState(false)
  const [dbAvailability, setDbAvailability] = useState(null)
  const panelEndRef = useRef(null)

  const event = events.find((ev) => ev.id === eventId) || events[0]

  useEffect(() => {
    if (!event?.id) return undefined
    let active = true
    ;(async () => {
      try {
        const data = await fetchSeatAvailability({ mode: 'bowl', eventId: event.id })
        if (active) setDbAvailability(data)
      } catch (err) {
        console.error('[bowl availability fetch failed]', err)
      }
    })()
    return () => { active = false }
  }, [event?.id, inventoryVersion, bookings])

  const seatMap = useMemo(() => {
    if (!baseSeatMap) return null
    return applyBowlInventory(baseSeatMap, dbAvailability)
  }, [baseSeatMap, dbAvailability])

  // Drop selected seats if another tab books or holds them.
  useEffect(() => {
    if (!seatMap || !selectedIds.length) return
    const taken = selectedIds.filter((id) => {
      const seat = seatMap.byId.get(id)
      return seat && seat.status !== 'available'
    })
    if (taken.length) {
      setSelectedIds((prev) => prev.filter((id) => !taken.includes(id)))
      show('A selected seat was just booked or placed on hold in another tab.', 'info')
    }
  }, [seatMap, selectedIds, show])

  const seats = useMemo(
    () => (seatMap ? selectedIds.map((id) => seatMap.byId.get(id)).filter(Boolean) : []),
    [seatMap, selectedIds],
  )
  const total = useMemo(() => seats.reduce((sum, seat) => sum + seat.price, 0), [seats])
  const gates = useMemo(() => [...new Set(seats.map((seat) => seat.gate))], [seats])
  const activeMeta = seatMap?.sections.find((sec) => sec.id === activeSection) || null
  const activeSeat = view.seatId && seatMap ? seatMap.byId.get(view.seatId) : null
  const eyeOpen = view.mode === 'eye' && Boolean(activeSeat)
  const stage = seats.length ? 3 : view.mode === 'row' ? 2 : activeSection ? 1 : 0

  const fly = useCallback((patch) => {
    setView((prev) => ({ ...prev, ...patch, key: prev.key + 1 }))
  }, [])

  const handleReady = useCallback(() => setReady(true), [])

  useEffect(() => {
    if (!eyeOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [eyeOpen])

  useEffect(() => {
    if (!eyeOpen && view.mode === 'eye') fly({ mode: 'seat' })
  }, [eyeOpen, view.mode, fly])

  useEffect(() => {
    const id = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')))
    return () => cancelAnimationFrame(id)
  }, [eyeOpen])

  const closeEye = useCallback(() => {
    fly({ mode: 'seat' })
    window.setTimeout(() => {
      if (window.matchMedia('(max-width: 1023px)').matches) {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
    }, 120)
  }, [fly])

  const resetView = useCallback(() => {
    setActiveSection(null)
    fly({ mode: 'venue', sectionId: undefined, seatId: undefined, row: undefined })
  }, [fly])

  const addSeat = useCallback(
    (seat) => {
      if (!seat) return
      if (seat.status !== 'available') {
        show(
          seat.status === 'pending'
            ? 'That seat has a payment awaiting admin approval.'
            : seat.status === 'held'
              ? 'That seat is on hold for another booking.'
              : 'That seat is already booked.',
          'info',
        )
        return
      }
      if (selectedIds.includes(seat.id)) return
      if (selectedIds.length >= MAX_SEATS) {
        show(`Up to ${MAX_SEATS} seats per booking in this demo.`, 'info')
        return
      }
      setSelectedIds((prev) => (prev.includes(seat.id) ? prev : [...prev, seat.id]))
    },
    [selectedIds, show],
  )

  const chooseSeat = useCallback(
    (seat) => {
      if (!seat) return
      if (seat.status !== 'available' && !selectedIds.includes(seat.id)) {
        show(
          seat.status === 'pending'
            ? 'That seat has a payment awaiting admin approval.'
            : seat.status === 'held'
              ? 'That seat is on hold for another booking.'
              : 'That seat is already booked.',
          'info',
        )
        return
      }
      const alreadySelected = selectedIds.includes(seat.id)
      if (!alreadySelected) {
        if (selectedIds.length >= MAX_SEATS) {
          show(`Up to ${MAX_SEATS} seats per booking in this demo.`, 'info')
          return
        }
        setSelectedIds((prev) => (prev.includes(seat.id) ? prev : [...prev, seat.id]))
      }
      setActiveSection(seat.sectionId)
      fly({ mode: 'seat', sectionId: seat.sectionId, seatId: seat.id, row: undefined })
    },
    [selectedIds, fly, show],
  )

  const removeSeat = useCallback(
    (id) => {
      setSelectedIds((prev) => prev.filter((seatId) => seatId !== id))
      if (view.seatId === id) {
        if (activeSection) fly({ mode: 'section', seatId: undefined, row: undefined })
        else fly({ mode: 'venue', seatId: undefined, row: undefined })
      }
    },
    [view.seatId, activeSection, fly],
  )

  const chooseSection = useCallback(
    (section) => {
      setActiveSection(section.id)
      fly({ mode: 'section', sectionId: section.id, seatId: undefined, row: undefined })
    },
    [fly],
  )

  const chooseRow = useCallback(
    (section, row) => {
      setActiveSection(section.id)
      fly({ mode: 'row', sectionId: section.id, row, seatId: undefined })
    },
    [fly],
  )

  const openRouteView = useCallback(
    (seat) => {
      if (!seat) return
      setActiveSection(seat.sectionId)
      fly({ mode: 'route', sectionId: seat.sectionId, seatId: seat.id, row: undefined })
    },
    [fly],
  )

  const openEye = useCallback(
    (seatId) => {
      const seat = seatMap?.byId.get(seatId)
      if (!seat) return
      setActiveSection(seat.sectionId)
      fly({ mode: 'eye', sectionId: seat.sectionId, seatId, row: undefined })
    },
    [seatMap, fly],
  )

  const lookFromSection = useCallback(
    (section) => {
      if (!seatMap) return
      const candidate =
        seatMap.seats.find(
          (seat) =>
            seat.sectionId === section.id &&
            seat.status === 'available' &&
            seat.row >= 3 &&
            seat.row <= 6,
        ) || seatMap.seats.find((seat) => seat.sectionId === section.id && seat.status === 'available')
      if (!candidate) {
        show('No free seats left in this stand for the demo fixture.', 'info')
        return
      }
      openEye(candidate.id)
    },
    [seatMap, openEye, show],
  )

  const pickEvent = useCallback(
    (id) => {
      if (id === eventId) return
      setEventId(id)
      setSelectedIds([])
      setActiveSection(null)
      fly({ mode: 'venue', sectionId: undefined, seatId: undefined, row: undefined })
      show('Fixture switched. Seats reset for this demo match.', 'info')
    },
    [eventId, fly, show],
  )

  const scrollToPanel = useCallback(() => {
    panelEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  if (!venue || !seatMap) {
    return venue ? <NotMapped venue={venue} onBack={onBack} /> : null
  }

  const eyeSeat = eyeOpen ? activeSeat : null
  const eyeSelected = eyeSeat ? selectedIds.includes(eyeSeat.id) : false

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex min-h-screen flex-col bg-paper"
    >
      <header className="sticky top-0 z-[70] border-b border-line/80 bg-paper/85 backdrop-blur-xl">
        <div className="flex h-[60px] items-center gap-2 px-2.5 sm:gap-3 sm:px-4">
          <button
            onClick={onBack}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white/70 text-ink-soft transition-colors hover:border-ink/25 hover:text-ink"
            aria-label="Back to home"
          >
            <ArrowLeft size={16} />
          </button>
          <Brand compact onClick={onBack} />
          <div className="hidden h-7 w-px bg-line md:block" />
          <div className="hidden min-w-0 md:block">
            <div className="truncate font-display text-[15px] leading-none text-ink">{venue.name}</div>
            <div className="mt-1 flex items-center gap-1 text-[9px] font-medium text-muted">
              <MapPin size={9} /> {venue.cityName} · Cricket bowl · demo layout
            </div>
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white/60 px-2.5 py-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-ink-soft sm:flex">
              <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${dbStatus === 'live' ? 'bg-sage' : 'bg-gold-2'}`} />
              Live 3D
            </span>
            {seats.length > 0 && (
              <span className="flex items-center gap-1.5 rounded-full border border-navy/15 bg-white/70 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink">
                <Ticket size={11} className="text-gold-2" /> {seats.length}
                <span className="hidden sm:inline">selected</span>
              </span>
            )}
            <button
              onClick={resetView}
              className="flex items-center gap-1.5 rounded-full border border-line bg-white/70 px-3 py-2 text-[10.5px] font-semibold text-ink-soft transition-colors hover:border-ink/25 hover:text-ink"
            >
              <Layers size={13} /> <span className="hidden sm:inline">Bowl view</span>
              <span className="sm:hidden">Bowl</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_404px] lg:items-stretch">
        <div
          className={
            eyeOpen
              ? 'fixed inset-0 z-[85] bg-paper'
              : 'relative h-[52vh] min-h-[340px] border-b border-line/70 lg:h-[calc(100vh-60px)] lg:min-h-0 lg:border-b-0'
          }
        >
          <div className="canvas-wrap absolute inset-0">
            <StadiumCanvas
              venue={venue}
              seatMap={seatMap}
              selectedIds={selectedIds}
              view={view}
              onSeatClick={chooseSeat}
              onReady={handleReady}
              event={event}
              routeSeat={activeSeat || seats[seats.length - 1] || null}
              onShowRouteView={openRouteView}
            />
          </div>

          <AnimatePresence>
            {!ready && !eyeOpen && (
              <motion.div
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 z-20 grid place-items-center bg-paper"
              >
                <div className="text-center">
                  <div className="relative mx-auto grid h-16 w-16 place-items-center">
                    <span className="absolute inset-0 rounded-full border border-line" />
                    <span
                      className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-gold-2"
                      style={{ animationDuration: '1.5s' }}
                    />
                    <Armchair size={22} className="text-navy" strokeWidth={1.6} />
                  </div>
                  <div className="mt-3 font-display text-[15px] text-ink">Building the bowl</div>
                  <div className="mt-1 text-[9.5px] font-medium text-muted">
                    {seatMap.stats.total.toLocaleString('en-PK')} demo seats · instanced 3D
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!eyeOpen && (
            <>
              <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-2">
                <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-white/60 bg-cream/85 px-2 py-1.5 shadow-lift backdrop-blur-xl">
                  <button
                    onClick={resetView}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                      !activeSection ? 'bg-navy text-cream' : 'text-ink-soft hover:bg-white'
                    }`}
                  >
                    Bowl
                  </button>
                  {activeMeta && (
                    <>
                      <ChevronRight size={11} className="text-muted/60" />
                      <button
                        onClick={() => chooseSection(activeMeta)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                          view.mode === 'section' ? 'bg-navy text-cream' : 'text-ink-soft hover:bg-white'
                        }`}
                      >
                        {activeMeta.short}
                      </button>
                    </>
                  )}
                  {(view.mode === 'row' || activeSeat) && activeMeta && (
                    <>
                      <ChevronRight size={11} className="text-muted/60" />
                      <button
                        onClick={() => chooseRow(activeMeta, view.mode === 'row' ? view.row : activeSeat.row)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                          view.mode === 'row' ? 'bg-navy text-cream' : 'text-ink-soft hover:bg-white'
                        }`}
                      >
                        Row {view.mode === 'row' ? view.row : activeSeat?.row}
                      </button>
                    </>
                  )}
                  {activeSeat && (
                    <>
                      <ChevronRight size={11} className="text-muted/60" />
                      <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold text-navy">
                        Seat {activeSeat.number}
                      </span>
                    </>
                  )}
                </div>

                <span className="pointer-events-none hidden items-center gap-1.5 rounded-full border border-white/60 bg-cream/75 px-2.5 py-1.5 text-[8px] font-semibold uppercase tracking-[0.1em] text-muted backdrop-blur md:flex">
                  <ScanEye size={10} className="text-sage" /> Approximate demo layout
                </span>
              </div>

              <div className="pointer-events-auto absolute right-3 top-3 z-10 flex flex-col items-end gap-2">
                {!activeSeat && (
                  <button
                    onClick={() => {
                      const target = selectedIds[selectedIds.length - 1]
                      if (target) openEye(target)
                      else show('Pick a seat first, then look through it.', 'info')
                    }}
                    className="flex items-center gap-1.5 rounded-full border border-white/60 bg-navy/95 px-3 py-2 text-[10px] font-semibold text-cream shadow-lift backdrop-blur transition-transform hover:-translate-y-0.5"
                  >
                    <Eye size={13} className="text-gold" /> Eye-level view
                  </button>
                )}
                {seats.length > 0 && (
                  <button
                    onClick={() => setPhaseTwo(true)}
                    className="flex items-center gap-1.5 rounded-full border border-white/60 bg-cream/85 px-3 py-2 text-[10px] font-semibold text-ink-soft shadow-lift backdrop-blur transition-colors hover:text-ink"
                  >
                    <Ticket size={12} className="text-gold-2" />
                    {seats.length} · {formatRs(total)}
                  </button>
                )}
              </div>

              <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden items-center gap-2 rounded-xl border border-white/60 bg-cream/85 px-3 py-2 shadow-lift backdrop-blur sm:flex">
                <div className="flex items-center gap-2.5">
                  {LEGEND.map((item) => (
                    <span key={item.label} className="flex items-center gap-1 text-[8.5px] font-medium text-ink-soft">
                      <span
                        className="h-2.5 w-2.5 rounded-[3px] shadow-[inset_0_-1px_0_rgba(0,0,0,0.14)]"
                        style={{ background: item.color }}
                      />
                      {item.label}
                    </span>
                  ))}
                  <span className="flex items-center gap-1 border-l border-line pl-2.5 text-[8.5px] font-medium text-muted">
                    <Accessibility size={9} className="text-sage" /> step-free
                  </span>
                </div>
              </div>

              <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-white/60 bg-cream/80 px-3.5 py-1.5 text-[9px] font-medium text-muted backdrop-blur lg:flex">
                <Move3d size={11} className="text-ink-soft" /> Drag to orbit
                <span className="h-2 w-px bg-line" /> Scroll to zoom
                <span className="h-2 w-px bg-line" /> Tap a seat
              </div>

              <button
                onClick={scrollToPanel}
                className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-2.5 text-[10px] font-semibold text-cream shadow-lift lg:hidden"
              >
                <Ticket size={12} className="text-gold" />
                {seats.length > 0 ? `${seats.length} seat${seats.length > 1 ? 's' : ''} · ${formatRs(total)}` : 'Choose a stand'}
                <ChevronRight size={11} className="opacity-70" />
              </button>
            </>
          )}

          {eyeOpen && eyeSeat && (
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-3 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <button
                  onClick={closeEye}
                  className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/60 bg-cream/90 px-3.5 py-2.5 text-[11px] font-semibold text-ink shadow-lift backdrop-blur transition-colors hover:bg-white"
                >
                  <ArrowLeft size={14} /> Back to bowl
                </button>
                <span className="pointer-events-none hidden items-center gap-1.5 rounded-full border border-white/60 bg-navy/90 px-3 py-2 text-[8.5px] font-bold uppercase tracking-[0.12em] text-gold backdrop-blur sm:flex">
                  <Eye size={11} /> Eye-level · demo
                </span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="pointer-events-auto mx-auto w-full max-w-[560px]"
              >
                <div className="overflow-hidden rounded-[24px] border border-white/70 bg-cream/95 shadow-[0_30px_70px_-30px_rgba(8,26,51,0.65)] backdrop-blur-xl">
                  <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[7.5px] font-bold uppercase tracking-[0.16em] text-muted">
                        <Compass size={9} className="text-sage" /> Your view from
                      </div>
                      <div className="mt-1 truncate font-display text-[17px] leading-tight text-ink">
                        {eyeSeat.sectionName}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9.5px] text-muted">
                        <span>Row {eyeSeat.row}</span>
                        <span className="h-2 w-px bg-line" />
                        <span>Seat {eyeSeat.number}</span>
                        <span className="h-2 w-px bg-line" />
                        <span>{eyeSeat.tier}</span>
                        {eyeSeat.accessible && (
                          <>
                            <span className="h-2 w-px bg-line" />
                            <span className="flex items-center gap-0.5 text-sage">
                              <Accessibility size={9} /> step-free
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-display text-[19px] leading-none text-ink">{formatRs(eyeSeat.price)}</div>
                      <div className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.1em] text-muted">per seat</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 divide-x divide-line/70 border-y border-line/70">
                    <div className="px-2 py-2.5 text-center">
                      <DoorOpen size={13} className="mx-auto text-sage" />
                      <div className="mt-1 text-[8px] uppercase tracking-[0.08em] text-muted">Nearest gate</div>
                      <div className="mt-0.5 text-[10px] font-semibold text-ink">{eyeSeat.gate}</div>
                    </div>
                    <div className="px-2 py-2.5 text-center">
                      <Compass size={13} className="mx-auto text-sage" />
                      <div className="mt-1 text-[8px] uppercase tracking-[0.08em] text-muted">Pitch centre</div>
                      <div className="mt-0.5 text-[10px] font-semibold text-ink">≈ {pitchDistance(eyeSeat)} m</div>
                    </div>
                    <div className="px-2 py-2.5 text-center">
                      <Eye size={13} className="mx-auto text-sage" />
                      <div className="mt-1 text-[8px] uppercase tracking-[0.08em] text-muted">Sightline</div>
                      <div className="mt-0.5 text-[10px] font-semibold text-ink">{sightlineFor(eyeSeat)}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-3">
                    <button
                      onClick={() => (eyeSelected ? removeSeat(eyeSeat.id) : addSeat(eyeSeat))}
                      className={`btn flex-1 !py-2.5 text-[11.5px] ${
                        eyeSelected ? 'btn-ghost' : 'btn-primary'
                      }`}
                    >
                      {eyeSelected ? (
                        <>
                          <X size={13} /> Remove seat
                        </>
                      ) : (
                        <>
                          <Check size={13} /> Select this seat
                        </>
                      )}
                    </button>
                    <button
                      onClick={closeEye}
                      className="btn btn-gold !py-2.5 text-[11.5px]"
                    >
                      Done <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
                <div className="mt-2 text-center text-[8.5px] font-medium text-muted/90">
                  Camera height ≈ 1.2 m. Demo sightline — actual view varies with the real bowl.
                </div>
              </motion.div>
            </div>
          )}
        </div>

        <aside className="flex flex-col border-line bg-cream/55 lg:h-[calc(100vh-60px)] lg:border-l">
          <div className="panel-scroll flex-1 p-4 pb-2 sm:p-5 lg:overflow-y-auto">
            <EventCard event={event} venue={venue} onPick={pickEvent} />

            <StepRail stage={stage} />

            <div className="mt-5 flex items-end justify-between gap-2">
              <div>
                <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-ink-soft">Pick your stand</div>
                <div className="mt-1 text-[9px] text-muted">
                  {seatMap.stats.available.toLocaleString('en-PK')} of {seatMap.stats.total.toLocaleString('en-PK')} demo seats free
                  {' · '}
                  {formatRs(seatMap.stats.minPrice)}–{formatRs(seatMap.stats.maxPrice)}
                </div>
              </div>
              <span className="chip !px-2 !py-1 shrink-0 text-[8px]">
                <Users size={10} /> max {MAX_SEATS}
              </span>
            </div>

            <div className="mt-2.5 space-y-2">
              {seatMap.sections.map((sec) => (
                <StandCard
                  key={sec.id}
                  sec={sec}
                  isActive={activeSection === sec.id}
                  currentRow={view.mode === 'row' && view.sectionId === sec.id ? view.row : null}
                  onSelect={() => chooseSection(sec)}
                  onRow={(row) => chooseRow(sec, row)}
                  onLook={() => lookFromSection(sec)}
                />
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-white/55 p-3">
              <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink-soft">
                <Info size={11} className="text-gold-2" /> About this bowl
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {venue.facts.map((fact) => (
                  <div key={fact.label} className="rounded-xl border border-line/80 bg-cream/70 px-2 py-1.5">
                    <div className="text-[7px] font-bold uppercase tracking-[0.1em] text-muted">{fact.label}</div>
                    <div className="mt-0.5 truncate text-[9.5px] font-semibold text-ink">{fact.value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-start gap-1.5 text-[8.5px] leading-4 text-muted/85">
                <ShieldCheck size={10} className="mt-0.5 shrink-0 text-sage" />
                Seats, availability and prices are approximate demo data. No real payment is taken.
              </div>
            </div>
          </div>

          <div ref={panelEndRef} className="border-t border-line bg-cream/90 p-3 sm:p-4">
            {seats.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-white/60 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-ink-soft">
                  <Armchair size={12} className="text-sage" /> No seats picked yet
                </div>
                <p className="mt-1 text-[8.5px] leading-4 text-muted">
                  Tap a green seat in the bowl, or open a stand and use “Look from a seat”.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-line bg-white/85 shadow-lift">
                <div className="flex items-center justify-between gap-2 border-b border-line/80 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                    <Ticket size={12} className="text-gold-2" /> Your seats
                    <span className="rounded-full bg-navy px-1.5 py-0.5 text-[8px] font-bold text-cream">
                      {seats.length}/{MAX_SEATS}
                    </span>
                  </div>
                  <button
                    onClick={() => setSelectedIds([])}
                    className="text-[8.5px] font-semibold text-muted transition-colors hover:text-rose"
                  >
                    Clear
                  </button>
                </div>

                <div className="panel-scroll max-h-[148px] divide-y divide-line/60 overflow-y-auto px-3">
                  {seats.map((seat) => (
                    <SeatTicket key={seat.id} seat={seat} onEye={openEye} onRemove={removeSeat} />
                  ))}
                </div>

                <div className="border-t border-line/80 px-3 py-2">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[8px] uppercase tracking-[0.1em] text-muted">
                        {seats.length} {seats.length === 1 ? 'seat' : 'seats'} · {gates.join(' / ')}
                      </div>
                      <div className="mt-0.5 text-[8px] text-muted/80">
                        {event ? `${event.weekday} ${event.day} ${event.month} · ${event.time}` : 'Demo fixture'}
                      </div>
                    </div>
                    <div className="font-display text-[20px] leading-none text-ink">{formatRs(total)}</div>
                  </div>

                  <button
                    onClick={() => setPhaseTwo(true)}
                    className="btn btn-primary mt-2 w-full !py-2.5 text-[11.5px]"
                  >
                    Continue to checkout <ArrowRight size={13} />
                  </button>
                  <div className="mt-1.5 flex items-center justify-center gap-1 text-[7.5px] font-medium text-muted/80">
                    <Lock size={8} /> 5-minute hold starts at checkout · cash, wallet or card in demo
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className="flex items-center justify-center gap-3 border-t border-line/70 bg-paper px-4 py-2.5 text-[8px] font-medium text-muted lg:hidden">
        <span className="flex items-center gap-1">
          <Eye size={9} /> Exact seat view
        </span>
        <span className="h-2 w-px bg-line" />
        <span className="flex items-center gap-1">
          <ShieldCheck size={9} className="text-sage" /> Simulated crowd data
        </span>
      </div>

      <PhaseTwoModal open={phaseTwo} seats={seats} event={event} venue={venue} onClose={() => setPhaseTwo(false)} />
      <Toast toast={toast} />
    </motion.div>
  )
}

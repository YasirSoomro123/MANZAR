import { openEmergency } from '../Emergency.jsx'
import { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Accessibility,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Eye,
  Heart,
  Info,
  MapPin,
  Mic,
  Navigation,
  QrCode,
  RefreshCcw,
  Route,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react'
import { FEATURES } from '../../data/venues.js'
import { navigate } from '../../lib/router.js'

const ease = [0.22, 1, 0.36, 1]

function heatColor(v) {
  if (v > 0.87) return 'rgba(205, 84, 63, 0.92)'
  if (v > 0.73) return 'rgba(233, 162, 59, 0.82)'
  if (v > 0.55) return 'rgba(111, 151, 101, 0.72)'
  return 'rgba(63, 118, 102, 0.52)'
}

function GateHeatmap() {
  const cells = useMemo(() => {
    const list = []
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 14; c += 1) {
        const n = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453)
        let v = n - Math.floor(n)
        const gateCluster = Math.exp(-(((c - 10.5) ** 2) / 8 + ((r - 3.6) ** 2) / 3))
        const gateCluster2 = Math.exp(-(((c - 3.2) ** 2) / 6 + ((r - 1.2) ** 2) / 2.2))
        v = Math.min(1, v * 0.52 + gateCluster * 0.8 + gateCluster2 * 0.5)
        list.push(v)
      }
    }
    return list
  }, [])

  return (
    <div className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[#041429] p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-cream/55">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#7be0ab]" />
          Gate crowd · live demo view
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-1 text-[7px] font-bold uppercase tracking-[0.14em] text-gold">
          Simulated
        </span>
      </div>

      <div className="relative mt-4 rounded-2xl bg-[#061a33] p-2.5">
        <div
          className="grid gap-[3px]"
          style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}
          aria-hidden="true"
        >
          {cells.map((v, i) => (
            <div
              key={i}
              className="aspect-square rounded-[2px] transition-colors"
              style={{ backgroundColor: heatColor(v) }}
            />
          ))}
        </div>

        <svg viewBox="0 0 280 140" className="pointer-events-none absolute inset-0 h-full w-full" fill="none">
          <motion.path
            d="M64 96 C 110 92, 132 54, 178 62 S 224 96, 247 84"
            stroke="#FCCC00"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="5 5"
            initial={{ strokeDashoffset: 0 }}
            animate={{ strokeDashoffset: -20 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          />
          <circle cx="64" cy="96" r="6" fill="#FCCC00" opacity="0.22" />
          <circle cx="64" cy="96" r="3" fill="#FCCC00" />
          <circle cx="247" cy="84" r="4" fill="#f6f1e7" />
        </svg>

        <div className="absolute left-[18%] top-[64%] -translate-x-1/2 rounded-full bg-navy/90 px-2 py-0.5 text-[7px] font-bold uppercase tracking-[0.1em] text-gold ring-1 ring-gold/40">
          You
        </div>
        <div className="absolute right-[6%] top-[55%] rounded-full bg-cream/95 px-2 py-0.5 text-[7px] font-bold uppercase tracking-[0.1em] text-navy">
          Exit 4
        </div>

        <div className="mt-2 flex items-center justify-between px-0.5 text-[7px] font-medium text-cream/40">
          <span className="flex items-center gap-1"><MapPin size={8} /> Gate A</span>
          <span className="flex items-center gap-1"><Route size={8} /> Nearest-exit path</span>
          <span className="flex items-center gap-1"><MapPin size={8} /> Gate C</span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[8px] text-cream/45">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-[#3f7666]" /> calm
        </span>
        <span className="h-1 w-3 rounded-full bg-white/10" />
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-[#e9a23b]" /> busy
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-[2px] bg-[#cd543f]" /> crowded
        </span>
        <span className="ml-auto text-[7px] italic text-cream/30">all crowd data simulated</span>
      </div>
    </div>
  )
}

function SafetyCard({ onToast }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.65, ease }}
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-navy text-cream shadow-[0_35px_80px_-40px_rgba(0,24,72,0.9)] lg:col-span-2"
    >
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:36px_36px]" />
      <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.04fr_0.96fr] lg:p-8">
        <div className="flex flex-col">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.18em] text-gold">
            <ShieldCheck size={10} /> Hero feature
          </span>
          <h3 className="mt-4 max-w-[16ch] font-display text-[28px] leading-[1.02] text-cream sm:text-[34px]">
            Crowd safety, built into every ticket.
          </h3>
          <p className="mt-3 max-w-[380px] text-[12.5px] leading-6 text-cream/60">
            Manzar doesn’t just sell the seat. It tells you which gate to use, when to arrive
            and — if something feels wrong — lights the shortest path to the nearest exit.
          </p>

          <div className="mt-5 space-y-2.5">
            {[
              { icon: CalendarClock, title: 'Gate + arrival slot', body: 'Printed on your e-ticket, chosen to spread the crowd.' },
              { icon: MapPin, title: 'Simulated gate heatmap', body: 'See which entrance is calm before you leave home.' },
              { icon: Navigation, title: 'Emergency exit path', body: 'One tap lights the route from your seat to the nearest exit.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-[9px] bg-white/[0.06] text-gold ring-1 ring-white/10">
                  <item.icon size={13} />
                </span>
                <div>
                  <div className="text-[11px] font-semibold text-cream">{item.title}</div>
                  <div className="mt-0.5 text-[10px] leading-4 text-cream/45">{item.body}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              onClick={() => openEmergency()}
              className="flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-2.5 text-[10.5px] font-semibold text-navy transition-transform hover:-translate-y-0.5"
            >
              Preview crowd safety
              <ArrowUpRight size={13} />
            </button>
            <span className="flex items-center gap-1 text-[8.5px] text-cream/40">
              <Info size={10} /> All crowd numbers are simulated demo data.
            </span>
          </div>
        </div>

        <div className="flex items-center">
          <div className="w-full">
            <GateHeatmap />
            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[8.5px] text-cream/50">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Gate A · calm · arrive 18:40
              </span>
              <span className="text-gold">2 min walk</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function SeatViewCard({ onExplore }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.65, delay: 0.06, ease }}
      className="group relative min-h-[340px] overflow-hidden rounded-[28px] border border-line bg-navy shadow-[0_28px_60px_-38px_rgba(0,24,72,0.7)]"
    >
      <img
        src="/images/gaddafi-seat-view.webp"
        alt="Illustrative view from a stadium seat looking across the pitch"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/25 to-transparent" />
      <div className="relative flex h-full min-h-[340px] flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 rounded-full border border-white/25 bg-white/15 px-2.5 py-1.5 text-[8px] font-bold uppercase tracking-[0.15em] text-cream backdrop-blur">
            <Eye size={10} className="text-gold" /> Live now
          </span>
          <span className="rounded-full bg-gold px-2 py-1 text-[7px] font-bold uppercase tracking-[0.1em] text-navy">
            3D
          </span>
        </div>
        <div>
          <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">Seat view</div>
          <h3 className="mt-1.5 max-w-[14ch] font-display text-[25px] leading-[1.03] text-cream">
            From the seat, not the brochure.
          </h3>
          <p className="mt-2 text-[10.5px] leading-5 text-cream/60">
            Drop into the bowl at eye level. Check the sightline before you spend a rupee.
          </p>
          <button
            onClick={onExplore}
            className="mt-4 flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2.5 text-[10px] font-semibold text-navy transition-all hover:gap-2.5 hover:bg-gold"
          >
            Try it in 3D <ArrowRight size={12} />
          </button>
          <div className="mt-2 text-[7.5px] text-cream/30">Illustrative render</div>
        </div>
      </div>
    </motion.div>
  )
}

function VoiceCard({ onToast }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: 0.08, ease }}
      className="flex flex-col rounded-[28px] border border-line bg-white/85 p-5 shadow-lift"
    >
      <div className="flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-soft text-sage">
          <Mic size={17} />
        </span>
        <span className="rounded-full bg-cream px-2 py-1 text-[7.5px] font-bold uppercase tracking-[0.12em] text-muted ring-1 ring-line">
          Live
        </span>
      </div>
      <h3 className="mt-4 max-w-[16ch] font-display text-[22px] leading-[1.08] text-ink">
        Ask for the seat you actually want.
      </h3>
      <p className="mt-2 text-[11px] leading-5 text-muted">
        Voice and text in Urdu, Roman Urdu or English. If voice fails, typing always works.
      </p>

      <button
        onClick={() => window.dispatchEvent(new Event('manzar:chat'))}
        className="mt-4 rounded-2xl border border-line bg-cream/70 p-2 text-left transition-colors hover:border-gold-2 hover:bg-gold-soft/30"
      >
        <div className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-2.5 shadow-[0_6px_14px_-12px_rgba(8,26,51,.4)]">
          <Mic size={13} className="shrink-0 text-sage" />
          <span className="truncate text-[10.5px] text-ink-soft">
            “4 log, family, 2000 tak, chaon wali seat”
          </span>
          <span className="ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy text-gold">
            <ArrowRight size={11} />
          </span>
        </div>
      </button>

      <div className="mt-2.5 flex flex-wrap gap-1">
        {['Roman Urdu', 'اردو', 'English'].map((l) => (
          <span key={l} className="rounded-full border border-line bg-white px-2 py-1 text-[8px] font-medium text-muted">
            {l}
          </span>
        ))}
      </div>
      <div className="mt-auto pt-4 text-[8.5px] font-medium text-sage">
        Camera flies to the best match →
      </div>
    </motion.div>
  )
}

function SunCard({ onToast }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: 0.12, ease }}
      className="relative flex flex-col overflow-hidden rounded-[28px] border border-[#e9d7a5] bg-gradient-to-br from-[#fff7d9] via-[#fdf3ce] to-[#f7e7ae] p-5 shadow-lift"
    >
      <div className="flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/70 text-[#a97b00] ring-1 ring-white/80">
          <Sun size={18} />
        </span>
        <span className="rounded-full bg-white/60 px-2 py-1 text-[7.5px] font-bold uppercase tracking-[0.12em] text-[#8a6500] ring-1 ring-white/70">
          Live
        </span>
      </div>

      <div className="relative mt-2 h-[92px]">
        <div className="absolute inset-x-2 bottom-0 h-[1px] bg-[#b89232]/30" />
        <div className="absolute bottom-0 left-1/2 h-[74px] w-[150px] -translate-x-1/2 rounded-t-full border border-dashed border-[#b89232]/40" />
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-[65%] top-[8px] grid h-9 w-9 place-items-center rounded-full bg-[#FCCC00] shadow-[0_0_26px_8px_rgba(252,204,0,0.35)]"
        >
          <Sun size={15} className="text-[#8a6500]" />
        </motion.div>
        <div className="absolute bottom-1 left-2 flex items-center gap-1 text-[7.5px] font-semibold uppercase tracking-[0.1em] text-[#8a6500]/70">
          <span className="h-2 w-2 rounded-sm bg-[#a48b54]" /> shade
        </div>
        <div className="absolute bottom-1 right-2 flex items-center gap-1 text-[7.5px] font-semibold uppercase tracking-[0.1em] text-[#8a6500]/70">
          <span className="h-2 w-2 rounded-sm bg-[#FCCC00]" /> sun
        </div>
      </div>

      <h3 className="mt-3 max-w-[15ch] font-display text-[22px] leading-[1.08] text-[#4a3700]">
        Chase the shade, not the sun.
      </h3>
      <p className="mt-2 text-[10.5px] leading-5 text-[#6d5500]/75">
        A date, time and stand orientation are enough to show which seats stay cool during a
        daytime match.
      </p>
      <button
        onClick={() => navigate('/venue/gaddafi-stadium')}
        className="mt-auto flex items-center gap-1.5 pt-4 text-[9px] font-semibold text-[#8a6500]"
      >
        See the shade map <ArrowRight size={11} />
      </button>
    </motion.div>
  )
}

function PhaseTwoCard() {
  const qr = useMemo(() => {
    let seed = 11
    return Array.from({ length: 100 }, (_, i) => {
      const col = i % 10
      const row = Math.floor(i / 10)
      const finder =
        (col < 3 && row < 3) || (col > 6 && row < 3) || (col < 3 && row > 6)
      seed = (seed * 1103515245 + 12345) % 2147483648
      return finder || seed % 3 !== 0
    })
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay: 0.16, ease }}
      className="relative flex flex-col overflow-hidden rounded-[28px] border border-line bg-white/85 p-5 shadow-lift"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-navy text-gold">
          <QrCode size={18} />
        </span>
        <div className="grid grid-cols-10 gap-[2px] rounded-lg border border-line bg-white p-1.5">
          {qr.map((on, i) => (
            <span
              key={i}
              className="h-[2.5px] w-[2.5px] rounded-[0.5px]"
              style={{ backgroundColor: on ? '#081a33' : 'transparent' }}
            />
          ))}
        </div>
      </div>

      <div className="mt-4">
        <span className="rounded-full bg-sage-soft px-2 py-1 text-[7.5px] font-bold uppercase tracking-[0.12em] text-sage">
          Live now
        </span>
        <h3 className="mt-2 font-display text-[22px] leading-[1.08] text-ink">
          Hold, pay, get the ticket.
        </h3>
        <p className="mt-2 text-[10.5px] leading-5 text-muted">
          A 5-minute seat hold, wallet or card in demo mode, then a QR ticket that rotates every
          30 seconds.
        </p>
      </div>

      <div className="mt-3 space-y-1.5">
        {[
          { icon: CalendarClock, label: '5-minute seat hold' },
          { icon: Sparkles, label: 'JazzCash · Easypaisa · Raast · card' },
          { icon: RefreshCcw, label: 'Rotating QR every 30s' },
        ].map((row) => (
          <div key={row.label} className="flex items-center gap-1.5 text-[9px] font-medium text-ink-soft">
            <row.icon size={11} className="text-sage" />
            {row.label}
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate('/explore/sports')}
        className="mt-auto flex items-center gap-1.5 pt-4 text-[9px] font-semibold text-navy"
      >
        Start booking <ArrowRight size={11} />
      </button>
      <div className="mt-2 text-[7.5px] text-muted/70">Demo only — no real wallet or card details.</div>
    </motion.div>
  )
}

const smallFeatures = ['group', 'fair', 'donate', 'access']

export default function Vision({ onExplore, onToast }) {
  return (
    <section id="vision" className="shell scroll-mt-24 pb-16 lg:pb-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            The full toolkit
          </span>
          <h2 className="mt-3 max-w-[22ch] text-[30px] leading-[1.03] sm:text-[38px]">
            Built for the whole night, not just the seat.
          </h2>
        </div>
        <p className="max-w-[330px] text-[12.5px] leading-6 text-muted">
          The seat map is the beginning. Crowd flow, fair resale and a seat finder in your own
          language are the rest of the story.
        </p>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <SafetyCard onToast={onToast} />
        <SeatViewCard onExplore={onExplore} />
        <SunCard onToast={onToast} />
        <PhaseTwoCard />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { Icon: Accessibility, title: 'Wheelchair-friendly routes', body: 'Ramp and escalator paths from the gate to your seat.', go: () => openEmergency({ emergency: false, access: 'ramp' }), cta: 'Show ramp route' },
          { Icon: RefreshCcw, title: '30-minute free cancellation', body: 'Cancel within 30 minutes of booking and get a refund.', go: () => navigate('/account'), cta: 'Open my tickets' },
          { Icon: Mic, title: 'Smart assistant', body: 'Ask about tickets, routes, refunds and payments.', go: () => window.dispatchEvent(new Event('manzar:chat')), cta: 'Ask now' },
          { Icon: Navigation, title: 'Day and night stadium', body: 'Switch the 3D stadium to a night match with floodlights.', go: () => navigate('/venue/gaddafi-stadium'), cta: 'Open 3D stadium' },
        ].map(({ Icon, title, body, go, cta }) => (
          <button key={title} onClick={go} className="rounded-2xl border border-line bg-white/70 p-4 text-left transition-colors hover:border-gold-2 hover:bg-gold-soft/30">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-cream text-ink-soft"><Icon size={14} /></span>
            <h4 className="mt-3 font-display text-[15px] leading-tight text-ink">{title}</h4>
            <p className="mt-1.5 text-[9.5px] leading-4 text-muted">{body}</p>
            <span className="mt-2 block text-[9.5px] font-bold text-ink">{cta} →</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-dashed border-line bg-white/40 px-4 py-3 text-[9.5px] text-muted">
        <span className="flex items-center gap-1.5 font-semibold text-ink-soft">
          <ShieldCheck size={12} className="text-sage" />
          Why this matters
        </span>
        <span>Crowd flow and accessibility aren’t add-ons — they’re how a venue works.</span>
        <span className="hidden text-line sm:inline">|</span>
        <span>All live crowd figures in this demo are simulated.</span>
      </div>
    </section>
  )
}

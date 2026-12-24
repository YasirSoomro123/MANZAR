import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  BusFront,
  CalendarDays,
  Clapperboard,
  Clock,
  MapPin,
  Plane,
  Star,
  Ticket,
  TrainFront,
  Trophy,
  Zap,
} from 'lucide-react'
import { SPORTS, ENTERTAINMENT } from '../../data/catalog.js'
import { TRAVEL, MODES, cityName } from '../../data/travel.js'
import { navigate } from '../../lib/router.js'
import { dateParts, relativeDay, timeLabel } from '../../lib/format.js'
import { formatRs } from '../../lib/seatEngine.js'
import { L } from '../../lib/i18n.jsx'

const ease = [0.22, 1, 0.36, 1]
const modeIcon = { bus: BusFront, train: TrainFront, flight: Plane }
const modeUrdu = { bus: 'بس', train: 'ٹرین', flight: 'فلائٹ' }

function RailHead({ icon: Icon, kicker, title, action, onAction }) {
  return (
    <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
      <div>
        <span className="flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.18em] text-muted">
          <Icon size={11} className="text-gold-2" /> {kicker}
        </span>
        <h3 className="mt-1.5 font-display text-[21px] leading-tight text-ink sm:text-[24px]">{title}</h3>
      </div>
      <button
        onClick={onAction}
        className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[10px] font-semibold text-ink-soft transition-colors hover:border-gold-2 hover:text-ink"
      >
        {action} <ArrowRight size={11} />
      </button>
    </div>
  )
}

function MatchCard({ item, index }) {
  const [a, b] = item.teams || []
  const { day, month } = dateParts(item.dateISO)
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: Math.min(index, 5) * 0.05, ease }}
      className="group relative w-[268px] shrink-0 snap-start overflow-hidden rounded-[20px] border border-[#0d3a2c] bg-gradient-to-br from-[#0b3d2e] to-[#06251c] p-4 text-cream shadow-[0_18px_36px_-28px_rgba(0,24,72,0.7)]"
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full border border-white/10" />
      <div className="relative flex items-center justify-between">
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em] text-gold">
          {item.badges?.[0] || 'Match'}
        </span>
        <span className="flex items-baseline gap-1 text-cream/50">
          <span className="font-display text-[17px] leading-none text-cream">{day}</span>
          <span className="text-[8px] font-bold uppercase tracking-[0.12em]">{month}</span>
        </span>
      </div>

      <div className="relative mt-4 flex items-end gap-2">
        {[a, b].filter(Boolean).map((team, i) => (
          <div key={team.short} className="flex items-center gap-2">
            {i === 1 && (
              <span className="mb-1.5 text-[7px] font-bold uppercase tracking-wider text-white/35">
                <L en="vs" ur="بمقابلہ" />
              </span>
            )}
            <div>
              <span className="block h-1 w-7 rounded-full" style={{ background: team.color }} />
              <span className="mt-1 block font-display text-[20px] leading-none">{team.short}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="relative mt-2 truncate text-[10px] text-cream/55">{item.subtitle}</div>
      <div className="relative mt-2 flex items-center gap-2 text-[9px] text-cream/45">
        <span className="flex items-center gap-1"><MapPin size={9} /> {item.venue}</span>
        <span className="h-2.5 w-px bg-white/15" />
        <span className="flex items-center gap-1"><Clock size={9} /> {timeLabel(item.dateISO)}</span>
      </div>

      <div className="relative mt-3 flex items-center justify-between border-t border-white/10 pt-3">
        <div>
          <div className="text-[7px] font-bold uppercase tracking-[0.12em] text-cream/40">
            <L en="from" ur="سے" />
          </div>
          <div className="text-[12.5px] font-semibold text-cream">{formatRs(item.priceFrom)}</div>
        </div>
        <div className="flex items-center gap-1.5">
          {item.venue3d && (
            <button
              onClick={() => navigate(`/venue/${item.venue3d}?event=${item.eventId}`)}
              className="flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2.5 py-1.5 text-[9px] font-semibold text-cream transition-colors hover:bg-white/20"
            >
              <Zap size={10} className="fill-gold text-gold" /> 3D
            </button>
          )}
          <button
            onClick={() => navigate(`/book/${item.id}`)}
            className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-1.5 text-[9px] font-bold text-navy transition-transform hover:-translate-y-0.5"
          >
            <L en="Seats" ur="سیٹیں" /> <ArrowUpRight size={10} />
          </button>
        </div>
      </div>
    </motion.article>
  )
}

function ShowCard({ item, index }) {
  const art = item.art || { from: '#3b1d55', to: '#1c0f2e', ink: '#fccc00' }
  const topicLabel =
    item.topic === 'cinema' ? (
      <L en="Cinema" ur="سنیما" />
    ) : item.topic === 'expo' ? (
      <L en="Expo Centre" ur="ایکسپو سینٹر" />
    ) : (
      <L en="Public event" ur="عوامی تقریب" />
    )
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: Math.min(index, 5) * 0.05, ease }}
      className="group w-[236px] shrink-0 snap-start overflow-hidden rounded-[20px] border border-line bg-white/85 transition-all hover:-translate-y-0.5 hover:border-[#d9c9ab] hover:shadow-lift"
    >
      <div className="relative h-[104px] overflow-hidden p-3" style={{ background: `linear-gradient(150deg, ${art.from}, ${art.to})` }}>
        <div className="pointer-events-none absolute -bottom-8 -right-6 h-20 w-20 rounded-full border border-white/10" />
        <div className="relative flex items-center justify-between">
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.14em]" style={{ color: art.ink }}>
            {topicLabel}
          </span>
          <Clapperboard size={12} className="text-white/50" />
        </div>
        <div className="relative mt-6 line-clamp-2 font-display text-[15.5px] leading-tight" style={{ color: art.ink }}>
          {item.title}
        </div>
      </div>
      <div className="p-3">
        <div className="flex items-center justify-between gap-2 text-[9px] text-muted">
          <span className="flex items-center gap-1"><MapPin size={9} /> {item.city}</span>
          <span className="flex items-center gap-1"><CalendarDays size={9} /> {relativeDay(item.dateISO)}</span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-2.5">
          <div className="text-[12px] font-semibold text-ink">{formatRs(item.priceFrom)}</div>
          <button
            onClick={() => navigate(`/book/${item.id}`)}
            className="flex items-center gap-1 rounded-full bg-navy px-2.5 py-1.5 text-[9px] font-semibold text-cream transition-colors hover:bg-[#00205a]"
          >
            <Ticket size={10} className="text-gold" /> <L en="Book" ur="بک کریں" />
          </button>
        </div>
      </div>
    </motion.article>
  )
}

function TravelModeTile({ mode, index }) {
  const Icon = modeIcon[mode.id] || BusFront
  const trips = TRAVEL.filter((trip) => trip.mode === mode.id)
  const count = trips.length
  const sample = trips.slice(0, 2)

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay: index * 0.06, ease }}
      className="flex flex-col rounded-[20px] border border-line bg-white/85 p-4 shadow-[0_1px_2px_rgba(8,26,51,0.03)]"
    >
      <div className="flex items-start justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-gold">
          <Icon size={15} />
        </span>
        <span className="rounded-full bg-cream px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-muted ring-1 ring-line">
          <L en={`${count} schedules`} ur={`${count} شیڈولز`} />
        </span>
      </div>
      <h4 className="mt-3 font-display text-[18px] leading-none text-ink">{mode.label}</h4>
      <p className="mt-1 text-[9.5px] leading-4 text-muted">{mode.blurb}</p>

      <div className="mt-3 space-y-1.5">
        {sample.map((trip) => (
          <button
            key={trip.id}
            onClick={() => navigate(`/explore/travel?mode=${mode.id}&from=${trip.from}&to=${trip.to}`)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-line/70 bg-cream/50 px-2.5 py-1.5 text-left transition-colors hover:border-gold-2 hover:bg-gold-soft/30"
          >
            <span className="min-w-0">
              <span className="block truncate text-[10px] font-semibold text-ink-soft">
                {trip.operator}
              </span>
              <span className="block truncate text-[8.5px] text-muted">
                {cityName(trip.from)} → {cityName(trip.to)}
              </span>
            </span>
            <span className="shrink-0 text-[10px] font-semibold text-ink">{trip.depart}</span>
          </button>
        ))}
      </div>

      <button
        onClick={() => navigate(`/explore/travel?mode=${mode.id}`)}
        className="mt-auto flex items-center gap-1 pt-3 text-[9.5px] font-semibold text-navy"
      >
        <L en={`Search ${mode.label.toLowerCase()}`} ur={`${modeUrdu[mode.id] || mode.label} تلاش کریں`} /> <ArrowRight size={10} />
      </button>
    </motion.div>
  )
}

export default function Rails() {
  const psl = SPORTS.filter((item) => item.topic === 'psl')
  const shows = [...ENTERTAINMENT].sort((a, b) => new Date(a.dateISO) - new Date(b.dateISO)).slice(0, 6)

  return (
    <section className="shell space-y-9 pb-12 lg:pb-16">
      <div>
        <RailHead
          icon={Trophy}
          kicker={<L en="Under the lights" ur="روشنیوں کے نیچے" />}
          title={<L en="PSL Season 11, next up" ur="پی ایس ایل سیزن 11، اگلا میچ" />}
          action={<L en="All cricket" ur="تمام کرکٹ" />}
          onAction={() => navigate('/explore/sports')}
        />
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-1 sm:px-1">
          {psl.map((item, index) => (
            <MatchCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>

      <div>
        <RailHead
          icon={Clapperboard}
          kicker={<L en="Screens, stages & expos" ur="اسکرینیں، اسٹیجز اور نمائشیں" />}
          title={<L en="Happening this fortnight" ur="اگلے دو ہفتوں کی تقریبات" />}
          action={<L en="All events" ur="تمام تقریبات" />}
          onAction={() => navigate('/explore/entertainment')}
        />
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-1 sm:px-1">
          {shows.map((item, index) => (
            <ShowCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>

      <div>
        <RailHead
          icon={BusFront}
          kicker={<L en="Bookme-style buses · Rabta trains · domestic flights" ur="بک می طرز کی بسیں · رباٹہ ٹرینیں · ملکی پروازیں" />}
          title={<L en="Every way out of the city" ur="شہر سے نکلنے کے ہر راستے" />}
          action={<L en="All schedules" ur="تمام شیڈولز" />}
          onAction={() => navigate('/explore/travel')}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map((mode, index) => (
            <TravelModeTile key={mode.id} mode={mode} index={index} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-line bg-cream/50 px-4 py-2.5 text-[9px] text-muted">
          <span className="flex items-center gap-1">
            <Star size={10} className="fill-gold-2 text-gold-2" />{' '}
            <L en="Live demo ratings and fares" ur="لائیو ڈیمو ریٹنگز اور کرایہ" />
          </span>
          <span className="h-2.5 w-px bg-line" />
          <span>
            <L
              en="Tezgam, Green Line, Karakoram Express & more with real coach codes"
              ur="Tezgam، گرین لائن، قراقرم ایکسپریس اور مزید، اصل کوچ کوڈز کے ساتھ"
            />
          </span>
          <span className="hidden sm:inline">·</span>
          <span>
            <L en="Illustrative schedules — no real payment is taken." ur="مثالی شیڈول — کوئی حقیقی ادائیگی نہیں لی جاتی۔" />
          </span>
        </div>
      </div>
    </section>
  )
}

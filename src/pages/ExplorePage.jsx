import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Armchair,
  Building2,
  BusFront,
  CalendarDays,
  Clock,
  Clapperboard,
  MapPin,
  Music4,
  Plane,
  Search,
  Sparkles,
  Star,
  Ticket,
  TrainFront,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { GROUPS, PK_CITIES, groupById, itemsForGroup } from '../data/catalog.js'
import { MODES, cityName, searchTravel, todayISO, travelCitiesForMode } from '../data/travel.js'
import { dateParts, durationLabel, relativeDay, timeLabel } from '../lib/format.js'
import { formatRs } from '../lib/seatEngine.js'
import { L, useT } from '../lib/i18n.jsx'

const modeIcon = { bus: BusFront, train: TrainFront, flight: Plane }
const topicIcon = { cinema: Clapperboard, expo: Building2, public: Music4, psl: Trophy, international: Trophy, domestic: Trophy }
const modeUrdu = { bus: 'بس', train: 'ٹرین', flight: 'فلائٹ' }
const topicUrdu = {
  all: 'سب',
  psl: 'پی ایس ایل',
  international: 'بین الاقوامی',
  domestic: 'ملکی',
  cinema: 'سنیما',
  expo: 'ایکسپو',
  public: 'عوامی تقریبات',
  bus: 'بس',
  train: 'ٹرین',
  flight: 'فلائٹ',
}

function ArtBlock({ item, large = false }) {
  const art = item.art || { from: '#0b3d2e', to: '#06251c', ink: '#fccc00' }
  if (item.topic === 'cinema') {
    return (
      <div
        className={`relative flex h-full min-h-[150px] flex-col justify-between overflow-hidden p-4 ${large ? 'sm:min-h-[230px] sm:p-5' : 'sm:w-[172px]'}`}
        style={{ background: `linear-gradient(145deg, ${art.from}, ${art.to})` }}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full border border-white/10" />
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.16em]" style={{ color: art.ink }}>
            {item.film.language}
          </span>
          <span className="text-[8px] font-semibold uppercase tracking-[0.12em] text-white/55">{item.film.rating}</span>
        </div>
        <div>
          <div className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/45">{item.film.genre}</div>
          <div className={`mt-1 font-display leading-[0.95] ${large ? 'text-[30px]' : 'text-[22px]'}`} style={{ color: art.ink }}>
            {item.title}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[9px] text-white/55">
            <Clock size={10} /> {item.film.duration} min
          </div>
        </div>
      </div>
    )
  }

  if (item.group === 'sports') {
    const [a, b] = item.teams || []
    return (
      <div
        className={`relative flex h-full min-h-[150px] flex-col justify-between overflow-hidden p-4 ${large ? 'sm:min-h-[230px] sm:p-5' : 'sm:w-[172px]'}`}
        style={{ background: `linear-gradient(150deg, ${art.from}, ${art.to})` }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '14px 14px' }} />
        <div className="relative flex items-center justify-between">
          <span className="rounded-full bg-white/10 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.16em] text-gold">{item.badges?.[0]}</span>
          <Trophy size={14} className="text-gold/80" />
        </div>
        <div className="relative flex items-end gap-3">
          {[a, b].filter(Boolean).map((team, index) => (
            <div key={team.short} className="flex items-center gap-2">
              {index === 1 && <span className="mb-2 text-[8px] font-bold uppercase tracking-wider text-white/35">vs</span>}
              <div>
                <span className="block h-1.5 w-8 rounded-full" style={{ background: team.color }} />
                <span className="mt-1.5 block font-display text-[24px] leading-none text-cream">{team.short}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const Icon = item.topic === 'cinema' ? Clapperboard : item.topic === 'expo' ? Building2 : item.topic === 'public' ? Music4 : Sparkles
  return (
    <div
      className={`relative flex h-full min-h-[150px] flex-col justify-between overflow-hidden p-4 ${large ? 'sm:min-h-[230px] sm:p-5' : 'sm:w-[172px]'}`}
      style={{ background: `linear-gradient(150deg, ${art.from}, ${art.to})` }}
    >
      <div className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rounded-full border border-white/10" />
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-white/10 px-2 py-1 text-[8px] font-bold uppercase tracking-[0.16em]" style={{ color: art.ink }}>
          {item.topic === 'expo' ? 'Expo Centre' : item.topic === 'public' ? 'Public event' : 'Event'}
        </span>
        <Icon size={14} className="text-white/60" />
      </div>
      <div>
        <div className="text-[8px] font-bold uppercase tracking-[0.2em] text-white/45">{item.city}</div>
        <div className={`mt-1 font-display leading-[1.02] ${large ? 'text-[26px]' : 'text-[17px]'}`} style={{ color: art.ink }}>
          {item.title}
        </div>
      </div>
    </div>
  )
}

function DateTile({ iso, tone = 'light' }) {
  const { weekday, day, month } = dateParts(iso)
  return (
    <div className={`flex w-[46px] shrink-0 flex-col items-center rounded-xl border py-1.5 ${tone === 'dark' ? 'border-white/15 bg-white/10' : 'border-line bg-cream'}`}>
      <span className={`text-[7px] font-bold tracking-[0.14em] ${tone === 'dark' ? 'text-cream/50' : 'text-muted'}`}>{weekday}</span>
      <span className={`font-display text-[18px] leading-none ${tone === 'dark' ? 'text-cream' : 'text-ink'}`}>{day}</span>
      <span className={`text-[7px] font-bold tracking-[0.14em] ${tone === 'dark' ? 'text-cream/50' : 'text-muted'}`}>{month}</span>
    </div>
  )
}

function EventCard({ item, large = false }) {
  const venueHref = item.venue3d
    ? `/venue/${item.venue3d}${item.eventId ? `?event=${item.eventId}` : ''}`
    : `/book/${item.id}`
  const secondary = item.venue3d ? `/book/${item.id}` : null

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4 }}
      className={`group overflow-hidden rounded-[22px] border border-line bg-white/85 shadow-[0_1px_2px_rgba(8,26,51,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d9c9ab] hover:shadow-lift ${large ? 'lg:col-span-2' : ''}`}
    >
      <div className="flex h-full flex-col sm:flex-row">
        <ArtBlock item={item} large={large} />
        <div className="flex min-w-0 flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(item.badges || []).slice(0, 3).map((badge) => (
              <span key={badge} className="rounded-full bg-cream px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-muted ring-1 ring-line/70">
                {badge}
              </span>
            ))}
            {item.source === 'admin' && (
              <span className="rounded-full bg-gold-soft px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-[#7a5a00]">New</span>
            )}
          </div>

          <h3 className={`mt-2 font-display leading-tight text-ink ${large ? 'text-[23px] sm:text-[27px]' : 'text-[17px]'}`}>{item.title}</h3>
          <p className="mt-0.5 text-[10.5px] text-muted">{item.subtitle}</p>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-ink-soft">
            <span className="flex items-center gap-1">
              <MapPin size={10} className="text-muted" /> {item.venue}
            </span>
            <span className="flex items-center gap-1">
              <CalendarDays size={10} className="text-muted" /> {relativeDay(item.dateISO)} · {timeLabel(item.dateISO)}
            </span>
          </div>

          {item.note && <p className="mt-1.5 line-clamp-2 text-[9.5px] leading-4 text-muted/80">{item.note}</p>}

          <div className="mt-auto flex items-end justify-between gap-3 pt-3">
            <div>
              <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted/70">
                <L en="from" ur="سے" />
              </div>
              <div className="text-[15px] font-semibold text-ink">{formatRs(item.priceFrom)}</div>
            </div>
            <div className="flex items-center gap-1.5">
              {secondary && (
                <button
                  onClick={() => navigate(secondary)}
                  className="rounded-full border border-line bg-white px-2.5 py-2 text-[9.5px] font-semibold text-ink-soft transition-colors hover:border-gold-2 hover:text-ink"
                >
                  <L en="Stand map" ur="اسٹینڈ نقشہ" />
                </button>
              )}
              <button
                onClick={() => navigate(venueHref)}
                className="flex items-center gap-1.5 rounded-full bg-navy px-3 py-2 text-[10px] font-semibold text-cream transition-colors hover:bg-[#00205a]"
              >
                {item.venue3d ? (
                  <>
                    <Zap size={11} className="fill-gold text-gold" /> <L en="3D bowl" ur="تھری ڈی اسٹیڈیم" />
                  </>
                ) : (
                  <>
                    <Armchair size={11} className="text-gold" /> <L en="Pick seats" ur="سیٹیں چنیں" />
                  </>
                )}
                <ArrowUpRight size={12} className="text-gold" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  )
}

function TravelCard({ item }) {
  const Icon = modeIcon[item.mode] || BusFront
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="overflow-hidden rounded-[22px] border border-line bg-white/85 transition-all hover:border-[#d9c9ab] hover:shadow-lift"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 bg-cream/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-navy text-gold">
            <Icon size={13} />
          </span>
          <span className="text-[11.5px] font-semibold text-ink">{item.title}</span>
          <span className="rounded-full bg-white px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-muted ring-1 ring-line/70">
            {item.service}
          </span>
        </div>
        <span className="flex items-center gap-1 text-[9.5px] font-semibold text-ink-soft">
          <Star size={10} className="fill-gold-2 text-gold-2" /> {item.rating}
        </span>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-start gap-3">
          <div className="text-center">
            <div className="font-display text-[21px] leading-none text-ink">{item.departure}</div>
            <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">{item.fromLabel}</div>
          </div>
          <div className="flex-1 pt-1.5 text-center">
            <div className="text-[8px] font-semibold uppercase tracking-[0.14em] text-muted/70">{durationLabel(item.durationMin)}</div>
            <div className="relative mx-1 mt-1.5 h-px bg-line">
              <span className="absolute -left-0.5 -top-[3px] h-1.5 w-1.5 rounded-full bg-sage" />
              <span className="absolute -right-0.5 -top-[3px] h-1.5 w-1.5 rounded-full bg-gold-2" />
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1 text-[8.5px] text-muted/80">
              <Clock size={9} /> <L en={`arrives ${item.arrival}`} ur={`پہنچتی ہے ${item.arrival}`} />
            </div>
          </div>
          <div className="text-center">
            <div className="font-display text-[21px] leading-none text-ink">{item.arrival}</div>
            <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">{item.toLabel}</div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line/70 pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <div className="text-right">
            <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted/70">
              <L en="from" ur="سے" />
            </div>
            <div className="text-[16px] font-semibold leading-tight text-ink">{formatRs(item.priceFrom)}</div>
            <div className="text-[8.5px] text-muted">
              <L en={`${item.options.length} classes`} ur={`${item.options.length} کلاسز`} />
            </div>
          </div>
          <button
            onClick={() => navigate(`/book/${item.id}?date=${item.day}`)}
            className="flex items-center gap-1.5 rounded-full bg-navy px-3.5 py-2.5 text-[10.5px] font-semibold text-cream transition-colors hover:bg-[#00205a]"
          >
            <L en="Select seats" ur="سیٹیں منتخب کریں" /> <ArrowRight size={12} className="text-gold" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1">
          {item.amenities.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-full bg-cream px-1.5 py-0.5 text-[8px] font-medium text-muted ring-1 ring-line/60">{tag}</span>
          ))}
        </div>
        <span className="truncate text-[8.5px] text-muted/70">{item.venue}</span>
      </div>
    </motion.article>
  )
}

export default function ExplorePage({ group: groupId = 'sports', query = {} }) {
  const t = useT()
  const { customEvents } = useApp()
  const group = groupById(groupId) || GROUPS[0]
  const isTravel = group.id === 'travel'

  const initialTopic = isTravel ? query.mode || 'bus' : query.topic || 'all'
  const [topic, setTopic] = useState(initialTopic)
  const [city, setCity] = useState(query.city || 'all')
  const [mode, setMode] = useState(query.mode || 'bus')
  const [from, setFrom] = useState(query.from || '')
  const [to, setTo] = useState(query.to || '')
  const [date, setDate] = useState(query.date || todayISO(1))

  const items = useMemo(
    () => (isTravel ? [] : itemsForGroup(group.id, { topic, city, customEvents })),
    [group.id, topic, city, customEvents, isTravel],
  )

  const travelCities = travelCitiesForMode(mode)
  const trips = useMemo(
    () => (isTravel ? searchTravel({ mode, from, to, date }) : []),
    [isTravel, mode, from, to, date],
  )

  const cities = useMemo(() => {
    const pool = itemsForGroup(group.id, { customEvents })
    const ids = new Set(pool.map((item) => item.city))
    return PK_CITIES.filter((c) => ids.has(c.name))
  }, [group.id, customEvents])

  const swapCities = () => {
    setFrom(to)
    setTo(from)
  }

  return (
    <div className="min-h-screen">
      <AppHeader active={group.id} />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
        <section className="relative overflow-hidden border-b border-line/70">
          <div
            className="absolute inset-0 opacity-[0.97]"
            style={{ background: `linear-gradient(120deg, ${group.art.from}, ${group.art.to})` }}
          />
          <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '18px 18px' }} />
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />

          <div className="shell relative py-9 text-cream lg:py-12">
            <button onClick={() => navigate('/')} className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/50 transition-colors hover:text-gold">
              <ArrowUpRight size={11} className="rotate-[-135deg]" /> <L en="Home" ur="ہوم" />
            </button>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">{group.urdu} · {group.tagline}</div>
                <h1 className="mt-2 max-w-[16ch] font-display text-[36px] leading-[0.98] tracking-[-0.035em] sm:text-[48px]">
                  {group.name}
                </h1>
                <p className="mt-2 max-w-[540px] text-[12px] leading-6 text-cream/60">{group.blurb}</p>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 backdrop-blur">
                <Ticket size={16} className="text-gold" />
                <div>
                  <div className="text-[15px] font-semibold leading-none text-cream">
                    {isTravel ? trips.length : items.length}
                  </div>
                  <div className="mt-1 text-[9px] uppercase tracking-[0.12em] text-cream/50">
                    {isTravel ? <L en="departures" ur="روانگیاں" /> : <L en="bookable events" ur="قابلِ بکنگ تقریبات" />}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="shell py-7 lg:py-9">
          {isTravel ? (
            <>
              <div className="card p-4 shadow-premium sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="grid w-full grid-cols-3 gap-1 rounded-full border border-line bg-paper/70 p-1 sm:w-auto">
                    {MODES.map((option) => {
                      const Icon = modeIcon[option.id]
                      const active = mode === option.id
                      return (
                        <button
                          key={option.id}
                          onClick={() => setMode(option.id)}
                          className={`flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[11.5px] font-semibold transition-all ${
                            active ? 'bg-navy text-cream shadow-[0_8px_18px_-12px_rgba(0,24,72,0.6)]' : 'text-ink-soft hover:text-ink'
                          }`}
                        >
                          <Icon size={13} className={active ? 'text-gold' : 'text-muted'} />
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                  <div className="flex items-center gap-1.5 text-[9px] text-muted">
                    <span className="rounded-full bg-gold-soft px-2 py-1 font-semibold uppercase tracking-[0.08em] text-[#7a5a00]">
                      <L en="Demo schedules" ur="ڈیمو شیڈولز" />
                    </span>
                    {mode === 'train' ? (
                      <L en="Rabta-style" ur="رباٹہ طرز" />
                    ) : mode === 'flight' ? (
                      <L en="Airline-style" ur="ایئرلائن طرز" />
                    ) : (
                      <L en="Bookme-style" ur="بک می طرز" />
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-2.5 md:grid-cols-[1fr_34px_1fr_1fr_auto]">
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                      <L en="From" ur="کہاں سے" />
                    </span>
                    <select value={from} onChange={(e) => setFrom(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                      <option value="">{t('Any city', 'کوئی بھی شہر')}</option>
                      {travelCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <div className="flex items-end justify-center pb-1.5">
                    <button onClick={swapCities} aria-label="Swap cities" className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-muted transition-colors hover:border-gold-2 hover:text-ink">
                      <ArrowLeftRight size={13} />
                    </button>
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                      <L en="To" ur="کہاں تک" />
                    </span>
                    <select value={to} onChange={(e) => setTo(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                      <option value="">{t('Any city', 'کوئی بھی شہر')}</option>
                      {travelCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                      <L en="Date" ur="تاریخ" />
                    </span>
                    <input type="date" min={todayISO(0)} value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15" />
                  </label>
                  <button
                    onClick={() => navigate(`/explore/travel?mode=${mode}&from=${from}&to=${to}&date=${date}`)}
                    className="btn btn-primary !py-3 md:mb-0"
                  >
                    <Search size={14} className="text-gold" /> <L en="Search" ur="تلاش کریں" />
                  </button>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-[22px] leading-tight text-ink">
                    {trips.length} {mode}
                    {t.lang !== 'en' && <span className="ml-1.5 font-urdu text-[18px]" dir="rtl">{modeUrdu[mode]}</span>}{' '}
                    <L en={trips.length === 1 ? 'service' : 'services'} ur="سروسز" />
                  </h2>
                  <p className="text-[10.5px] text-muted">
                    {relativeDay(`${date}T12:00:00+05:00`)} · {from ? cityName(from) : t('All cities', 'تمام شہر')} → {to ? cityName(to) : t('All cities', 'تمام شہر')}
                  </p>
                </div>
                <span className="rounded-full border border-line bg-white/70 px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {mode === 'train' ? (
                    <L en="Pakistan Railways" ur="پاکستان ریلوے" />
                  ) : mode === 'flight' ? (
                    <L en="Domestic airlines" ur="ملکی ایئرلائنز" />
                  ) : (
                    <L en="Motorway operators" ur="موٹروے آپریٹرز" />
                  )}
                </span>
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {trips.map((trip) => <TravelCard key={`${trip.id}-${trip.day}`} item={trip} />)}
              </div>

              {!trips.length && (
                <div className="card mt-4 flex flex-col items-center gap-3 p-10 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-muted"><Search size={20} /></span>
                  <div>
                    <div className="font-display text-[19px] text-ink">
                      <L en="No departures on this route" ur="اس روٹ پر کوئی روانگی نہیں" />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      <L
                        en="Try “Any city”, the opposite direction, or another date."
                        ur="کوئی بھی شہر، الٹی سمت، یا کوئی دوسری تاریخ آزمائیں۔"
                      />
                    </p>
                  </div>
                  <button onClick={() => { setFrom(''); setTo('') }} className="btn btn-ghost !py-2.5 text-[11px]">
                    <L en="Clear route" ur="روٹ صاف کریں" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="no-scrollbar -mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 pb-1">
                  {group.topics.map((option) => {
                    const Icon = topicIcon[option.id] || Sparkles
                    const active = topic === option.id
                    return (
                      <button
                        key={option.id}
                        onClick={() => setTopic(option.id)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold transition-all ${
                          active ? 'border-navy bg-navy text-cream' : 'border-line bg-white/70 text-ink-soft hover:border-ink/20 hover:bg-white'
                        }`}
                      >
                        <Icon size={12} className={active ? 'text-gold' : 'text-muted'} />
                        {option.label}
                        {t.lang !== 'en' && topicUrdu[option.id] && (
                          <span className="font-urdu text-[10px]" dir="rtl">{topicUrdu[option.id]}</span>
                        )}
                      </button>
                    )
                  })}
                </div>

                <label className="flex items-center gap-2 text-[10px] font-semibold text-muted">
                  <MapPin size={12} className="text-gold-2" />
                  <select value={city} onChange={(e) => setCity(e.target.value)} className="appearance-none rounded-full border border-line bg-white/80 px-3 py-2 text-[11px] font-semibold text-ink-soft outline-none focus:border-gold-2">
                    <option value="all">{t('All cities', 'تمام شہر')}</option>
                    {cities.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </label>
              </div>

              {items.length ? (
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {items.map((item, index) => (
                    <EventCard key={item.id} item={item} large={index === 0} />
                  ))}
                </div>
              ) : (
                <div className="card mt-4 flex flex-col items-center gap-3 p-10 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-muted"><CalendarDays size={20} /></span>
                  <div className="font-display text-[19px] text-ink">
                    <L en="Nothing listed for this filter" ur="اس فلٹر کے لیے کچھ درج نہیں" />
                  </div>
                  <button onClick={() => { setTopic('all'); setCity('all') }} className="btn btn-ghost !py-2.5 text-[11px]">
                    <L en="Show everything" ur="سب کچھ دکھائیں" />
                  </button>
                </div>
              )}
            </>
          )}

          <div className="mt-6 flex items-start gap-2 rounded-2xl border border-line bg-cream/60 px-4 py-3 text-[9.5px] leading-4 text-muted">
            <Users size={12} className="mt-0.5 shrink-0 text-gold-2" />
            <L
              en="Demo catalog: fixtures, showtimes, train names and fares are illustrative, modelled on PSL, Bookme and Rabta listings. No live inventory or real payment is connected."
              ur="ڈیمو کیٹلاگ: میچ، شو ٹائم، ٹرین کے نام اور کرایہ مثالی ہیں، پی ایس ایل، بک می اور رباٹہ کی فہرستوں کی طرز پر۔ کوئی لائیو انوینٹری یا حقیقی ادائیگی منسلک نہیں۔"
            />
          </div>
        </section>
      </motion.main>

      <SiteFooter />
    </div>
  )
}

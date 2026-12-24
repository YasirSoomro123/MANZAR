import { useState } from 'react'
import { ArrowRight, ArrowLeftRight, BusFront, CalendarDays, Clapperboard, MapPin, Plane, Search, TrainFront, Trophy } from 'lucide-react'
import { PK_CITIES, GROUPS } from '../../data/catalog.js'
import { MODES, todayISO, travelCitiesForMode } from '../../data/travel.js'
import { navigate } from '../../lib/router.js'
import { L, useT } from '../../lib/i18n.jsx'

const TABS = [
  { id: 'sports', label: 'Sports', ur: 'کھیل', icon: Trophy },
  { id: 'entertainment', label: 'Cinema & events', ur: 'سنیما و تقریبات', icon: Clapperboard },
  { id: 'travel', label: 'Travel', ur: 'سفر', icon: BusFront },
]

const modeIcon = { bus: BusFront, train: TrainFront, flight: Plane }
const modeUrdu = { bus: 'بس', train: 'ٹرین', flight: 'فلائٹ' }

function FieldLabel({ icon: Icon, en, ur }) {
  return (
    <span className="mb-1 flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted">
      {Icon && <Icon size={9} />} <L en={en} ur={ur} />
    </span>
  )
}

export default function BookingSearch() {
  const t = useT()
  const [tab, setTab] = useState('sports')
  const [city, setCity] = useState('Lahore')
  const [sportTopic, setSportTopic] = useState('all')
  const [eventTopic, setEventTopic] = useState('all')
  const [eventCity, setEventCity] = useState('all')

  const [mode, setMode] = useState('bus')
  const [from, setFrom] = useState('lahore')
  const [to, setTo] = useState('islamabad')
  const [date, setDate] = useState(todayISO(1))

  const travelCities = travelCitiesForMode(mode)

  const submit = (event) => {
    event.preventDefault()
    if (tab === 'sports') {
      navigate(`/explore/sports?topic=${sportTopic}&city=${encodeURIComponent(city)}`)
    } else if (tab === 'entertainment') {
      navigate(`/explore/entertainment?topic=${eventTopic}&city=${encodeURIComponent(eventCity)}`)
    } else {
      navigate(`/explore/travel?mode=${mode}&from=${from}&to=${to}&date=${date}`)
    }
  }

  const switchMode = (next) => {
    setMode(next)
    const cities = travelCitiesForMode(next)
    if (!cities.some((c) => c.id === from)) setFrom(cities[0]?.id || '')
    if (!cities.some((c) => c.id === to)) setTo(cities[1]?.id || '')
  }

  return (
    <section className="shell relative z-10 pb-8 lg:pb-12">
      <div className="card overflow-hidden shadow-premium">
        <div className="flex items-stretch border-b border-line bg-cream/50">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-[11px] font-semibold leading-tight transition-colors sm:flex-row sm:gap-1.5 sm:py-3.5 sm:text-[12px] ${
                tab === item.id ? 'bg-white text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <item.icon size={13} className={tab === item.id ? 'text-gold-2' : 'text-muted/70'} />
                {item.label}
              </span>
              {t.lang !== 'en' && (
                <span className="font-urdu text-[9px] font-medium leading-[1.6] text-inherit opacity-70 sm:text-[10px]" dir="rtl">
                  {item.ur}
                </span>
              )}
              {tab === item.id && <span className="absolute inset-x-4 top-0 h-[2px] rounded-full bg-gold" />}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="p-3.5 sm:p-4">
          {tab === 'sports' && (
            <div className="grid gap-2.5 md:grid-cols-[1fr_1fr_auto]">
              <label className="block">
                <FieldLabel icon={MapPin} en="City" ur="شہر" />
                <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                  {PK_CITIES.slice(0, 8).map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </label>
              <label className="block">
                <FieldLabel icon={Trophy} en="Match type" ur="میچ کی قسم" />
                <select value={sportTopic} onChange={(e) => setSportTopic(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                  {GROUPS[0].topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
                </select>
              </label>
              <button type="submit" className="btn btn-primary !py-3.5 md:mb-[1px] md:self-end">
                <Search size={14} className="text-gold" /> <L en="Find seats" ur="سیٹیں تلاش کریں" />
              </button>
            </div>
          )}

          {tab === 'entertainment' && (
            <div className="grid gap-2.5 md:grid-cols-[1fr_1fr_auto]">
              <label className="block">
                <FieldLabel icon={Clapperboard} en="Looking for" ur="کیا ڈھونڈ رہے ہیں" />
                <select value={eventTopic} onChange={(e) => setEventTopic(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                  {GROUPS[1].topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
                </select>
              </label>
              <label className="block">
                <FieldLabel icon={MapPin} en="City" ur="شہر" />
                <select value={eventCity} onChange={(e) => setEventCity(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2 focus:ring-4 focus:ring-gold/15">
                  <option value="all">{t('All cities', 'تمام شہر')}</option>
                  {PK_CITIES.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </label>
              <button type="submit" className="btn btn-primary !py-3.5 md:mb-[1px] md:self-end">
                <Search size={14} className="text-gold" /> <L en="Browse tickets" ur="ٹکٹیں دیکھیں" />
              </button>
            </div>
          )}

          {tab === 'travel' && (
            <div>
              <div className="mb-2.5 flex w-full gap-1 rounded-full border border-line bg-paper/60 p-1 sm:w-auto sm:max-w-[370px]">
                {MODES.map((option) => {
                  const Icon = modeIcon[option.id]
                  const active = mode === option.id
                  return (
                    <button
                      type="button"
                      key={option.id}
                      onClick={() => switchMode(option.id)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[10.5px] font-semibold transition-all ${
                        active ? 'bg-navy text-cream shadow-[0_8px_16px_-12px_rgba(0,24,72,0.7)]' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      <Icon size={12} className={active ? 'text-gold' : 'text-muted'} />
                      {option.label}
                      {t.lang !== 'en' && (
                        <span className="font-urdu text-[9px] opacity-75" dir="rtl">{modeUrdu[option.id]}</span>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="grid gap-2.5 md:grid-cols-[1fr_30px_1fr_0.9fr_auto]">
                <label className="block">
                  <span className="mb-1 block text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    <L en="From" ur="کہاں سے" />
                  </span>
                  <select value={from} onChange={(e) => setFrom(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2">
                    {travelCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <div className="hidden items-end justify-center pb-2 md:flex">
                  <button type="button" onClick={() => { setFrom(to); setTo(from) }} aria-label="Swap" className="grid h-7 w-7 place-items-center rounded-full border border-line bg-white text-muted hover:border-gold-2 hover:text-ink">
                    <ArrowLeftRight size={12} />
                  </button>
                </div>
                <label className="block">
                  <span className="mb-1 block text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted">
                    <L en="To" ur="کہاں تک" />
                  </span>
                  <select value={to} onChange={(e) => setTo(e.target.value)} className="w-full appearance-none rounded-xl border border-line bg-white px-3 py-3 text-[12px] font-medium text-ink outline-none focus:border-gold-2">
                    {travelCities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <FieldLabel icon={CalendarDays} en="Date" ur="تاریخ" />
                  <input type="date" min={todayISO(0)} value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[12px] font-medium text-ink outline-none focus:border-gold-2" />
                </label>
                <button type="submit" className="btn btn-primary !py-3.5 md:mb-[1px] md:self-end">
                  <Search size={14} className="text-gold" /> <L en="Search" ur="تلاش کریں" />
                </button>
              </div>
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 px-0.5 text-[8.5px] text-muted/70">
            <span className="flex items-center gap-1">
              <span className="h-1 w-1 rounded-full bg-sage" />
              <L en="Live demo catalog · cricket, cinema, expos and travel" ur="لائیو ڈیمو کیٹلاگ · کرکٹ، سنیما، نمائشیں اور سفر" />
            </span>
            <button type="button" onClick={() => navigate('/explore/travel')} className="flex items-center gap-1 font-semibold text-ink-soft hover:text-ink">
              <L en="All schedules" ur="تمام شیڈولز" /> <ArrowRight size={10} />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  ArrowUpRight,
  Armchair,
  Building2,
  CalendarPlus,
  Check,
  Clapperboard,
  Database,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Trash2,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import Brand from '../components/Brand.jsx'
import AccessGate from '../components/AccessGate.jsx'
import { useApp } from '../lib/store.jsx'
import { api } from '../lib/api.js'
import { navigate } from '../lib/router.js'
import { CATALOG, GROUPS, PK_CITIES, buildEventOptions } from '../data/catalog.js'
import { VENUES } from '../data/venues.js'
import { todayISO } from '../data/travel.js'
import { longDate, initials, timeLabel } from '../lib/format.js'
import { formatRs } from '../lib/seatEngine.js'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'events', label: 'Events', icon: CalendarPlus },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'venues', label: 'Venues', icon: Building2 },
  { id: 'database', label: 'Database', icon: Database },
]

const groupColor = { sports: '#2f806d', entertainment: '#b48a1a', travel: '#2059a8' }
const statusTone = {
  confirmed: 'bg-sage-soft text-sage',
  pending: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-rose/10 text-rose',
}

function seatMapPathFor(b) {
  if (b.eventId && b.venueId) return `/venue/${b.venueId}?event=${b.eventId}`
  if (b.itemId) {
    const qs = new URLSearchParams()
    if (b.tripDate) qs.set('date', b.tripDate)
    if (b.optionId && b.optionId !== 'bowl-3d') qs.set('option', b.optionId)
    return `/book/${b.itemId}${qs.toString() ? `?${qs.toString()}` : ''}`
  }
  return null
}

export default function AdminPage({ tab: initialTab = 'overview' }) {
  const { user, bookings, users, customEvents, dbStatus, dbStats, inventoryVersion, addCustomEvent, removeCustomEvent, cancelBooking, verifyBooking, logout } = useApp()
  const [tab, setTab] = useState(initialTab)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [created, setCreated] = useState(false)
  const [overviewData, setOverviewData] = useState(null)
  const [form, setForm] = useState({
    title: '',
    group: 'sports',
    topic: 'psl',
    city: 'Lahore',
    venue: '',
    date: todayISO(10),
    time: '19:00',
    price: 1500,
  })

  const loadDbOverview = useCallback(async () => {
    if (!user || user.role !== 'admin') return
    try {
      const data = await api.getAdminOverview()
      setOverviewData(data)
    } catch (err) {
      console.error('[admin overview]', err)
    }
  }, [user])

  useEffect(() => {
    loadDbOverview()
  }, [loadDbOverview, inventoryVersion, bookings.length, customEvents.length])

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed')
    const revenue = confirmed.reduce((sum, b) => sum + b.total, 0)
    const seats = confirmed.reduce((sum, b) => sum + b.seats.length, 0)
    const byGroup = { sports: 0, entertainment: 0, travel: 0 }
    confirmed.forEach((b) => {
      byGroup[b.group] = (byGroup[b.group] || 0) + b.total
    })
    return { revenue, seats, confirmed: confirmed.length, byGroup, total: bookings.length }
  }, [bookings])

  const userById = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u])), [users])

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bookings
      .filter((b) => (statusFilter === 'all' ? true : b.status === statusFilter))
      .filter((b) => {
        if (!q) return true
        const owner = userById[b.userId]
        return [b.ref, b.title, b.venue, owner?.name, owner?.email].some((value) => value?.toLowerCase().includes(q))
      })
  }, [bookings, statusFilter, search, userById])

  const events = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...customEvents, ...CATALOG]
      .filter((event) => !q || [event.title, event.venue, event.city].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => new Date(a.dateISO) - new Date(b.dateISO))
  }, [customEvents, search])

  if (!user) {
    return <AccessGate title="Admin sign-in required" body="Sign in with the admin demo account to open the console." next="/admin" />
  }
  if (user.role !== 'admin') {
    return (
      <AccessGate
        admin
        title="This console is for staff"
        body="Your account does not have admin access. Sign in as admin@manzar.pk (admin123) to explore revenue, events and bookings."
        next="/admin"
      />
    )
  }

  const maxGroup = Math.max(stats.byGroup.sports, stats.byGroup.entertainment, stats.byGroup.travel, 1)
  const groupTopics = form.group === 'sports' ? GROUPS[0].topics.slice(1) : GROUPS[1].topics.slice(1, 4)

  const submitEvent = async (event) => {
    event.preventDefault()
    if (!form.title.trim() || !form.venue.trim()) return
    const dateISO = `${form.date}T${form.time}:00+05:00`
    await addCustomEvent({
      group: form.group,
      topic: form.topic,
      title: form.title.trim(),
      subtitle: `${form.venue.trim()} · Admin listing`,
      city: form.city,
      venue: form.venue.trim(),
      address: form.city,
      dateISO,
      gates: 'Gates open 1 hour before',
      priceFrom: Number(form.price) || 1000,
      badges: ['Admin', form.group === 'sports' ? 'Match' : 'Event'],
      options: buildEventOptions({ group: form.group, topic: form.topic, price: form.price }),
      note: 'Added from the admin console and stored in SQLite.',
      art:
        form.group === 'sports'
          ? { from: '#0b3d2e', to: '#06251c', ink: '#fccc00' }
          : { from: '#3b1d55', to: '#1c0f2e', ink: '#fccc00' },
    })
    setForm((prev) => ({ ...prev, title: '', venue: '' }))
    setCreated(true)
    window.setTimeout(() => setCreated(false), 2400)
  }

  const changeGroup = (group) => {
    setForm((prev) => ({ ...prev, group, topic: group === 'sports' ? 'psl' : 'cinema' }))
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur">
        <div className="shell flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <Brand compact onClick={() => navigate('/admin')} />
            <span className="rounded-full bg-navy px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gold">Admin console</span>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] text-ink-soft">
            <span>{user.name}</span>
            <button onClick={() => { logout(); navigate('/auth') }} className="btn btn-ghost !py-2 text-[11px]">Sign out</button>
          </div>
        </div>
      </header>

      <main className="shell py-6 lg:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-gold-2">
              <ShieldCheck size={12} /> Admin console
            </div>
            <h1 className="mt-2 font-display text-[30px] leading-[1] tracking-[-0.03em] text-ink sm:text-[38px]">Operations, at a glance.</h1>
            <p className="mt-1.5 text-[11.5px] text-muted">
              Demo data for {longDate(new Date().toISOString())} · signed in as {user.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-semibold sm:flex ${dbStatus === 'live' ? 'border-sage/30 bg-sage-soft/50 text-sage' : 'border-rose/30 bg-rose/10 text-rose'}`}>
              <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${dbStatus === 'live' ? 'bg-sage' : 'bg-rose'}`} />
              {dbStatus === 'live' ? `SQLite Live · ${dbStats?.file || 'manzar.db'}` : 'DB Reconnecting'}
            </span>
            <button onClick={() => setTab('events')} className="btn btn-primary !py-2.5 text-[11.5px]">
              <Plus size={13} className="text-gold" /> New event
            </button>
          </div>
        </div>

        <div className="no-scrollbar mt-5 flex gap-1 overflow-x-auto rounded-full border border-line bg-white/60 p-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[11px] font-semibold transition-all ${
                tab === item.id ? 'bg-navy text-cream' : 'text-ink-soft hover:text-ink'
              }`}
            >
              <item.icon size={12} className={tab === item.id ? 'text-gold' : 'text-muted'} />
              {item.label}
            </button>
          ))}
        </div>

        {bookings.some((b) => b.status === 'pending') && (
          <section className="mt-4 rounded-3xl border-2 border-gold-2 bg-white p-4">
            <h2 className="text-[14px] font-bold text-ink">⏳ Payments waiting for verification ({bookings.filter((b) => b.status === 'pending').length})</h2>
            <div className="mt-3 space-y-3">
              {bookings.filter((b) => b.status === 'pending').map((b) => {
                const o = userById[b.userId]
                const rows = [
                  ['Customer', `${o?.name || '-'} · ${o?.email || '-'} · ${o?.phone || '-'}`],
                  ['Event', `${b.title} · ${b.venue}`],
                  ['When', `${new Date(b.dateISO).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' })} · ${b.timeLabel || ''}`],
                  ['Seats', `${b.seats.map((s) => s.label || s.seatLabel || s.id).join(', ')} (${b.seats.length})`],
                  ['Gate', b.meta?.gate || '-'],
                  ['Payment', `${b.payment}${b.meta?.payment?.reference ? ' · Ref ' + b.meta.payment.reference : ''} · ${formatRs(b.total)}`],
                  ['Booked at', new Date(b.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })],
                ]
                return (
                  <div key={b.ref} className="rounded-2xl border border-line bg-cream/50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <b className="text-[12px] text-ink">{b.ref}</b>
                      <div className="flex flex-wrap gap-2">
                        {seatMapPathFor(b) && (
                          <button onClick={() => navigate(seatMapPathFor(b))} className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-bold text-ink-soft hover:border-gold-2">View Seat Map</button>
                        )}
                        <button onClick={() => verifyBooking(b.ref)} className="rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-bold text-gold">Verify &amp; confirm</button>
                        <button onClick={() => cancelBooking(b.ref)} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[11px] font-bold text-ink-soft">Reject</button>
                      </div>
                    </div>
                    <dl className="mt-2 grid gap-x-4 gap-y-1 text-[11px] sm:grid-cols-[90px_1fr]">
                      {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>))}
                    </dl>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {tab === 'overview' && (
          <motion.section key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { icon: Wallet, label: 'Demo revenue', value: formatRs(stats.revenue), sub: 'confirmed bookings', tone: 'text-ink' },
                { icon: Ticket, label: 'Bookings', value: bookings.length, sub: `${stats.confirmed} confirmed`, tone: 'text-ink' },
                { icon: Armchair, label: 'Seats sold', value: stats.seats, sub: 'across every category', tone: 'text-ink' },
                { icon: Users, label: 'People', value: users.length, sub: `${customEvents.length} admin events live`, tone: 'text-ink' },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-line bg-white/80 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted">{card.label}</span>
                    <card.icon size={15} className="text-gold-2" />
                  </div>
                  <div className={`mt-2 font-display text-[27px] leading-none ${card.tone}`}>{card.value}</div>
                  <div className="mt-1 text-[8.5px] text-muted/70">{card.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.02fr_0.98fr]">
              <div className="card p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={14} className="text-navy" />
                    <h2 className="font-display text-[18px] text-ink">Revenue by category</h2>
                  </div>
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted">Confirmed only</span>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { id: 'sports', label: 'Sports', icon: Trophy },
                    { id: 'entertainment', label: 'Entertainment', icon: Clapperboard },
                    { id: 'travel', label: 'Travel', icon: Activity },
                  ].map((row) => {
                    const value = stats.byGroup[row.id] || 0
                    return (
                      <div key={row.id}>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="flex items-center gap-1.5 font-semibold text-ink-soft"><row.icon size={11} className="text-muted" /> {row.label}</span>
                          <span className="font-semibold text-ink">{formatRs(value)}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(4, (value / maxGroup) * 100)}%`, background: groupColor[row.id] }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-4 rounded-xl bg-cream/70 px-3 py-2.5 text-[8.5px] leading-4 text-muted">
                  Demo figures from local bookings only. A real console would show live settlements, refunds and reconciliation.
                </div>
              </div>

              <div className="card p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ticket size={14} className="text-navy" />
                    <h2 className="font-display text-[18px] text-ink">Latest bookings</h2>
                  </div>
                  <button onClick={() => setTab('bookings')} className="text-[9px] font-semibold text-ink-soft hover:text-ink">View all</button>
                </div>
                <div className="mt-3 space-y-2">
                  {bookings.slice(0, 4).map((booking) => (
                    <div key={booking.ref} className="flex items-center gap-2.5 rounded-xl border border-line/80 bg-white/60 px-2.5 py-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-cream text-[9px] font-bold text-ink-soft">
                        {initials(userById[booking.userId]?.name || 'NA')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[10px] font-semibold text-ink">{booking.title}</div>
                        <div className="truncate text-[8px] text-muted">{booking.ref} · {userById[booking.userId]?.name || 'Guest'}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-semibold text-ink">{formatRs(booking.total)}</div>
                        <span className={`text-[7px] font-bold uppercase ${booking.status === 'cancelled' ? 'text-rose' : 'text-sage'}`}>{booking.status}</span>
                      </div>
                    </div>
                  ))}
                  {!bookings.length && <div className="py-8 text-center text-[10px] text-muted">No bookings yet.</div>}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Open the live 3D bowl', body: 'Gaddafi Stadium, 12,086 demo seats.', action: () => navigate('/venue/gaddafi-stadium'), icon: Trophy },
                { label: 'Preview the travel desk', body: 'Bus, train and flight schedules.', action: () => navigate('/explore/travel'), icon: MapPin },
                { label: 'Check the user view', body: 'Tickets, holds and settings.', action: () => navigate('/account'), icon: Users },
              ].map((card) => (
                <button key={card.label} onClick={card.action} className="group flex items-start gap-3 rounded-2xl border border-line bg-white/70 p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-gold-2 hover:shadow-lift">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-ink-soft"><card.icon size={15} /></span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold text-ink">{card.label}</span>
                    <span className="mt-0.5 block text-[9px] text-muted">{card.body}</span>
                  </span>
                  <ArrowUpRight size={13} className="ml-auto shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:text-gold-2" />
                </button>
              ))}
            </div>
          </motion.section>
        )}

        {tab === 'bookings' && (
          <motion.section key="bookings" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-cream/60 px-3.5 py-3">
                <div className="relative flex-1 sm:max-w-[280px]">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search ref, name, venue…"
                    className="w-full rounded-full border border-line bg-white py-2 pl-8 pr-3 text-[11px] text-ink outline-none focus:border-gold-2"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-full border border-line bg-white px-3 py-2 text-[10.5px] font-medium text-ink-soft outline-none focus:border-gold-2"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending approval</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <span className="ml-auto text-[9px] text-muted">{filteredBookings.length} results</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left">
                  <thead>
                    <tr className="border-b border-line text-[8px] font-bold uppercase tracking-[0.1em] text-muted">
                      <th className="px-3.5 py-2.5">Ref</th>
                      <th className="px-3.5 py-2.5">Customer</th>
                      <th className="px-3.5 py-2.5">Booking</th>
                      <th className="px-3.5 py-2.5">When</th>
                      <th className="px-3.5 py-2.5 text-right">Seats</th>
                      <th className="px-3.5 py-2.5 text-right">Total</th>
                      <th className="px-3.5 py-2.5">Status</th>
                      <th className="px-3.5 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((booking) => {
                      const owner = userById[booking.userId]
                      return (
                        <tr key={booking.ref} className="border-b border-line/60 text-[10px] hover:bg-cream/40">
                          <td className="px-3.5 py-2.5 font-semibold text-ink">{booking.ref}</td>
                          <td className="px-3.5 py-2.5">
                            <div className="font-medium text-ink-soft">{owner?.name || 'Guest'}</div>
                            <div className="text-[8px] text-muted">{owner?.email}</div>
                          </td>
                          <td className="max-w-[220px] px-3.5 py-2.5">
                            <div className="truncate font-medium text-ink-soft">{booking.title}</div>
                            <div className="truncate text-[8px] text-muted">{booking.venue}</div>
                          </td>
                          <td className="px-3.5 py-2.5 text-muted">
                            <div>{new Date(booking.dateISO).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })}</div>
                            <div className="text-[8px]">{booking.timeLabel || timeLabel(booking.dateISO)}</div>
                          </td>
                          <td className="px-3.5 py-2.5 text-right text-ink-soft">{booking.seats.length}</td>
                          <td className="px-3.5 py-2.5 text-right font-semibold text-ink">{formatRs(booking.total)}</td>
                          <td className="px-3.5 py-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-wide ${statusTone[booking.status] || 'bg-cream text-muted'}`}>{booking.status}</span>
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {seatMapPathFor(booking) && (
                                <button onClick={() => navigate(seatMapPathFor(booking))} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-white hover:text-sage" title="Open seat map" aria-label="Open seat map"><Armchair size={12} /></button>
                              )}
                              <button onClick={() => navigate(`/tickets/${booking.ref}`)} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-white hover:text-ink" title="View ticket" aria-label="View ticket"><ExternalLink size={12} /></button>
                              {booking.status === 'pending' && (
                                <button onClick={() => verifyBooking(booking.ref)} className="rounded-full bg-navy px-2.5 py-1 text-[9px] font-bold text-gold">Verify payment</button>
                              )}
                              {booking.status !== 'cancelled' && (
                                <button
                                  onClick={() => { if (window.confirm(`Cancel ${booking.ref}?`)) cancelBooking(booking.ref) }}
                                  className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-rose/10 hover:text-rose"
                                  aria-label="Cancel booking"
                                >
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {!filteredBookings.length && (
                      <tr><td colSpan={8} className="px-3.5 py-10 text-center text-[10px] text-muted">No bookings match this filter.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'events' && (
          <motion.section key="events" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
            <form onSubmit={submitEvent} className="card p-4 lg:sticky lg:top-[84px]">
              <div className="flex items-center gap-2">
                <CalendarPlus size={15} className="text-navy" />
                <h2 className="font-display text-[18px] text-ink">Create an event</h2>
              </div>
              <p className="mt-0.5 text-[9.5px] text-muted">Publishes instantly to the catalog on this device.</p>

              <div className="mt-3 space-y-2.5">
                <label className="block">
                  <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Title</span>
                  <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. PSL Qualifier · LQ vs KK" className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-gold-2" />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Group</span>
                    <select value={form.group} onChange={(e) => changeGroup(e.target.value)} className="w-full rounded-lg border border-line bg-white px-2 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2">
                      <option value="sports">Sports</option>
                      <option value="entertainment">Entertainment</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Type</span>
                    <select value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2">
                      {groupTopics.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">City</span>
                    <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2">
                      {PK_CITIES.map((city) => <option key={city.id} value={city.name}>{city.name}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">From price</span>
                    <input type="number" min="0" step="100" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2" />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Venue</span>
                  <input value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Gaddafi Stadium" className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-gold-2" />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Date</span>
                    <input type="date" min={todayISO(0)} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2" />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted">Time</span>
                    <input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2 py-2 text-[10.5px] text-ink outline-none focus:border-gold-2" />
                  </label>
                </div>

                <button type="submit" className="btn btn-primary w-full !py-2.5 text-[11px]">
                  {created ? <><Check size={13} /> Published</> : <><Plus size={13} className="text-gold" /> Publish event</>}
                </button>
                <p className="text-[8px] leading-3.5 text-muted/70">Seat tiers are generated automatically from the price. Admin events are demo-only.</p>
              </div>
            </form>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:max-w-[260px]">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter events…" className="w-full rounded-full border border-line bg-white py-2 pl-8 pr-3 text-[11px] text-ink outline-none focus:border-gold-2" />
                </div>
                <span className="text-[9px] text-muted">{events.length} listings · {customEvents.length} admin</span>
              </div>

              <div className="mt-3 space-y-2">
                {events.map((event) => (
                  <div key={event.id} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-white/75 px-3 py-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${groupColor[event.group]}18`, color: groupColor[event.group] }}>
                      {event.group === 'sports' ? <Trophy size={13} /> : <Clapperboard size={13} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[10.5px] font-semibold text-ink">{event.title}</span>
                        {event.source === 'admin' && <span className="rounded-full bg-gold-soft px-1.5 py-0.5 text-[7px] font-bold uppercase text-[#7a5a00]">Admin</span>}
                      </div>
                      <div className="truncate text-[8.5px] text-muted">{event.venue} · {new Date(event.dateISO).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })} · {timeLabel(event.dateISO)}</div>
                    </div>
                    <span className="text-[9px] font-semibold text-ink">{formatRs(event.priceFrom)}</span>
                    {event.source === 'admin' ? (
                      <button
                        onClick={() => { if (window.confirm(`Remove “${event.title}” from the catalog?`)) removeCustomEvent(event.id) }}
                        className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-rose/10 hover:text-rose"
                        aria-label="Remove event"
                      >
                        <Trash2 size={12} />
                      </button>
                    ) : (
                      <span className="rounded-full bg-cream px-2 py-0.5 text-[7.5px] font-semibold uppercase tracking-wide text-muted">Catalog</span>
                    )}
                  </div>
                ))}
                {!events.length && <div className="card p-8 text-center text-[10px] text-muted">No events match.</div>}
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'users' && (
          <motion.section key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line bg-cream/60 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <Users size={14} className="text-navy" />
                  <h2 className="font-display text-[18px] text-ink">People on this device</h2>
                </div>
                <span className="text-[9px] text-muted">{users.length} accounts · demo only</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left">
                  <thead>
                    <tr className="border-b border-line text-[8px] font-bold uppercase tracking-[0.1em] text-muted">
                      <th className="px-3.5 py-2.5">Person</th>
                      <th className="px-3.5 py-2.5">City</th>
                      <th className="px-3.5 py-2.5">Role</th>
                      <th className="px-3.5 py-2.5 text-right">Bookings</th>
                      <th className="px-3.5 py-2.5 text-right">Spend</th>
                      <th className="px-3.5 py-2.5">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((member) => {
                      const own = bookings.filter((b) => b.userId === member.id && b.status === 'confirmed')
                      return (
                        <tr key={member.id} className="border-b border-line/60 text-[10px] hover:bg-cream/40">
                          <td className="px-3.5 py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="grid h-8 w-8 place-items-center rounded-full bg-cream text-[9px] font-bold text-ink-soft">{initials(member.name)}</span>
                              <div>
                                <div className="font-semibold text-ink">{member.name}</div>
                                <div className="text-[8px] text-muted">{member.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5 text-muted">{member.city}</td>
                          <td className="px-3.5 py-2.5">
                            <span className={`rounded-full px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-wide ${member.role === 'admin' ? 'bg-navy text-gold' : 'bg-cream text-muted'}`}>{member.role}</span>
                          </td>
                          <td className="px-3.5 py-2.5 text-right text-ink-soft">{own.length}</td>
                          <td className="px-3.5 py-2.5 text-right font-semibold text-ink">{formatRs(own.reduce((sum, b) => sum + b.total, 0))}</td>
                          <td className="px-3.5 py-2.5 text-muted">{new Date(member.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-line bg-cream/40 px-3.5 py-2.5 text-[8.5px] text-muted">
                Passwords are stored as salted SHA-256 hashes and never shown. Role changes are disabled in the demo.
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'venues' && (
          <motion.section key="venues" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {VENUES.map((venue) => (
                <div key={venue.id} className="card overflow-hidden">
                  <div className="flex items-start justify-between gap-2 p-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-muted">
                        <MapPin size={9} /> {venue.cityName}
                      </div>
                      <h3 className="mt-1 font-display text-[17px] leading-tight text-ink">{venue.name}</h3>
                      <p className="mt-0.5 text-[9px] text-muted">{venue.capacityLabel} · {venue.category}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[7.5px] font-bold uppercase tracking-wide ${venue.status === 'live' ? 'bg-sage-soft text-sage' : 'bg-cream text-muted ring-1 ring-line'}`}>
                      {venue.status === 'live' ? '3D live' : 'Soon'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line/70 bg-cream/40 px-4 py-2.5">
                    <span className="text-[8.5px] text-muted">{venue.photoNote || 'Demo venue data'}</span>
                    {venue.status === 'live' ? (
                      <button onClick={() => navigate(`/venue/${venue.id}`)} className="flex items-center gap-1 text-[9px] font-semibold text-ink-soft hover:text-ink">
                        Open bowl <ArrowUpRight size={11} />
                      </button>
                    ) : (
                      <span className="text-[8px] text-muted/60">Mapping next</span>
                    )}
                  </div>
                </div>
              ))}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/40 p-5 text-center">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-cream text-muted"><Building2 size={16} /></span>
                <div className="mt-2 text-[11px] font-semibold text-ink">Venue builder</div>
                <p className="mt-1 max-w-[220px] text-[9px] leading-4 text-muted">Gaddafi Stadium is fully mapped in 3D. More venue layouts can be added here.</p>
              </div>
            </div>
          </motion.section>
        )}
        {tab === 'database' && (
          <motion.section key="database" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-4">
            <div className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Database size={16} className="text-navy" />
                    <h2 className="font-display text-[20px] text-ink">SQLite Database (Live)</h2>
                  </div>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {overviewData?.db?.engine || dbStats?.engine || 'SQLite (WAL mode)'} · File: <code>server/data/{overviewData?.db?.file || 'manzar.db'}</code> · Size: {overviewData?.db?.sizeKB ?? dbStats?.sizeKB ?? 0} KB
                  </p>
                </div>
                <button onClick={loadDbOverview} className="btn btn-ghost !py-2 text-[10.5px]">
                  <RefreshCw size={12} /> Refresh live stats
                </button>
              </div>
              <div className="mt-4 grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
                {Object.entries(overviewData?.db?.counts || dbStats?.counts || {}).map(([table, count]) => (
                  <div key={table} className="rounded-xl border border-line bg-cream/60 px-3 py-2.5">
                    <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted">{table.replace(/_/g, ' ')}</div>
                    <div className="mt-1 font-display text-[22px] leading-none text-ink">{count}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-line bg-cream/60 px-4 py-3">
                  <h3 className="font-display text-[17px] text-ink">Recent payments table</h3>
                  <span className="text-[9px] text-muted">{overviewData?.payments?.length || 0} rows</span>
                </div>
                <div className="max-h-[340px] overflow-y-auto divide-y divide-line/60">
                  {(overviewData?.payments || []).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[10px]">
                      <div className="min-w-0">
                        <div className="font-semibold text-ink">{p.booking_ref} · {p.method}</div>
                        <div className="truncate text-[8.5px] text-muted">{p.label} {p.reference ? `· ${p.reference}` : ''}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold text-ink">{formatRs(p.amount)}</div>
                        <span className={`rounded-full px-1.5 py-0.5 text-[7px] font-bold uppercase ${p.status === 'verified' ? 'bg-sage-soft text-sage' : p.status === 'refunded' ? 'bg-rose/10 text-rose' : 'bg-amber-100 text-amber-800'}`}>
                          {p.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {!overviewData?.payments?.length && <div className="p-6 text-center text-[10px] text-muted">No payments logged yet.</div>}
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-line bg-cream/60 px-4 py-3">
                  <h3 className="font-display text-[17px] text-ink">Audit log stream</h3>
                  <span className="text-[9px] text-muted">{overviewData?.auditLogs?.length || 0} events</span>
                </div>
                <div className="max-h-[340px] overflow-y-auto divide-y divide-line/60">
                  {(overviewData?.auditLogs || []).map((log) => (
                    <div key={log.id} className="px-4 py-2.5 text-[10px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-navy">{log.action}</span>
                        <span className="text-[8px] text-muted">{new Date(log.createdAt).toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi' })}</span>
                      </div>
                      <div className="mt-0.5 text-[8.5px] text-muted">
                        {log.actorName} · {log.entityType} <code>{log.entityId}</code>
                      </div>
                    </div>
                  ))}
                  {!overviewData?.auditLogs?.length && <div className="p-6 text-center text-[10px] text-muted">No audit events yet.</div>}
                </div>
              </div>
            </div>
          </motion.section>
        )}
      </main>
    </div>
  )
}

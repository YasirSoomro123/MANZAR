import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  LogOut,
  MapPin,
  Pencil,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  TicketCheck,
  UserRound,
  Wallet,
  X,
  XCircle,
} from 'lucide-react'
import AppHeader from '../components/AppHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import AccessGate from '../components/AccessGate.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { initials, timeLabel } from '../lib/format.js'
import { formatRs } from '../lib/seatEngine.js'
import { PK_CITIES } from '../data/catalog.js'
import { L, useT } from '../lib/i18n.jsx'

const groupTint = {
  sports: 'bg-sage-soft text-sage',
  entertainment: 'bg-gold-soft text-[#7a5a00]',
  travel: 'bg-[#e3edf7] text-[#2059a8]',
}

const groupLabel = { sports: 'Sport', entertainment: 'Event', travel: 'Travel' }
const groupLabelUr = { sports: 'کھیل', entertainment: 'تقریب', travel: 'سفر' }

function DateTile({ iso, cancelled }) {
  const date = new Date(iso)
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Asia/Karachi' }).toUpperCase()
  const day = date.toLocaleDateString('en-GB', { day: '2-digit', timeZone: 'Asia/Karachi' })
  const month = date.toLocaleDateString('en-GB', { month: 'short', timeZone: 'Asia/Karachi' }).toUpperCase()
  return (
    <div className={`flex w-[54px] shrink-0 flex-col items-center rounded-xl border py-2 ${cancelled ? 'border-line bg-paper/60' : 'border-line bg-cream'}`}>
      <span className="text-[7px] font-bold tracking-[0.14em] text-muted">{weekday}</span>
      <span className={`font-display text-[21px] leading-none ${cancelled ? 'text-muted line-through' : 'text-ink'}`}>{day}</span>
      <span className="text-[7px] font-bold tracking-[0.14em] text-muted">{month}</span>
    </div>
  )
}

export default function AccountPage() {
  const t = useT()
  const { user, bookings, logout, updateProfile } = useApp()
  const [tab, setTab] = useState('upcoming')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState({ name: '', phone: '', city: 'Lahore' })

  const mine = useMemo(() => bookings.filter((b) => b.userId === user?.id), [bookings, user?.id])
  const now = Date.now()
  const upcoming = mine.filter((b) => b.status !== 'cancelled' && new Date(b.dateISO).getTime() >= now)
  const past = mine.filter((b) => b.status !== 'cancelled' && new Date(b.dateISO).getTime() < now)
  const cancelled = mine.filter((b) => b.status === 'cancelled')

  if (!user) {
    return (
      <AccessGate
        title={t('Sign in to see your tickets', 'اپنے ٹکٹ دیکھنے کے لیے سائن اِن کریں')}
        body={t(
          'Holds, e-tickets and settings live with your account. Use the demo login to look around instantly.',
          'ہولڈز، ای ٹکٹ اور سیٹنگز آپ کے اکاؤنٹ میں ہیں۔ فوراً دیکھنے کے لیے ڈیمو لاگ اِن استعمال کریں۔',
        )}
        next="/account"
      />
    )
  }

  const confirmed = mine.filter((b) => b.status === 'confirmed')
  const spent = confirmed.reduce((sum, b) => sum + b.total, 0)
  const seats = confirmed.reduce((sum, b) => sum + b.seats.length, 0)
  const lists = { upcoming, past, cancelled }
  const list = lists[tab] || upcoming

  const startEdit = () => {
    setDraft({ name: user.name, phone: user.phone || '', city: user.city || 'Lahore' })
    setEditing(true)
  }

  const save = (event) => {
    event.preventDefault()
    if (!draft.name.trim()) return
    updateProfile({ name: draft.name.trim(), phone: draft.phone, city: draft.city })
    setEditing(false)
  }

  return (
    <div className="min-h-screen">
      <AppHeader />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="shell py-6 lg:py-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              <L en="My Manzar" ur="میرا منظر" />
            </div>
            <h1 className="mt-2 font-display text-[32px] leading-[1] tracking-[-0.03em] text-ink sm:text-[40px]">
              <L en="Your tickets, one place." ur="آپ کے ٹکٹ، ایک جگہ۔" />
            </h1>
            <p className="mt-1.5 text-[12px] text-muted">
              <L
                en={`Holds, e-tickets and saved details for ${user.name.split(' ')[0]}.`}
                ur={`${user.name.split(' ')[0]} کے ہولڈز، ای ٹکٹ اور محفوظ تفصیلات۔`}
              />
            </p>
          </div>
          <button onClick={() => navigate('/explore/sports')} className="btn btn-primary !py-2.5 text-[11.5px]">
            <Sparkles size={13} className="text-gold" /> <L en="Book something new" ur="کچھ نیا بک کریں" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          {[
            { icon: CalendarCheck, label: 'Upcoming', urLabel: 'آنے والے', value: upcoming.length, sub: 'confirmed', urSub: 'تصدیق شدہ' },
            { icon: TicketCheck, label: 'Seats booked', urLabel: 'بک شدہ سیٹیں', value: seats, sub: 'all time', urSub: 'اب تک' },
            { icon: Wallet, label: 'Demo spend', urLabel: 'ڈیمو خرچ', value: formatRs(spent), sub: 'confirmed only', urSub: 'صرف تصدیق شدہ' },
            { icon: XCircle, label: 'Cancelled', urLabel: 'منسوخ', value: cancelled.length, sub: 'demo refunds', urSub: 'ڈیمو واپسی' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-white/75 px-4 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted"><L en={stat.label} ur={stat.urLabel} /></span>
                <stat.icon size={14} className="text-gold-2" />
              </div>
              <div className="mt-2 font-display text-[25px] leading-none text-ink">{stat.value}</div>
              <div className="mt-1 text-[8.5px] text-muted/70"><L en={stat.sub} ur={stat.urSub} /></div>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-start">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-1 rounded-full border border-line bg-white/60 p-1">
                {[
                  { id: 'upcoming', label: 'Upcoming', ur: 'آنے والے', count: upcoming.length },
                  { id: 'past', label: 'Past', ur: 'گزشتہ', count: past.length },
                  { id: 'cancelled', label: 'Cancelled', ur: 'منسوخ', count: cancelled.length },
                ].map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setTab(option.id)}
                    className={`rounded-full px-3.5 py-2 text-[11px] font-semibold transition-all ${
                      tab === option.id ? 'bg-navy text-cream' : 'text-ink-soft hover:text-ink'
                    }`}
                  >
                    <L en={option.label} ur={option.ur} /> <span className={`ml-0.5 text-[9px] ${tab === option.id ? 'text-gold' : 'text-muted'}`}>{option.count}</span>
                  </button>
                ))}
              </div>
              <span className="hidden text-[9px] text-muted sm:block"><L en="Newest first" ur="نئے پہلے" /></span>
            </div>

            <div className="mt-3 space-y-2.5">
              {list.map((booking) => {
                const isPast = new Date(booking.dateISO).getTime() < now
                const tint = groupTint[booking.group] || groupTint.sports
                return (
                  <article key={booking.ref} className="group overflow-hidden rounded-2xl border border-line bg-white/80 transition-all hover:border-[#d9c9ab] hover:shadow-lift">
                    <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
                      <DateTile iso={booking.dateISO} cancelled={booking.status === 'cancelled'} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-1.5 py-0.5 text-[7.5px] font-bold uppercase tracking-[0.1em] ${tint}`}>
                            <L en={groupLabel[booking.group] || 'Booking'} ur={groupLabelUr[booking.group] || 'بکنگ'} />
                          </span>
                          <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-muted/70">{booking.topic}</span>
                          <span className={`ml-auto text-[8px] font-bold uppercase tracking-[0.1em] sm:ml-2 ${booking.status === 'cancelled' ? 'text-rose' : isPast ? 'text-muted' : 'text-sage'}`}>
                            <L
                              en={booking.status === 'cancelled' ? 'Cancelled' : booking.status === 'pending' ? 'Pending' : isPast ? 'Past' : 'Confirmed'}
                              ur={booking.status === 'cancelled' ? 'منسوخ' : booking.status === 'pending' ? 'زیر التوا' : isPast ? 'گزشتہ' : 'تصدیق شدہ'}
                            />
                          </span>
                        </div>
                        <h2 className="mt-1 truncate font-display text-[17px] leading-tight text-ink">{booking.title}</h2>
                        <p className="mt-0.5 truncate text-[9.5px] text-muted">{booking.subtitle}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-muted">
                          <span className="flex items-center gap-1"><MapPin size={9} /> {booking.venue}</span>
                          <span className="flex items-center gap-1"><Clock size={9} /> {booking.timeLabel || timeLabel(booking.dateISO)}</span>
                          <span className="flex items-center gap-1"><Ticket size={9} /> <L en={`${booking.seats.length} seats`} ur={`${booking.seats.length} سیٹیں`} /></span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2.5 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
                        <div className="text-right">
                          <div className="text-[8px] font-bold uppercase tracking-[0.1em] text-muted/70"><L en="Total" ur="کل" /></div>
                          <div className="text-[13px] font-semibold text-ink">{formatRs(booking.total)}</div>
                        </div>
                        <button
                          onClick={() => navigate(`/tickets/${booking.ref}`)}
                          className="flex items-center gap-1 rounded-full bg-navy px-2.5 py-2 text-[9.5px] font-semibold text-cream hover:bg-[#00205a]"
                        >
                          <L en="Ticket" ur="ٹکٹ" /> <ArrowRight size={10} className="text-gold" />
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}

              {!list.length && (
                <div className="card flex flex-col items-center gap-2 p-10 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-cream text-muted"><Ticket size={20} /></span>
                  <div className="font-display text-[19px] text-ink">
                    <L
                      en={tab === 'upcoming' ? 'No upcoming bookings' : tab === 'cancelled' ? 'Nothing cancelled' : 'No past tickets'}
                      ur={tab === 'upcoming' ? 'کوئی آنے والی بکنگ نہیں' : tab === 'cancelled' ? 'کچھ منسوخ نہیں' : 'کوئی گزشتہ ٹکٹ نہیں'}
                    />
                  </div>
                  <p className="max-w-[280px] text-[10.5px] leading-5 text-muted">
                    <L
                      en={tab === 'upcoming' ? 'Cricket, cinema or a train ride to Islamabad — pick a seat when you are ready.' : 'Tickets you use will move here automatically.'}
                      ur={tab === 'upcoming' ? 'کرکٹ، سنیما یا اسلام آباد تک ٹرین — تیار ہوں تو سیٹ چنیں۔' : 'استعمال شدہ ٹکٹ خود بخود یہاں آ جائیں گے۔'}
                    />
                  </p>
                  <button onClick={() => navigate('/explore/travel')} className="btn btn-ghost mt-1 !py-2.5 text-[11px]">
                    <L en="Browse travel" ur="سفر دیکھیں" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-3">
            <div className="card overflow-hidden">
              <div className="relative overflow-hidden bg-navy px-4 pb-4 pt-4 text-cream">
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gold/20 blur-2xl" />
                <div className="relative flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-gold font-display text-[17px] font-semibold text-navy">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-[18px] leading-tight">{user.name}</div>
                    <div className="truncate text-[9.5px] text-cream/55">{user.email}</div>
                  </div>
                </div>
                <div className="relative mt-3 flex items-center gap-1.5 text-[8.5px] text-cream/45">
                  <ShieldCheck size={10} className="text-gold" />
                  <L
                    en={`${user.role === 'admin' ? 'Admin account' : 'Member'} · joined ${new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`}
                    ur={`${user.role === 'admin' ? 'ایڈمن اکاؤنٹ' : 'ممبر'} · شامل ${new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}`}
                  />
                </div>
              </div>

              <div className="p-4">
                {editing ? (
                  <form onSubmit={save} className="space-y-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted"><L en="Name" ur="نام" /></span>
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-gold-2" />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted"><L en="Phone" ur="فون" /></span>
                      <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-gold-2" />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[8px] font-bold uppercase tracking-[0.12em] text-muted"><L en="City" ur="شہر" /></span>
                      <select value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className="w-full rounded-lg border border-line bg-white px-2.5 py-2 text-[11px] text-ink outline-none focus:border-gold-2">
                        {PK_CITIES.map((city) => <option key={city.id} value={city.name}>{city.urdu ? `${city.name} · ${city.urdu}` : city.name}</option>)}
                      </select>
                    </label>
                    <div className="flex gap-1.5 pt-1">
                      <button type="submit" className="btn btn-primary flex-1 !py-2 text-[10.5px]"><L en="Save" ur="محفوظ کریں" /></button>
                      <button type="button" onClick={() => setEditing(false)} className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-ink" aria-label={t('Cancel edit', 'ترمیم منسوخ کریں')}><X size={13} /></button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="space-y-2 text-[10px]">
                      <div className="flex items-center gap-2 text-muted"><UserRound size={12} /> {user.name}</div>
                      <div className="flex items-center gap-2 text-muted"><MapPin size={12} /> {user.city || <L en="City not set" ur="شہر درج نہیں" />}</div>
                      <div className="flex items-center gap-2 text-muted"><CalendarDays size={12} /> {user.phone || <L en="Phone not set" ur="فون درج نہیں" />}</div>
                    </div>
                    <button onClick={startEdit} className="btn btn-ghost mt-3 w-full !py-2 text-[10.5px]">
                      <Pencil size={11} /> <L en="Edit profile" ur="پروفائل میں ترمیم" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="card p-3">
              <button onClick={() => navigate('/settings')} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-left text-[11px] font-semibold text-ink-soft hover:bg-cream">
                <Settings size={14} className="text-muted" /> <L en="Settings & theme" ur="سیٹنگز اور تھیم" />
              </button>
              {user.role === 'admin' && (
                <button onClick={() => navigate('/admin')} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-left text-[11px] font-semibold text-ink-soft hover:bg-cream">
                  <ShieldCheck size={14} className="text-muted" /> <L en="Admin console" ur="ایڈمن کنسول" />
                </button>
              )}
              <button onClick={() => { logout(); navigate('/') }} className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-left text-[11px] font-semibold text-rose hover:bg-rose/5">
                <LogOut size={14} /> <L en="Sign out" ur="سائن آؤٹ" />
              </button>
            </div>

            <div className="rounded-2xl border border-dashed border-line bg-white/40 p-3 text-[8.5px] leading-4 text-muted/80">
              <L
                en="Demo account. Bookings, refunds and spend are simulated and stored in this browser only."
                ur="ڈیمو اکاؤنٹ۔ بکنگز، واپسی اور خرچ فرضی ہیں اور صرف اسی براؤزر میں محفوظ ہیں۔"
              />
            </div>
          </aside>
        </div>
      </motion.main>

      <SiteFooter />
    </div>
  )
}

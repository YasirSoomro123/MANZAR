import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Armchair,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  Copy,
  MapPin,
  Printer,
  QrCode,
  RotateCw,
  ShieldCheck,
  Ticket,
  Wallet,
  XCircle,
} from 'lucide-react'
import AppHeader from '../components/AppHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import RouteGuide, { TravelGuide } from '../components/RouteGuide.jsx'
import AccessGate from '../components/AccessGate.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { longDate, timeLabel } from '../lib/format.js'
import { formatRs } from '../lib/seatEngine.js'
import { L, useT } from '../lib/i18n.jsx'

function hash32(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

function buildMatrix(token, size = 29) {
  const cells = []
  const inFinder = (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let on = false
      if (inFinder(x, y)) {
        const fx = x < 7 ? x : x - (size - 7)
        const fy = y < 7 ? y : y - (size - 7)
        const ring = fx === 0 || fx === 6 || fy === 0 || fy === 6
        const core = fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4
        on = ring || core
      } else {
        on = hash32(`${token}:${x}:${y}`) % 2 === 0
      }
      if (on) cells.push([x, y])
    }
  }
  return cells
}

function RotatingQR({ bookingRef }) {
  const t = useT()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const slot = Math.floor(now / 30000)
  const seconds = 30 - (Math.floor(now / 1000) % 30)
  const cells = useMemo(() => buildMatrix(`${bookingRef}:${slot}`), [bookingRef, slot])

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-2xl border border-line bg-white p-2.5 shadow-inner">
        <svg viewBox="0 0 29 29" className="h-[132px] w-[132px]" shapeRendering="crispEdges" role="img" aria-label="Rotating demo QR code">
          <rect width="29" height="29" fill="#ffffff" />
          {cells.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#001848" />
          ))}
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[8.5px] font-semibold text-muted">
        <RotateCw size={10} className="text-sage" />
        {t('Refreshes in', 'تازہ ہوگا')} <span className="tabular-nums text-ink">{seconds}s</span>
      </div>
      <div className="mt-0.5 text-[8px] text-muted/60"><L en="Demo code · changes every 30 seconds" ur="ڈیمو کوڈ · ہر 30 سیکنڈ میں بدلتا ہے" /></div>
    </div>
  )
}

function Barcode({ seed }) {
  const bars = useMemo(() => {
    return Array.from({ length: 64 }, (_, i) => (hash32(`${seed}:${i}`) % 5) + 1)
  }, [seed])
  return (
    <div className="-mb-1 flex h-10 items-end justify-center gap-[2px]" aria-hidden="true">
      {bars.map((w, i) => (
        <span key={i} style={{ width: w, height: i % 3 === 0 ? 34 : 26 }} className="rounded-[1px] bg-navy/80" />
      ))}
    </div>
  )
}

export default function TicketPage({ ref: bookingRef }) {
  const t = useT()
  const { user, bookings, users, cancelBooking } = useApp()
  const [copied, setCopied] = useState(false)

  const booking = bookings.find((b) => b.ref === bookingRef)
  const owner = booking ? users.find((u) => u.id === booking.userId) : null
  const isCancelled = booking?.status === 'cancelled'
  const isPast = booking ? new Date(booking.dateISO).getTime() < Date.now() : false

  if (!user) {
    return (
      <AccessGate
        title={t('Sign in to open this ticket', 'اس ٹکٹ کو کھولنے کے لیے سائن اِن کریں')}
        body={t(
          'Tickets are tied to your account. Sign in to view the rotating QR, gate and arrival slot.',
          'ٹکٹیں آپ کے اکاؤنٹ سے منسلک ہیں۔ گھومتا QR، گیٹ اور آمد کا وقت دیکھنے کے لیے سائن اِن کریں۔',
        )}
        next={`/tickets/${bookingRef}`}
      />
    )
  }

  if (!booking) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <main className="shell grid min-h-[60vh] place-items-center py-12">
          <div className="card max-w-md p-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-cream text-muted"><Ticket size={20} /></span>
            <h1 className="mt-3 font-display text-[24px] text-ink"><L en="Ticket not found" ur="ٹکٹ نہیں ملا" /></h1>
            <p className="mt-1 text-[11.5px] leading-5 text-muted">
              <L en="We could not find" ur="ہمیں یہ ٹکٹ اس ڈیوائس پر نہیں ملا:" />{' '}
              <span className="font-semibold text-ink-soft">{bookingRef}</span>{' '}
              <L en="on this device. Tickets live in the browser that created them." ur="ٹکٹیں اسی براؤزر میں رہتی ہیں جس نے انہیں بنایا۔" />
            </p>
            <button onClick={() => navigate('/account')} className="btn btn-primary mt-5 w-full">
              <L en="Go to My tickets" ur="مائی ٹکٹس پر جائیں" />
            </button>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  const allowed = booking.userId === user.id || user.role === 'admin'
  if (!allowed) {
    return (
      <AccessGate
        title={t('This ticket belongs to someone else', 'یہ ٹکٹ کسی اور کا ہے')}
        body={t(
          'Switch to the account that made this booking to open its QR and gate details.',
          'اس بکنگ والے اکاؤنٹ میں جا کر اس کا QR اور گیٹ تفصیل دیکھیں۔',
        )}
        next={`/tickets/${bookingRef}`}
        admin
      />
    )
  }

  const payment = booking.meta?.payment || null
  const paymentLabel = payment?.label || booking.payment || t('Demo payment', 'ڈیمو ادائیگی')
  const paymentRef = payment?.reference || ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(booking.ref)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const cancel = () => {
    if (isCancelled) return
    if (Date.now() - new Date(booking.createdAt).getTime() > 30 * 60 * 1000) {
      window.alert('30 minute guzar chuke hain: ab cancel / refund nahi ho sakta.')
      return
    }
    const ok = window.confirm(t(`Cancel ${booking.ref} and demo-refund ${formatRs(booking.total)}?`, `${booking.ref} منسوخ کریں اور ${formatRs(booking.total)} ڈیمو واپس کریں؟`))
    if (ok) cancelBooking(booking.ref)
  }

  return (
    <div className="min-h-screen">
      <AppHeader active={booking.group} />

      <motion.main initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="shell max-w-[980px] py-6 lg:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={() => navigate('/account')} className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted hover:text-ink">
            <ArrowLeft size={11} /> <L en="My tickets" ur="میرے ٹکٹ" />
          </button>
          <div className="flex items-center gap-2">
            <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] ${isCancelled ? 'bg-rose/10 text-rose' : isPast ? 'bg-cream text-muted ring-1 ring-line' : 'bg-sage-soft text-sage'}`}>
              {isCancelled ? <XCircle size={10} /> : isPast ? <Clock size={10} /> : <Check size={10} />}
              <L
                en={isCancelled ? 'Cancelled' : booking.status === 'pending' ? 'Pending' : isPast ? 'Past event' : 'Confirmed'}
                ur={isCancelled ? 'منسوخ' : booking.status === 'pending' ? 'زیر التوا' : isPast ? 'گزشتہ تقریب' : 'تصدیق شدہ'}
              />
            </span>
            <span className="text-[10px] text-muted"><L en="Ref" ur="حوالہ" /> <span className="font-semibold text-ink">{booking.ref}</span></span>
          </div>
        </div>

        {booking.status === 'pending' && (
          <p className="my-3 rounded-2xl border border-line bg-cream p-3 text-[12px] font-bold text-ink">⏳ Pending: admin payment verify karega, phir ticket confirm hogi.</p>
        )}
        {booking.status === 'confirmed' && (booking.group === 'travel' || /^(Coach|Boarding|Check-in)/.test(booking.meta?.gate || '') ? <TravelGuide booking={booking} /> : <RouteGuide booking={booking} />)}
        {booking.status === 'confirmed' && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-sage/25 bg-sage-soft/50 px-3.5 py-2.5 text-[10.5px] text-sage">
            <CheckCheck size={14} className="shrink-0" />
            <L
              en="Booking confirmed. Your rotating QR is live below — show it at the gate."
              ur="بکنگ تصدیق ہو گئی۔ آپ کا گھومتا QR نیچے ہے — گیٹ پر دکھائیں۔"
            />
            {booking.userId !== user.id && (
              <span className="ml-auto rounded-full bg-white/70 px-2 py-0.5 text-[8px] font-bold uppercase text-muted">
                <L en={`Admin view · ${owner?.name}`} ur={`ایڈمن ویو · ${owner?.name}`} />
              </span>
            )}
          </div>
        )}
        {isCancelled && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl border border-rose/20 bg-rose/5 px-3.5 py-2.5 text-[10.5px] text-rose">
            <XCircle size={14} className="shrink-0" />
            <L
              en="Cancelled. Any demo amount would have been refunded to the original method."
              ur="منسوخ۔ کوئی بھی ڈیمو رقم اصل طریقے پر واپس کر دی جاتی۔"
            />
          </div>
        )}

        <div className="relative mt-4 overflow-hidden rounded-[26px] border border-line bg-white shadow-premium">
          <div className="relative overflow-hidden bg-navy px-5 pb-5 pt-4 text-cream sm:px-7 sm:pb-6 sm:pt-5">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-sage/20 blur-3xl" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.22em] text-gold">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" /> <L en="Manzar e-ticket" ur="منظر ای ٹکٹ" />
                </div>
                <h1 className="mt-2 max-w-[22ch] font-display text-[26px] leading-[1.02] text-cream sm:text-[32px]">{booking.title}</h1>
                <p className="mt-1 text-[10.5px] text-cream/60">{booking.subtitle}</p>
              </div>
              <div className="hidden text-right sm:block">
                <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-cream/35"><L en="Reference" ur="حوالہ" /></div>
                <div className="mt-1 font-display text-[16px] tracking-[0.06em] text-gold">{booking.ref}</div>
                <div className="mt-1 text-[8.5px] text-cream/40">
                  <L en={`Issued ${new Date(booking.createdAt).toLocaleDateString('en-GB')}`} ur={`جاری ${new Date(booking.createdAt).toLocaleDateString('en-GB')}`} />
                </div>
              </div>
            </div>

            <div className="relative mt-4 grid gap-2 border-t border-white/10 pt-3 text-[10px] sm:grid-cols-3">
              <div className="flex items-center gap-1.5">
                <CalendarDays size={12} className="text-gold" /> {longDate(booking.dateISO)}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock size={12} className="text-gold" /> {booking.timeLabel || timeLabel(booking.dateISO)}
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin size={12} className="text-gold" /> {booking.venue}
              </div>
            </div>
          </div>

          <div className="relative flex items-center gap-2 border-y border-dashed border-line bg-cream/70 px-5 py-3 sm:px-7">
            <span className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-line bg-paper" />
            <span className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border border-line bg-paper" />
            <div className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1.5 text-[10px]">
              <span className="flex items-center gap-1.5 text-ink-soft">
                <Armchair size={12} className="text-sage" />
                <span className="font-semibold text-ink">{booking.seats.map((s) => s.label).join(' · ')}</span>
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <Ticket size={11} className="text-gold-2" />
                <L
                  en={`${booking.seats.length} ${booking.seats.length === 1 ? 'seat' : 'seats'}`}
                  ur={`${booking.seats.length} سیٹیں`}
                />
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <ShieldCheck size={11} className="text-gold-2" /> {booking.meta?.gate || t('Gate A', 'گیٹ اے')}
              </span>
            </div>
            <div className="text-right">
              <div className="text-[7.5px] font-bold uppercase tracking-[0.14em] text-muted"><L en="Paid" ur="ادا شدہ" /></div>
              <div className="font-display text-[17px] font-semibold text-ink">{formatRs(booking.total)}</div>
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-[1fr_190px] sm:p-7">
            <div className="space-y-3">
              <div>
                <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-muted"><L en="Tickets" ur="ٹکٹس" /></div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {booking.seats.map((seat) => (
                    <span key={seat.label} className="rounded-lg border border-line bg-cream px-2.5 py-1.5 text-[9.5px] font-semibold text-ink-soft">
                      {seat.label}
                      <span className="ml-1 text-[8px] font-normal text-muted">{seat.type}</span>
                    </span>
                  ))}
                </div>
              </div>

              {booking.from && (
                <div className="rounded-xl border border-line bg-white/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-[0.1em] text-muted"><L en="From" ur="کہاں سے" /></div>
                      <div className="text-[12px] font-semibold text-ink">{booking.from}</div>
                      <div className="text-[8.5px] text-muted">{booking.venue}</div>
                    </div>
                    <ArrowRight size={14} className="text-gold-2" />
                    <div className="text-right">
                      <div className="text-[8px] font-bold uppercase tracking-[0.1em] text-muted"><L en="To" ur="کہاں تک" /></div>
                      <div className="text-[12px] font-semibold text-ink">{booking.to}</div>
                      <div className="text-[8.5px] text-muted">{booking.meta?.arrival || ''}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-line px-3 py-2">
                  <div className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-muted"><L en="Gate / boarding" ur="گیٹ / بورڈنگ" /></div>
                  <div className="mt-0.5 text-[10px] font-semibold leading-4 text-ink-soft">{booking.meta?.gate || t('Gate A · Main entrance', 'گیٹ اے · مرکزی دروازہ')}</div>
                </div>
                <div className="rounded-xl border border-line px-3 py-2">
                  <div className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-muted"><L en="Arrival slot" ur="آمد کا وقت" /></div>
                  <div className="mt-0.5 text-[10px] font-semibold leading-4 text-ink-soft">{booking.meta?.arrival || t('Arrive 30 minutes early', '30 منٹ پہلے پہنچیں')}</div>
                </div>
              </div>

              <div className="flex items-start gap-2 text-[9px] text-muted">
                <Wallet size={11} className="mt-0.5 shrink-0 text-gold-2" />
                <div className="min-w-0">
                  <div className="font-medium text-ink-soft">
                    <L en={`Paid with ${paymentLabel}`} ur={`${paymentLabel} سے ادائیگی`} />
                  </div>
                  <div className="mt-0.5 text-[8px] leading-3.5 text-muted/75">
                    {paymentRef && (
                      <>
                        <span className="font-semibold tracking-[0.04em] text-ink-soft">{paymentRef}</span>
                        <span className="mx-1 text-muted/50">·</span>
                      </>
                    )}
                    <L
                      en={payment ? 'demo rail · only the masked reference is saved' : 'demo rail · no card or wallet details stored'}
                      ur={payment ? 'ڈیمو ریل · صرف ماسک شدہ حوالہ محفوظ ہے' : 'ڈیمو ریل · کوئی کارڈ یا والٹ تفصیل محفوظ نہیں'}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-cream/50 p-3">
              {isCancelled ? (
                <div className="flex flex-col items-center py-6 text-center">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-rose/10 text-rose"><XCircle size={26} /></span>
                  <div className="mt-2 font-display text-[16px] text-ink"><L en="Ticket void" ur="ٹکٹ منسوخ" /></div>
                  <div className="mt-0.5 text-[9px] text-muted"><L en="This reference can no longer be scanned." ur="یہ حوالہ اب اسکین نہیں ہو سکتا۔" /></div>
                </div>
              ) : (
                <RotatingQR bookingRef={booking.ref} />
              )}
              <div className="mt-3 w-full border-t border-line/80 pt-2">
                <Barcode seed={booking.ref} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/40 px-5 py-3 sm:px-7">
            <div className="text-[8.5px] leading-4 text-muted/70">
              <L
                en={`One scan per reference · ${booking.seats.length} ${booking.seats.length === 1 ? 'entry' : 'entries'} · Manzar demo ticket`}
                ur={`فی حوالہ ایک اسکین · ${booking.seats.length} اندراج · منظر ڈیمو ٹکٹ`}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => window.print()} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[9.5px] font-semibold text-ink-soft hover:border-gold-2">
                <Printer size={11} /> <L en="Print" ur="پرنٹ" />
              </button>
              <button onClick={copy} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-[9.5px] font-semibold text-ink-soft hover:border-gold-2">
                {copied ? <Check size={11} className="text-sage" /> : <Copy size={11} />} <L en={copied ? 'Copied' : 'Copy ref'} ur={copied ? 'کاپی ہو گیا' : 'حوالہ کاپی کریں'} />
              </button>
              {!isCancelled && (
                <button onClick={cancel} className="flex items-center gap-1.5 rounded-full border border-rose/25 bg-white px-3 py-2 text-[9.5px] font-semibold text-rose hover:bg-rose/5">
                  <XCircle size={11} /> <L en="Cancel" ur="منسوخ کریں" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-start gap-1.5 text-[9px] leading-4 text-muted">
            <QrCode size={11} className="mt-0.5 shrink-0 text-gold-2" />
            <L
              en="The QR is a demo pattern, not a scannable payment code. Gate and arrival details are simulated."
              ur="یہ QR ایک ڈیمو نقشہ ہے، کوئی اسکین ہونے والا ادائیگی کوڈ نہیں۔ گیٹ اور آمد کی تفصیل فرضی ہے۔"
            />
          </p>
          <button onClick={() => {
            if (booking.eventId && booking.venueId) {
              navigate(`/venue/${booking.venueId}?event=${booking.eventId}`)
            } else if (booking.itemId) {
              const qs = new URLSearchParams()
              if (booking.tripDate) qs.set('date', booking.tripDate)
              if (booking.optionId && booking.optionId !== 'bowl-3d') qs.set('option', booking.optionId)
              navigate(`/book/${booking.itemId}${qs.toString() ? `?${qs.toString()}` : ''}`)
            } else {
              navigate('/explore/sports')
            }
          }} className="flex items-center gap-1.5 text-[10px] font-semibold text-navy hover:text-gold-2">
            <Armchair size={12} className="text-sage" /> <L en="Open seat map" ur="سیٹ نقشہ دیکھیں" /> <ArrowRight size={12} className="text-gold-2" />
          </button>
        </div>
      </motion.main>

      <SiteFooter />
    </div>
  )
}

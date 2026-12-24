import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BusFront,
  Cuboid,
  Eye,
  CalendarDays,
  Check,
  Clock,
  CreditCard,
  Info,
  Lock,
  MapPin,
  Plane,
  QrCode,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Ticket,
  Timer,
  TrainFront,
  X,
  Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import { markSeatGenders } from '../lib/seatGender.js'
import SeatPicker from '../components/SeatPicker.jsx'
import SeatViewPanel from '../components/seatview/SeatViewPanel.jsx'
import AccessGate from '../components/AccessGate.jsx'
import { useApp } from '../lib/store.jsx'
import { navigate } from '../lib/router.js'
import { resolveBookable, backToGroup } from '../lib/bookable.js'
import { buildSeatMap } from '../lib/seatMap.js'
import {
  HOLD_DURATION_MS,
  applyGridInventory,
  clearBowlDraft,
  fetchSeatAvailability,
  holdSeatsServer,
  readBowlDraft,
  releaseHoldsServer,
  useInventoryVersion,
} from '../lib/inventory.js'
import { assignBowlSeatForGrid } from '../lib/routePath.js'
import { timeLabel } from '../lib/format.js'
import { formatRs } from '../lib/seatEngine.js'
import {
  TEST_CARDS,
  formatCardNumber,
  formatExpiry,
  formatWalletInput,
  isDeclineTest,
  makeReceiptRef,
  validatePayment,
} from '../lib/payments.js'
import { L, useT } from '../lib/i18n.jsx'

const modeIcon = { bus: BusFront, train: TrainFront, flight: Plane }
const PAYMENT_METHODS = [
  { id: 'JazzCash', icon: Smartphone, note: 'Mobile wallet', urNote: 'موبائل والٹ' },
  { id: 'Easypaisa', icon: Smartphone, note: 'Mobile wallet', urNote: 'موبائل والٹ' },
  { id: 'Raast', icon: Zap, note: 'Instant transfer', urNote: 'فوری منتقلی' },
  { id: 'Card', icon: CreditCard, note: 'Debit / credit', urNote: 'ڈیبٹ / کریڈٹ' },
]
const groupUrdu = { sports: 'کھیل', entertainment: 'تقریبات', travel: 'سفر' }

function mmss(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function SummaryFact({ icon: Icon, label, urLabel, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon size={12} className="mt-0.5 shrink-0 text-gold-2" />
      <div className="min-w-0">
        <div className="text-[8px] font-bold uppercase tracking-[0.1em] text-muted/70">
          <L en={label} ur={urLabel} />
        </div>
        <div className="truncate text-[10.5px] font-medium text-ink-soft">{value}</div>
      </div>
    </div>
  )
}

function PayField({ label, value, onChange, placeholder, error, inputMode, autoComplete, maxLength, disabled = false }) {
  return (
    <label className="block">
      <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted">{label}</span>
      <input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        disabled={disabled}
        dir="ltr"
        className={`mt-1 w-full rounded-xl border bg-white/85 px-2.5 py-2.5 text-left text-[11px] text-ink outline-none transition-all placeholder:text-muted/45 focus:border-gold-2 focus:bg-white focus:ring-4 focus:ring-gold/15 disabled:opacity-60 ${
          error ? 'border-rose/50' : 'border-line'
        }`}
      />
      {error && (
        <span className="mt-1 flex items-start gap-1 text-[8.5px] leading-3.5 text-rose">
          <Info size={9} className="mt-0.5 shrink-0" />
          <L en={error.en} ur={error.ur} />
        </span>
      )}
    </label>
  )
}

function formatCnic(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 13)
  if (digits.length <= 5) return digits
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`
}

function formatAttendeePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 4) return digits
  return `${digits.slice(0, 4)}-${digits.slice(4)}`
}

function validateAttendees(seats, attendees) {
  const errors = {}
  let ok = true
  for (const seat of seats) {
    const entry = attendees[seat.id] || {}
    const seatErrors = {}
    if (!entry.name || entry.name.trim().length < 2) {
      seatErrors.name = { en: 'Enter full name', ur: 'پورا نام درج کریں' }
      ok = false
    }
    if (!entry.gender) {
      seatErrors.gender = { en: 'Select gender', ur: 'جنس منتخب کریں' }
      ok = false
    }
    const cnicDigits = String(entry.cnic || '').replace(/\D/g, '')
    if (cnicDigits.length !== 13) {
      seatErrors.cnic = { en: 'Enter 13-digit CNIC', ur: '13 ہندسوں کا شناختی کارڈ درج کریں' }
      ok = false
    }
    const phoneDigits = String(entry.phone || '').replace(/\D/g, '')
    if (phoneDigits.length < 10) {
      seatErrors.phone = { en: 'Enter valid mobile number', ur: 'درست موبائل نمبر درج کریں' }
      ok = false
    }
    const ageNum = Number(entry.age)
    if (!entry.age || !Number.isFinite(ageNum) || ageNum < 1 || ageNum > 120) {
      seatErrors.age = { en: 'Enter valid age (1-120)', ur: 'درست عمر درج کریں (1-120)' }
      ok = false
    }
    if (Object.keys(seatErrors).length) {
      errors[seat.id] = seatErrors
    }
  }
  return { ok, errors }
}

export default function BookingPage({ itemId, query = {} }) {
  const t = useT()
  const { user, bookings, customEvents, saveBooking, dbStatus } = useApp()
  const inventoryVersion = useInventoryVersion()
  const item = useMemo(
    () => resolveBookable(itemId, { date: query.date, customEvents }),
    [itemId, query.date, customEvents],
  )
  const tripDate = useMemo(
    () => query.date || item?.day || (item?.dateISO ? String(item.dateISO).slice(0, 10) : ''),
    [query.date, item],
  )

  const [bowlDraft, setBowlDraft] = useState(() =>
    item?.eventId ? readBowlDraft(item.eventId) : null,
  )
  const usingBowlDraft = Boolean(
    bowlDraft &&
      item?.eventId &&
      bowlDraft.eventId === item.eventId &&
      Array.isArray(bowlDraft.seats) &&
      bowlDraft.seats.length > 0,
  )

  const [optionId, setOptionId] = useState(query.option || item?.options?.[0]?.id)
  const [selectedIds, setSelectedIds] = useState(() =>
    usingBowlDraft ? bowlDraft.seats.map((s) => s.id) : [],
  )
  const [step, setStep] = useState('select')
  const [holdEndsAt, setHoldEndsAt] = useState(null)
  const [now, setNow] = useState(Date.now())
  const [method, setMethod] = useState('JazzCash')
  const [paying, setPaying] = useState(false)
  const [form, setForm] = useState({ number: '', name: '', expiry: '', cvv: '', wallet: '' })
  const [payErrors, setPayErrors] = useState({})
  const [attendees, setAttendees] = useState({})
  const [attendeeErrors, setAttendeeErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [expired, setExpired] = useState(false)
  const [conflictError, setConflictError] = useState(null)
  const [limitHit, setLimitHit] = useState(false)
  const [view3d, setView3d] = useState({ mode: 'overview', seatId: null, key: 0 })
  const [dbAvailability, setDbAvailability] = useState(null)
  const summaryRef = useRef(null)
  const seatViewRef = useRef(null)
  const activeHoldRef = useRef(null)

  const option = item?.options?.find((o) => o.id === optionId) || item?.options?.[0]
  const baseMap = useMemo(() => (item && option ? buildSeatMap(option, item.id) : null), [item, option])

  // Real-time SQLite DB availability fetch whenever item, option, date, or SSE inventoryVersion changes.
  useEffect(() => {
    if (!item || !option || usingBowlDraft) return undefined
    let active = true
    ;(async () => {
      try {
        const data = await fetchSeatAvailability({
          mode: 'grid',
          itemId: item.id,
          optionId: option.id,
          tripDate,
        })
        if (active) setDbAvailability(data)
      } catch (err) {
        console.error('[availability fetch failed]', err)
      }
    })()
    return () => { active = false }
  }, [item, option, tripDate, usingBowlDraft, inventoryVersion, bookings])

  const baseWithInventory = useMemo(() => {
    if (!baseMap || !item || !option) return baseMap
    return applyGridInventory(baseMap, dbAvailability)
  }, [baseMap, item, option, dbAvailability])
  const map = useMemo(() => {
    if (!baseWithInventory || !item || !option) return baseWithInventory
    return markSeatGenders(baseWithInventory, bookings, item.id, option.id, dbAvailability?.genderBySeatId)
  }, [baseWithInventory, bookings, item, option, dbAvailability])
  const lookup = useMemo(() => {
    const table = {}
    map?.seats.forEach((seat) => {
      table[seat.id] = seat
    })
    return table
  }, [map])
  const selectedSeats = usingBowlDraft
    ? bowlDraft.seats
    : selectedIds.map((id) => lookup[id]).filter(Boolean)
  const total = selectedSeats.reduce((sum, seat) => sum + seat.price, 0)

  const changeView = useCallback((patch) => {
    setView3d((prev) => ({ ...prev, ...patch, key: prev.key + 1 }))
  }, [])

  const openSeatView = useCallback((seatId) => {
    setView3d((prev) => ({ mode: 'eye', seatId, key: prev.key + 1 }))
    window.setTimeout(() => seatViewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }, [])

  useEffect(() => {
    setView3d((prev) => ({ mode: 'overview', seatId: null, key: prev.key + 1 }))
  }, [optionId])

  const nextPath = `/book/${itemId}${query.date ? `?date=${query.date}` : ''}`

  useEffect(() => {
    if (step !== 'pay' || !holdEndsAt) return undefined
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [step, holdEndsAt])

  useEffect(() => {
    if (step === 'pay' && holdEndsAt && now >= holdEndsAt) {
      if (activeHoldRef.current) {
        releaseHoldsServer(activeHoldRef.current)
        activeHoldRef.current = null
      }
      setStep('select')
      setHoldEndsAt(null)
      if (!usingBowlDraft) setSelectedIds([])
      setExpired(true)
    }
  }, [now, holdEndsAt, step, usingBowlDraft])

  // Drop seats if another tab/user books, submits payment, or holds them in the DB while we are choosing.
  useEffect(() => {
    if (step !== 'select' || usingBowlDraft || !map || !selectedIds.length) return
    const taken = selectedIds.filter((id) => {
      const seat = lookup[id]
      return seat && (seat.status === 'sold' || seat.status === 'pending' || seat.status === 'held')
    })
    if (taken.length) {
      setSelectedIds((prev) => prev.filter((id) => !taken.includes(id)))
      setConflictError({
        en: `${taken.join(', ')} was just booked or held in another session. Please pick another seat.`,
        ur: `${taken.join(', ')} ابھی کسی اور سیشن میں بک یا ہولڈ ہو گئی ہے۔ براہِ کرم دوسری سیٹ چنیں۔`,
      })
    }
  }, [step, usingBowlDraft, map, lookup, selectedIds])

  useEffect(() => {
    if (!limitHit) return undefined
    const id = window.setTimeout(() => setLimitHit(false), 2600)
    return () => window.clearTimeout(id)
  }, [limitHit])

  if (!user) {
    return (
      <AccessGate
        active={item?.group || ''}
        title={t('Sign in to pick seats', 'سیٹیں چننے کے لیے سائن اِن کریں')}
        body={t(
          'Your seat hold and e-ticket need an account. Sign in with the demo account or create one in seconds — nothing leaves this device.',
          'سیٹ ہولڈ اور ای ٹکٹ کے لیے اکاؤنٹ ضروری ہے۔ ڈیمو اکاؤنٹ سے سائن اِن کریں یا سیکنڈوں میں نیا بنائیں — کچھ بھی اس ڈیوائس سے باہر نہیں جاتا۔',
        )}
        next={nextPath}
      />
    )
  }

  if (!item) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <main className="shell grid min-h-[60vh] place-items-center py-12">
          <div className="card max-w-md p-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-cream text-muted"><Ticket size={20} /></span>
            <h1 className="mt-3 font-display text-[24px] text-ink">
              <L en="This listing moved" ur="یہ لسٹنگ منتقل ہو گئی" />
            </h1>
            <p className="mt-1 text-[11.5px] leading-5 text-muted">
              <L en="The event or trip could not be found. Try the category page again." ur="تقریب یا سفر نہیں ملا۔ دوبارہ کیٹیگری صفحہ آزمائیں۔" />
            </p>
            <button onClick={() => navigate('/explore/sports')} className="btn btn-primary mt-5 w-full">
              <L en="Browse events" ur="تقریبات دیکھیں" />
            </button>
          </div>
        </main>
        <SiteFooter />
      </div>
    )
  }

  if (!option) return null

  const ModeIcon = modeIcon[item.mode] || (item.group === 'entertainment' ? Ticket : Armchair)
  const when = item.mode ? item.departure : timeLabel(item.dateISO)
  const remaining = holdEndsAt ? Math.max(0, Math.ceil((holdEndsAt - now) / 1000)) : 0

  const toggleSeat = (seat) => {
    if (seat.status === 'sold' || seat.status === 'pending' || seat.status === 'held' || step !== 'select') return
    setExpired(false)
    setConflictError(null)
    if (usingBowlDraft) {
      clearBowlDraft()
      setBowlDraft(null)
      setSelectedIds([seat.id])
      return
    }
    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) return prev.filter((id) => id !== seat.id)
      if (prev.length >= 6) {
        setLimitHit(true)
        return prev
      }
      return [...prev, seat.id]
    })
  }

  const chooseOption = (id) => {
    if (step !== 'select') return
    if (usingBowlDraft) {
      clearBowlDraft()
      setBowlDraft(null)
    }
    setOptionId(id)
    setSelectedIds([])
    setExpired(false)
    setConflictError(null)
  }

  const clearBowlSeats = () => {
    if (step !== 'select') return
    clearBowlDraft()
    setBowlDraft(null)
    setSelectedIds([])
    setConflictError(null)
  }

  const startHold = async () => {
    if (!selectedSeats.length) return
    const ids = selectedSeats.map((s) => s.id)
    const holdPayload = {
      mode: usingBowlDraft ? 'bowl' : 'grid',
      itemId: item.id,
      optionId: option.id,
      tripDate,
      eventId: bowlDraft?.eventId || item.eventId || '',
      seatIds: ids,
      durationMs: HOLD_DURATION_MS,
    }
    try {
      const res = await holdSeatsServer(holdPayload)
      activeHoldRef.current = holdPayload
      setNow(Date.now())
      setHoldEndsAt(res.expiresAt)
      setStep('pay')
      setExpired(false)
      setConflictError(null)
      window.setTimeout(() => {
        if (window.matchMedia('(max-width: 1023px)').matches) {
          summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 80)
    } catch (err) {
      const soldConflicts = err?.data?.soldConflicts || []
      const holdConflicts = err?.data?.holdConflicts || []
      const blocked = new Set([...soldConflicts, ...holdConflicts])
      if (blocked.size) {
        if (usingBowlDraft) {
          const nextSeats = bowlDraft.seats.filter((s) => !blocked.has(s.id))
          setBowlDraft(nextSeats.length ? { ...bowlDraft, seats: nextSeats } : null)
          if (!nextSeats.length) clearBowlDraft()
          setSelectedIds(nextSeats.map((s) => s.id))
        } else {
          setSelectedIds((prev) => prev.filter((id) => !blocked.has(id)))
        }
      }
      setConflictError({
        en: soldConflicts.length > 0
          ? 'One or more selected seats were just booked in the database. Please pick available seats.'
          : holdConflicts.length > 0
            ? 'One or more selected seats are currently on hold in another session.'
            : err?.message || 'Could not hold seats. Check database connection.',
        ur: soldConflicts.length > 0
          ? 'منتخب سیٹوں میں سے ایک یا زیادہ ابھی ڈیٹا بیس میں بک ہو چکی ہیں۔ براہِ کرم دستیاب سیٹیں چنیں۔'
          : 'منتخب سیٹوں میں سے ایک یا زیادہ اس وقت کسی اور سیشن میں ہولڈ پر ہیں۔',
      })
    }
  }

  const backToSeats = () => {
    if (activeHoldRef.current) {
      releaseHoldsServer(activeHoldRef.current)
      activeHoldRef.current = null
    }
    setStep('select')
    setHoldEndsAt(null)
    setPayErrors({})
    setFailure(null)
  }

  const chooseMethod = (id) => {
    if (paying || id === method) return
    setMethod(id)
    setPayErrors({})
    setFailure(null)
    setForm((prev) => ({ ...prev, wallet: '' }))
  }

  const setField = (key) => (event) => {
    const raw = event.target.value
    const next =
      key === 'number'
        ? formatCardNumber(raw)
        : key === 'expiry'
          ? formatExpiry(raw)
          : key === 'cvv'
            ? raw.replace(/\D/g, '').slice(0, 4)
            : key === 'wallet'
              ? formatWalletInput(method, raw)
              : raw.slice(0, 40)
    setForm((prev) => ({ ...prev, [key]: next }))
    setPayErrors((prev) => ({ ...prev, [key]: undefined }))
    setFailure(null)
  }

  const fillTestCard = (kind) => {
    if (paying) return
    setMethod('Card')
    setPayErrors({})
    setFailure(null)
    setForm((prev) => ({
      ...prev,
      number: formatCardNumber(TEST_CARDS[kind]),
      name: prev.name || user?.name || 'Demo User',
      expiry: '12/29',
      cvv: '123',
    }))
  }

  const setAttendeeField = (seatId, key, raw) => {
    const next =
      key === 'cnic'
        ? formatCnic(raw)
        : key === 'phone'
          ? formatAttendeePhone(raw)
          : key === 'age'
            ? String(raw || '').replace(/\D/g, '').slice(0, 3)
            : String(raw || '').slice(0, 60)
    setAttendees((prev) => ({
      ...prev,
      [seatId]: { ...(prev[seatId] || {}), [key]: next },
    }))
    setAttendeeErrors((prev) => {
      if (!prev[seatId]?.[key]) return prev
      const nextSeatErr = { ...prev[seatId] }
      delete nextSeatErr[key]
      return { ...prev, [seatId]: nextSeatErr }
    })
  }

  const pay = () => {
    if (!selectedSeats.length || paying) return
    const attendeeOutcome = validateAttendees(selectedSeats, attendees)
    if (!attendeeOutcome.ok) {
      setAttendeeErrors(attendeeOutcome.errors)
      setFailure(null)
      return
    }
    setAttendeeErrors({})
    const outcome = validatePayment(method, form)
    if (!outcome.ok) {
      setPayErrors(outcome.errors)
      setFailure(null)
      return
    }
    setPayErrors({})
    setFailure(null)
    setPaying(true)
    const declined = isDeclineTest(method, form)
    const holdAtPay = holdEndsAt

    window.setTimeout(async () => {
      if (holdAtPay && Date.now() >= holdAtPay) {
        setPaying(false)
        return
      }
      if (declined) {
        setPaying(false)
        setFailure({
          en: 'Demo bank declined this test card. Your seats are still held — try another card or method.',
          ur: 'ڈیمو بینک نے یہ ٹیسٹ کارڈ مسترد کر دیا۔ آپ کی سیٹیں اب بھی ہولڈ پر ہیں — دوسرا کارڈ یا طریقہ آزمائیں۔',
        })
        return
      }

      // Build seats with real section, gate, and bowl coordinates for stadium bookings.
      const savedSeats = usingBowlDraft
        ? selectedSeats.map((seat) => ({
            id: seat.id,
            seatId: seat.id,
            bowlSeatId: seat.id,
            label: `${seat.sectionShort} R${seat.row} S${seat.number}`,
            price: seat.price,
            type: seat.sectionName || seat.tier || option.label,
            sectionId: seat.sectionId,
            sectionName: seat.sectionName,
            sectionShort: seat.sectionShort,
            row: seat.row,
            number: seat.number,
            angle: seat.angle,
            x: seat.x,
            y: seat.y,
            z: seat.z,
            gate: seat.gate,
            gateLabel: seat.gateLabel,
          }))
        : selectedSeats.map((seat, idx) => {
            const bowlMeta = item.venue3d
              ? assignBowlSeatForGrid(item.venue3d, option.id, seat, idx)
              : null
            return {
              id: seat.id,
              seatId: seat.id,
              label: seat.label,
              price: seat.price,
              type: option.label,
              ...(bowlMeta || {}),
            }
          })

      const firstBowlSeat = item.venue3d ? savedSeats[0] : null
      const assignedGate = firstBowlSeat?.gateLabel || firstBowlSeat?.gate

      const booking = {
        group: item.group,
        topic: item.topic,
        itemId: item.id,
        optionId: usingBowlDraft ? 'bowl-3d' : option.id,
        tripDate,
        ownerId: activeHoldRef.current?.ownerId || '',
        ...(item.eventId ? { eventId: item.eventId } : {}),
        ...(item.venue3d ? { venueId: item.venue3d } : {}),
        title: item.title,
        subtitle: `${item.mode ? `${item.fromLabel} → ${item.toLabel}` : item.venue} · ${usingBowlDraft ? '3D Bowl Selection' : option.label}`,
        from: item.fromLabel || '',
        to: item.toLabel || '',
        city: item.city,
        venue: item.venue,
        dateISO: item.dateISO,
        timeLabel: when,
        seats: savedSeats,
        attendees: selectedSeats.map((seat) => ({
          seatId: seat.id,
          seatLabel: usingBowlDraft ? `${seat.sectionShort} R${seat.row} S${seat.number}` : seat.label,
          ...(attendees[seat.id] || {}),
        })),
        total,
        payment: method,
        meta: {
          tripDate,
          ...(item.venue3d ? { venueId: item.venue3d } : {}),
          ...(item.eventId ? { eventId: item.eventId } : {}),
          ...(firstBowlSeat?.sectionId ? { sectionId: firstBowlSeat.sectionId, sectionName: firstBowlSeat.sectionName } : {}),
          ...(firstBowlSeat?.gateLabel ? { gateLabel: firstBowlSeat.gateLabel } : {}),
          gate:
            item.mode === 'train'
              ? `Coach ${option.coach || 'B1'} · ${item.venue}`
              : item.mode === 'bus'
                ? `Boarding point · ${item.venue}`
                : item.mode === 'flight'
                  ? `Check-in · ${item.venue}`
                  : assignedGate || item.gates || 'Gate A · Main entrance',
          arrival: item.mode ? `Arrives ${item.arrival} · ${item.arrivalVenue}` : `Arrive 30 minutes early · ${when}`,
          payment: {
            ...outcome.record,
            reference: makeReceiptRef(),
            status: 'paid',
            paidAt: new Date().toISOString(),
          },
        },
      }
      try {
        const saved = await saveBooking(booking)
        activeHoldRef.current = null
        if (usingBowlDraft) clearBowlDraft()
        setPaying(false)
        if (saved) navigate(`/tickets/${saved.ref}`)
      } catch (err) {
        setPaying(false)
        if (err?.status === 409) {
          if (activeHoldRef.current) {
            releaseHoldsServer(activeHoldRef.current)
            activeHoldRef.current = null
          }
          const blocked = new Set([...(err.data?.soldConflicts || []), ...(err.data?.holdConflicts || [])])
          if (usingBowlDraft) {
            const nextSeats = bowlDraft.seats.filter((s) => !blocked.has(s.id))
            setBowlDraft(nextSeats.length ? { ...bowlDraft, seats: nextSeats } : null)
            if (!nextSeats.length) clearBowlDraft()
            setSelectedIds(nextSeats.map((s) => s.id))
          } else {
            setSelectedIds((prev) => prev.filter((id) => !blocked.has(id)))
          }
          setStep('select')
          setHoldEndsAt(null)
          setConflictError({
            en: 'Sorry, one or more of your seats were just booked in the database by someone else. Please pick different seats.',
            ur: 'معذرت، آپ کی منتخب کردہ ایک یا زیادہ سیٹیں ابھی کسی اور نے بک کر لی ہیں۔ براہِ کرم دوسری سیٹیں منتخب کریں۔',
          })
        } else {
          setFailure({
            en: err?.message || 'Could not save booking to database. Please try again.',
            ur: 'بکنگ ڈیٹا بیس میں محفوظ نہ ہو سکی۔ براہِ کرم دوبارہ کوشش کریں۔',
          })
        }
      }
    }, 900)
  }

  return (
    <div className="min-h-screen pb-24 lg:pb-0">
      <AppHeader active={item.group} />

      <motion.main initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="shell py-5 lg:py-7">
        <button
          onClick={() => navigate(backToGroup(item.group))}
          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={11} />
          <L
            en={`Back to ${item.group === 'travel' ? 'travel' : item.group}`}
            ur={`${groupUrdu[item.group] || (item.group === 'travel' ? 'سفر' : item.group)} پر واپس`}
          />
        </button>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {item.badges?.slice(0, 3).map((badge) => (
                <span key={badge} className="rounded-full bg-white/80 px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.1em] text-muted ring-1 ring-line">
                  {badge}
                </span>
              ))}
            </div>
            <h1 className="mt-1.5 font-display text-[26px] leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
              {item.title}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
              <span className="flex items-center gap-1"><MapPin size={11} /> {item.mode ? `${item.venue} → ${item.arrivalVenue}` : item.venue}</span>
              <span className="flex items-center gap-1"><CalendarDays size={11} /> {item.dateLabel || new Date(item.dateISO).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })} · {when}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-line bg-white/70 px-3 py-2">
            <ModeIcon size={16} className="text-sage" />
            <div>
              <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted"><L en="Step" ur="مرحلہ" /></div>
              <div className="text-[10.5px] font-semibold text-ink">
                <L
                  en={step === 'select' ? '1 · Choose seats' : '2 · Hold & pay'}
                  ur={step === 'select' ? '1 · سیٹیں چنیں' : '2 · ہولڈ اور ادائیگی'}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_364px] lg:items-start">
          <div className="min-w-0 space-y-4">
            <div className="card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
                    <L en={item.mode ? 'Class' : 'Seating tier'} ur={item.mode ? 'کلاس' : 'سیٹنگ درجہ'} />
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted">
                    <span className="h-1 w-1 rounded-full bg-gold" />
                    {option.perks}
                  </div>
                </div>
                <span className="hidden text-[8.5px] font-semibold uppercase tracking-[0.1em] text-muted sm:block">
                  <L en={step === 'pay' ? 'Locked during hold' : 'Tap to switch'} ur={step === 'pay' ? 'ہولڈ کے دوران مقفل' : 'تبدیل کرنے کے لیے دبائیں'} />
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {item.options.map((choice) => {
                  const active = choice.id === option.id
                  return (
                    <button
                      key={choice.id}
                      onClick={() => chooseOption(choice.id)}
                      disabled={step !== 'select'}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all disabled:opacity-60 ${
                        active
                          ? 'border-navy bg-navy text-cream shadow-[0_10px_22px_-16px_rgba(0,24,72,0.8)]'
                          : 'border-line bg-white/70 text-ink-soft hover:border-gold-2 hover:bg-white'
                      }`}
                    >
                      <span>
                        <span className="block text-[11px] font-semibold leading-tight">{choice.label}</span>
                        <span className={`block text-[8.5px] ${active ? 'text-cream/50' : 'text-muted'}`}>
                          {choice.coach ? `Coach ${choice.coach} · ` : ''}{formatRs(choice.price)}
                        </span>
                      </span>
                      {active && <Check size={12} className="text-gold" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {option.layout === 'stadium' ? (
              item.venue3d && (
                <div className="card overflow-hidden border-gold/40">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-navy via-navy to-[#00307a] px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold text-navy">
                        <Cuboid size={18} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-gold">
                          <L en="Live 3D bowl" ur="لائیو تھری ڈی اسٹیڈیم" /> · {item.venue}
                        </div>
                        <div className="mt-0.5 truncate text-[12px] font-semibold text-cream">{item.title}</div>
                        <div className="mt-0.5 text-[9px] leading-4 text-cream/55">
                          <L
                            en="Open the full stadium in 3D — stands, rows and an eye-level seat view."
                            ur="پورا اسٹیڈیم تھری ڈی میں کھولیں — اسٹینڈز، قطاریں اور سیٹ کی سطح کا نظارہ۔"
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        navigate(`/venue/${item.venue3d}${item.eventId ? `?event=${item.eventId}` : ''}`)
                      }
                      className="btn btn-gold shrink-0 !px-3.5 !py-2 !text-[10px]"
                    >
                      <L en="Open 3D stadium" ur="تھری ڈی اسٹیڈیم کھولیں" /> <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div ref={seatViewRef}>
                <SeatViewPanel
                  item={item}
                  option={option}
                  seatMap={map}
                  selectedIds={selectedIds}
                  view={view3d}
                  onChangeView={changeView}
                  onToggle={toggleSeat}
                  dbStatus={dbStatus}
                />
              </div>
            )}

            <div className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[19px] leading-tight text-ink">
                    <L en="Pick your seats" ur="اپنی سیٹیں چنیں" />
                  </h2>
                  <p className="mt-0.5 text-[9.5px] text-muted">
                    <L en="Up to 6 seats per booking · tap a free seat to select" ur="فی بکنگ زیادہ سے زیادہ 6 سیٹیں · انتخاب کے لیے خالی سیٹ دبائیں" />
                  </p>
                </div>
                <span className="rounded-full border border-line bg-cream px-2.5 py-1 text-[9px] font-semibold text-ink-soft">
                  <L en={`${selectedSeats.length}/6 selected`} ur={`${selectedSeats.length}/6 منتخب`} />
                </span>
              </div>

              {limitHit && (
                <div className="mt-2 rounded-xl bg-gold-soft/50 px-3 py-2 text-[10px] font-medium text-[#7a5a00]">
                  <L en="Six seats is the maximum for one demo booking." ur="ایک ڈیمو بکنگ کے لیے زیادہ سے زیادہ چھ سیٹیں ہیں۔" />
                </div>
              )}
              {expired && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-rose/20 bg-rose/5 px-3 py-2 text-[10px] leading-4 text-rose">
                  <Timer size={12} className="mt-0.5 shrink-0" />
                  <L
                    en="Your 5-minute hold expired, so the seats were released. Pick again to restart the clock."
                    ur="آپ کا 5 منٹ کا ہولڈ ختم ہو گیا، اس لیے سیٹیں چھوڑ دی گئیں۔ دوبارہ چنیں تاکہ وقت دوبارہ شروع ہو۔"
                  />
                </div>
              )}

              {conflictError && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose/5 px-3 py-2 text-[10px] leading-4 text-rose">
                  <Info size={12} className="mt-0.5 shrink-0" />
                  <L en={conflictError.en} ur={conflictError.ur} />
                </div>
              )}
              {usingBowlDraft && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/40 bg-gold-soft/35 px-3 py-2 text-[10px] text-[#7a5a00]">
                  <span>
                    <L
                      en={`3D bowl seats ready: ${selectedSeats.map((s) => `${s.sectionShort} R${s.row} S${s.number} (${s.gate})`).join(', ')}`}
                      ur={`تھری ڈی اسٹیڈیم کی سیٹیں تیار ہیں: ${selectedSeats.map((s) => `${s.sectionShort} R${s.row} S${s.number} (${s.gate})`).join(', ')}`}
                    />
                  </span>
                  {step === 'select' && (
                    <button type="button" onClick={clearBowlSeats} className="font-bold underline hover:text-navy">
                      <L en="Switch to 2D grid" ur="2D نقشے پر جائیں" />
                    </button>
                  )}
                </div>
              )}

              <div className="mt-3">
                <SeatPicker option={option} itemId={item.id} seatMap={map} selected={usingBowlDraft ? [] : selectedIds} onToggle={toggleSeat} travel={Boolean(item.mode)} attendees={attendees} />
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { icon: Lock, title: '5-minute hold', urTitle: '5 منٹ کا ہولڈ', body: 'Seats stay locked while the timer runs.', urBody: 'ٹائمر چلنے تک سیٹیں مقفل رہتی ہیں۔' },
                { icon: QrCode, title: 'Rotating QR', urTitle: 'گھومتا QR', body: 'A fresh ticket code every 30 seconds.', urBody: 'ہر 30 سیکنڈ میں نیا ٹکٹ کوڈ۔' },
                { icon: ShieldCheck, title: 'Demo payment', urTitle: 'ڈیمو ادائیگی', body: 'Simulated card and wallet checkout.', urBody: 'فرضی کارڈ اور والٹ چیک آؤٹ۔' },
              ].map((row) => (
                <div key={row.title} className="flex items-start gap-2 rounded-2xl border border-line bg-white/60 p-3">
                  <row.icon size={14} className="mt-0.5 shrink-0 text-sage" />
                  <div>
                    <div className="text-[10px] font-semibold text-ink"><L en={row.title} ur={row.urTitle} /></div>
                    <div className="mt-0.5 text-[9px] leading-4 text-muted"><L en={row.body} ur={row.urBody} /></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside ref={summaryRef} className="lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto lg:pr-0.5">
            <div className="card overflow-hidden shadow-premium">
              <div className="border-b border-line bg-cream/70 px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted"><L en="Your selection" ur="آپ کا انتخاب" /></span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[8.5px] font-semibold text-ink-soft ring-1 ring-line">
                    {option.label}
                  </span>
                </div>
              </div>

              {step === 'pay' && (
                <div className="border-b border-gold/40 bg-gold-soft/35 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold text-[#7a5a00]">
                      <Clock size={12} /> <L en="Hold active" ur="ہولڈ فعال" />
                    </span>
                    <span className="font-display text-[18px] font-semibold tabular-nums text-[#7a5a00]">{mmss(remaining)}</span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/70">
                    <div className="h-full rounded-full bg-gold-2 transition-all duration-1000" style={{ width: `${(remaining / 300) * 100}%` }} />
                  </div>
                </div>
              )}

              <div className="max-h-[230px] space-y-1.5 overflow-y-auto px-4 py-3">
                {selectedSeats.length ? (
                  selectedSeats.map((seat) => (
                    <div key={seat.id} className="flex items-center justify-between gap-2 rounded-xl border border-line/80 bg-white/70 px-2.5 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy text-[8px] font-bold text-gold">S</span>
                        <div className="min-w-0">
                          <div className="truncate text-[10.5px] font-semibold text-ink">
                            {usingBowlDraft ? `${seat.sectionShort} · R${seat.row} S${seat.number}` : seat.label}
                          </div>
                          <div className="text-[8px] text-muted">
                            {usingBowlDraft ? `${seat.tier} · ${seat.gate}` : seat.kind}
                            {!usingBowlDraft && seat.extra ? <> · <L en="extra legroom" ur="اضافی جگہ" /></> : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10.5px] font-semibold text-ink">{formatRs(seat.price)}</span>
                        {option.layout !== 'stadium' && (
                          <button
                            onClick={() => openSeatView(seat.id)}
                            className="grid h-6 w-6 place-items-center rounded-full text-muted transition-colors hover:bg-navy/5 hover:text-navy"
                            aria-label={`3D view of ${seat.label}`}
                            title="3D seat view"
                          >
                            <Eye size={11} />
                          </button>
                        )}
                        {step === 'select' && !usingBowlDraft && (
                          <button onClick={() => toggleSeat(seat)} className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-rose/10 hover:text-rose" aria-label={`Remove ${seat.label}`}>
                            <X size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center gap-1.5 py-6 text-center">
                    <Armchair size={20} className="text-line" />
                    <div className="text-[10px] font-medium text-muted"><L en="No seats yet" ur="ابھی کوئی سیٹ نہیں" /></div>
                    <div className="text-[9px] text-muted/70"><L en="Tap the map to add seats." ur="سیٹیں شامل کرنے کے لیے نقشہ دبائیں۔" /></div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5 border-t border-line px-4 py-3 text-[10.5px]">
                <div className="flex justify-between text-muted"><span><L en="Subtotal" ur="ذیلی رقم" /></span><span className="font-semibold text-ink">{formatRs(total)}</span></div>
                <div className="flex justify-between text-muted"><span><L en="Booking fee" ur="بکنگ فیس" /></span><span className="font-semibold text-sage"><L en="Rs 0 · demo" ur="روپے 0 · ڈیمو" /></span></div>
                <div className="flex items-baseline justify-between border-t border-line/80 pt-2">
                  <span className="text-[11px] font-semibold text-ink"><L en="Total" ur="کل" /></span>
                  <span className="font-display text-[21px] font-semibold text-ink">{formatRs(total)}</span>
                </div>
              </div>

              <div className="space-y-2 px-4 pb-4">
                {step === 'select' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={startHold} disabled={!selectedSeats.length} className="btn btn-primary w-full !px-3 !py-3 text-[11px] disabled:cursor-not-allowed disabled:opacity-45">
                        <L en="Hold · 5:00" ur="ہولڈ · 5:00" />
                      </button>
                      <button onClick={startHold} disabled={!selectedSeats.length} className="btn btn-gold w-full !px-3 !py-3 text-[11px] disabled:cursor-not-allowed disabled:opacity-45">
                        <L en="Pay now" ur="ابھی ادائیگی" /> <ArrowRight size={13} />
                      </button>
                    </div>
                    <p className="flex items-start gap-1.5 text-[8.5px] leading-3.5 text-muted/80">
                      <Info size={10} className="mt-0.5 shrink-0 text-gold-2" />
                      <L
                        en="Your seats lock the moment you continue. Complete passenger details for every seat before paying."
                        ur="آگے بڑھتے ہی آپ کی سیٹیں مقفل ہو جاتی ہیں۔ ادائیگی سے پہلے ہر سیٹ کے مسافر کی تفصیلات مکمل کریں۔"
                      />
                    </p>
                  </>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
                          <L en={`Attendee details (${selectedSeats.length})`} ur={`مسافروں کی تفصیلات (${selectedSeats.length})`} />
                        </span>
                        <span className="text-[8px] font-semibold text-rose">
                          <L en="Required" ur="لازمی" />
                        </span>
                      </div>
                      <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-0.5">
                        {selectedSeats.map((seat, idx) => {
                          const entry = attendees[seat.id] || {}
                          const errs = attendeeErrors[seat.id] || {}
                          const seatTitle = usingBowlDraft
                            ? `${seat.sectionShort} · R${seat.row} S${seat.number}`
                            : seat.label
                          return (
                            <div key={seat.id} className="space-y-2 rounded-xl border border-line bg-cream/40 p-2.5">
                              <div className="flex items-center justify-between border-b border-line/70 pb-1.5">
                                <span className="text-[9.5px] font-bold text-ink">
                                  <L en={`Member ${idx + 1} · ${seatTitle}`} ur={`فرد ${idx + 1} · ${seatTitle}`} />
                                </span>
                                <span className="text-[8px] font-semibold text-muted">{formatRs(seat.price)}</span>
                              </div>
                              <PayField
                                label={t.lang === 'ur' ? 'پورا نام' : 'Full name'}
                                value={entry.name || ''}
                                onChange={(e) => setAttendeeField(seat.id, 'name', e.target.value)}
                                placeholder="Muhammad Ali"
                                disabled={paying}
                                error={errs.name}
                              />
                              <div>
                                <span className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted">
                                  <L en="Gender" ur="جنس" />
                                </span>
                                <div className="mt-1 grid grid-cols-3 gap-1.5">
                                  {[
                                    { id: 'Male', en: 'Male', ur: 'مرد' },
                                    { id: 'Female', en: 'Female', ur: 'عورت' },
                                    { id: 'Other', en: 'Other', ur: 'دیگر' },
                                  ].map((g) => {
                                    const active = entry.gender === g.id
                                    return (
                                      <button
                                        key={g.id}
                                        type="button"
                                        disabled={paying}
                                        onClick={() => setAttendeeField(seat.id, 'gender', g.id)}
                                        className={`rounded-lg border py-1.5 text-[9.5px] font-semibold transition-all ${
                                          active
                                            ? 'border-navy bg-navy text-cream'
                                            : errs.gender
                                              ? 'border-rose/50 bg-white/85 text-ink-soft hover:border-gold-2'
                                              : 'border-line bg-white/85 text-ink-soft hover:border-gold-2'
                                        }`}
                                      >
                                        <L en={g.en} ur={g.ur} />
                                      </button>
                                    )
                                  })}
                                </div>
                                {errs.gender && (
                                  <span className="mt-1 flex items-start gap-1 text-[8.5px] leading-3.5 text-rose">
                                    <Info size={9} className="mt-0.5 shrink-0" />
                                    <L en={errs.gender.en} ur={errs.gender.ur} />
                                  </span>
                                )}
                              </div>
                              <PayField
                                label={t.lang === 'ur' ? 'شناختی کارڈ نمبر (CNIC)' : 'CNIC (13 digits)'}
                                value={entry.cnic || ''}
                                onChange={(e) => setAttendeeField(seat.id, 'cnic', e.target.value)}
                                placeholder="35202-1234567-1"
                                inputMode="numeric"
                                maxLength={15}
                                disabled={paying}
                                error={errs.cnic}
                              />
                              <div className="grid grid-cols-3 gap-1.5">
                                <div className="col-span-2">
                                  <PayField
                                    label={t.lang === 'ur' ? 'موبائل نمبر' : 'Mobile'}
                                    value={entry.phone || ''}
                                    onChange={(e) => setAttendeeField(seat.id, 'phone', e.target.value)}
                                    placeholder="0300-1234567"
                                    inputMode="tel"
                                    maxLength={12}
                                    disabled={paying}
                                    error={errs.phone}
                                  />
                                </div>
                                <PayField
                                  label={t.lang === 'ur' ? 'عمر' : 'Age'}
                                  value={entry.age || ''}
                                  onChange={(e) => setAttendeeField(seat.id, 'age', e.target.value)}
                                  placeholder="26"
                                  inputMode="numeric"
                                  maxLength={3}
                                  disabled={paying}
                                  error={errs.age}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted"><L en="Pay with" ur="ادائیگی کریں بذریعہ" /></div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PAYMENT_METHODS.map((pay) => {
                        const active = method === pay.id
                        return (
                          <button
                            key={pay.id}
                            onClick={() => chooseMethod(pay.id)}
                            disabled={paying}
                            className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left transition-all disabled:opacity-70 ${
                              active ? 'border-navy bg-navy/95 text-cream' : 'border-line bg-white/70 text-ink-soft hover:border-gold-2'
                            }`}
                          >
                            <pay.icon size={13} className={active ? 'text-gold' : 'text-muted'} />
                            <span>
                              <span className="block text-[9.5px] font-semibold leading-tight">{pay.id}</span>
                              <span className={`block text-[7.5px] ${active ? 'text-cream/50' : 'text-muted'}`}>{t.lang === 'ur' ? pay.urNote : pay.note}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="space-y-2 rounded-xl border border-line bg-cream/40 p-2.5">
                      {method === 'Card' ? (
                        <>
                          <PayField
                            label={<L en="Card number" ur="کارڈ نمبر" />}
                            value={form.number}
                            onChange={setField('number')}
                            placeholder="4242 4242 4242 4242"
                            inputMode="numeric"
                            autoComplete="cc-number"
                            maxLength={23}
                            error={payErrors.number}
                            disabled={paying}
                          />
                          <PayField
                            label={<L en="Name on card" ur="کارڈ پر نام" />}
                            value={form.name}
                            onChange={setField('name')}
                            placeholder="AYESHA KHAN"
                            autoComplete="cc-name"
                            maxLength={40}
                            error={payErrors.name}
                            disabled={paying}
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <PayField
                              label={<L en="Expiry" ur="میعاد" />}
                              value={form.expiry}
                              onChange={setField('expiry')}
                              placeholder="MM/YY"
                              inputMode="numeric"
                              autoComplete="cc-exp"
                              maxLength={5}
                              error={payErrors.expiry}
                              disabled={paying}
                            />
                            <PayField
                              label={<L en="CVV" ur="CVV" />}
                              value={form.cvv}
                              onChange={setField('cvv')}
                              placeholder="123"
                              inputMode="numeric"
                              autoComplete="cc-csc"
                              maxLength={4}
                              error={payErrors.cvv}
                              disabled={paying}
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => fillTestCard('success')}
                              disabled={paying}
                              className="rounded-full border border-line bg-white px-2 py-1 text-[8px] font-semibold text-ink-soft hover:border-gold-2 disabled:opacity-60"
                            >
                              <L en="Use test card" ur="ٹیسٹ کارڈ استعمال کریں" />
                            </button>
                            <button
                              type="button"
                              onClick={() => fillTestCard('decline')}
                              disabled={paying}
                              className="rounded-full border border-line bg-white px-2 py-1 text-[8px] font-semibold text-ink-soft hover:border-gold-2 disabled:opacity-60"
                            >
                              <L en="Try decline card" ur="مسترد کارڈ آزمائیں" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <PayField
                            label={
                              method === 'Raast'
                                ? <L en="Mobile number or PK IBAN" ur="موبائل نمبر یا PK IBAN" />
                                : <L en={`${method} number`} ur={`${method} نمبر`} />
                            }
                            value={form.wallet}
                            onChange={setField('wallet')}
                            placeholder={method === 'Raast' ? '0300 1234567 · PK36…' : '0300 1234567'}
                            inputMode={method === 'Raast' ? 'text' : 'numeric'}
                            autoComplete="tel"
                            maxLength={30}
                            error={payErrors.wallet}
                            disabled={paying}
                          />
                          <p className="text-[8px] leading-3.5 text-muted/80">
                            <L
                              en="Demo wallet: no OTP or SMS is sent. Only a masked number appears on the receipt."
                              ur="ڈیمو والٹ: کوئی OTP یا SMS نہیں بھیجا جاتا۔ رسید پر صرف ماسک شدہ نمبر آتا ہے۔"
                            />
                          </p>
                        </>
                      )}
                    </div>

                    {failure && (
                      <div className="flex items-start gap-2 rounded-xl border border-rose/25 bg-rose/5 px-2.5 py-2 text-[9px] leading-3.5 text-rose">
                        <Info size={11} className="mt-0.5 shrink-0" />
                        <L en={failure.en} ur={failure.ur} />
                      </div>
                    )}

                    <div className="rounded-xl bg-cream/70 px-2.5 py-2 text-[8.5px] leading-3.5 text-muted">
                      {method === 'Card' ? (
                        <L
                          en="Demo checkout — 4242 4242 4242 4242 approves; 4000 0000 0000 0002 declines. Only the last four digits are saved."
                          ur="ڈیمو چیک آؤٹ — 4242 4242 4242 4242 منظور، 4000 0000 0000 0002 مسترد۔ صرف آخری چار ہندسے محفوظ ہوتے ہیں۔"
                        />
                      ) : (
                        <L
                          en="Demo checkout — any correctly formatted number works; only a masked reference is saved."
                          ur="ڈیمو چیک آؤٹ — کوئی بھی درست فارمیٹ نمبر چلے گا؛ صرف ماسک شدہ حوالہ محفوظ ہوتا ہے۔"
                        />
                      )}
                    </div>
                    <button onClick={pay} disabled={paying} className="btn btn-gold w-full !py-3 disabled:opacity-70">
                      {paying ? (
                        <span className="flex items-center gap-2">
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-navy/30 border-t-navy" />
                          <L en="Confirming demo payment…" ur="ڈیمو ادائیگی کی تصدیق ہو رہی ہے…" />
                        </span>
                      ) : (
                        <><L en={`Pay ${formatRs(total)} · demo`} ur={`ادائیگی ${formatRs(total)} · ڈیمو`} /> <Lock size={13} /></>
                      )}
                    </button>
                    <button onClick={backToSeats} disabled={paying} className="w-full rounded-full border border-line bg-white/60 py-2 text-[10px] font-semibold text-ink-soft hover:border-ink/20 disabled:opacity-60">
                      <L en="Back to seat map" ur="سیٹ میپ پر واپس" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-2.5 rounded-2xl border border-line bg-white/55 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[9px] font-semibold text-ink-soft"><ScanLine size={11} className="text-sage" /> <L en="Ticket after payment" ur="ادائیگی کے بعد ٹکٹ" /></span>
                <span className="text-[8px] text-muted"><L en="Gate + arrival slot" ur="گیٹ + آمد کا وقت" /></span>
              </div>
              <p className="mt-1 text-[8.5px] leading-3.5 text-muted/80">
                <L
                  en="E-ticket with a rotating QR, printable and saved under My tickets."
                  ur="گھومتے QR کے ساتھ ای ٹکٹ، پرنٹ کے قابل اور مائی ٹکٹس میں محفوظ۔"
                />
              </p>
            </div>
          </aside>
        </div>

        <div className="mt-4 grid gap-2 rounded-2xl border border-line bg-white/60 p-3 sm:grid-cols-3">
          {item.mode ? (
            <>
              <SummaryFact icon={MapPin} label="Boarding" urLabel="بورڈنگ" value={item.venue} />
              <SummaryFact icon={Clock} label="Duration" urLabel="دورانیہ" value={`${Math.floor(item.durationMin / 60)}h ${item.durationMin % 60 ? `${item.durationMin % 60}m` : ''}`} />
              <SummaryFact icon={Plane} label="Arrives" urLabel="پہنچتی ہے" value={`${item.arrival} · ${item.arrivalVenue}`} />
            </>
          ) : (
            <>
              <SummaryFact icon={MapPin} label="Venue" urLabel="مقام" value={item.venue} />
              <SummaryFact icon={CalendarDays} label="When" urLabel="کب" value={new Date(item.dateISO).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' })} />
              <SummaryFact icon={Ticket} label="Entry" urLabel="داخلہ" value={item.gates || <L en="Gates open 1 hour before" ur="گیٹ ایک گھنٹہ پہلے کھلتے ہیں" />} />
            </>
          )}
        </div>
      </motion.main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-muted">
              <L en={`${selectedSeats.length} seats · total`} ur={`${selectedSeats.length} سیٹیں · کل`} />
            </div>
            <div className="font-display text-[19px] font-semibold leading-tight text-ink">{formatRs(total)}</div>
          </div>
          {step === 'select' ? (
            <div className="flex items-center gap-2">
              <button onClick={startHold} disabled={!selectedSeats.length} className="btn btn-primary !px-3.5 !py-2.5 text-[11px] disabled:opacity-45">
                <L en="Hold" ur="ہولڈ" />
              </button>
              <button onClick={startHold} disabled={!selectedSeats.length} className="btn btn-gold !px-4 !py-2.5 text-[11px] disabled:opacity-45">
                <L en="Pay now" ur="ابھی ادائیگی" /> <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            <button onClick={pay} disabled={paying} className="btn btn-gold !px-5 !py-3 disabled:opacity-70">
              <L en={paying ? 'Paying…' : `Pay · ${mmss(remaining)}`} ur={paying ? 'ادائیگی ہو رہی ہے…' : `ادائیگی · ${mmss(remaining)}`} />
            </button>
          )}
        </div>
      </div>

      <SiteFooter />
    </div>
  )
}

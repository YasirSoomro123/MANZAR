import { useCallback, useEffect, useMemo, useState } from 'react'
import { BusFront, Check, Eye, Info, ScanEye, X } from 'lucide-react'
import SeatViewCanvas, { isSleeperOption } from './SeatViewCanvas.jsx'
import { formatRs } from '../../lib/seatEngine.js'
import { L } from '../../lib/i18n.jsx'

const scenes = {
  cinema: { en: 'Cinema Hall 3D', ur: 'سنیما ہال تھری ڈی' },
  hall: { en: 'Auditorium 3D', ur: 'آڈیٹوریم تھری ڈی' },
  bus: { en: 'Luxury Bus 3D', ur: 'لگژری بس تھری ڈی' },
  train: { en: 'Train Coach 3D', ur: 'ٹرین کوچ تھری ڈی' },
  sleeper: { en: 'AC Sleeper 3D', ur: 'سلیپر کوچ تھری ڈی' },
  plane: { en: 'Aircraft Cabin 3D', ur: 'طیارہ کیبن تھری ڈی' },
}

const legend = [
  { en: 'Free', ur: 'خالی', color: '#10b981' },
  { en: 'Yours', ur: 'آپ کی', color: '#0a2a56' },
  { en: 'Pending', ur: 'زیر التوا', color: '#f59e0b' },
  { en: 'Booked ♀', ur: 'بُک ♀', color: '#ec4899' },
  { en: 'Booked ♂', ur: 'بُک ♂', color: '#0ea5e9' },
]

function pickFocus(seatMap, selectedIds, seatId) {
  if (!seatMap?.seats?.length) return null
  if (seatId) {
    const found = seatMap.seats.find((seat) => seat.id === seatId)
    if (found) return found
  }
  for (const id of selectedIds) {
    const found = seatMap.seats.find((seat) => seat.id === id)
    if (found) return found
  }
  const available = seatMap.seats.filter((seat) => seat.status === 'available')
  const pool = available.length ? available : seatMap.seats
  const midRow = seatMap.rows[Math.floor(seatMap.rows.length / 2)]?.key
  const rowPool = pool.filter((seat) => seat.row === midRow)
  const finalPool = rowPool.length ? rowPool : pool
  return finalPool[Math.floor(finalPool.length / 2)] || finalPool[0] || null
}

function StatusLine({ seat }) {
  const genderSuffix = seat.bookedBy === 'f' ? ' · ♀ Female' : seat.bookedBy === 'm' ? ' · ♂ Male' : ''
  if (seat.status === 'sold') return <L en={`Booked${genderSuffix}`} ur={`بُک شدہ${genderSuffix}`} />
  if (seat.status === 'pending') return <L en={`Pending${genderSuffix}`} ur={`زیر التوا${genderSuffix}`} />
  if (seat.status === 'held') return <L en="On hold" ur="ہولڈ پر" />
  return <L en="Available" ur="دستیاب" />
}

export default function SeatViewPanel({ item = null, option, seatMap, selectedIds, view, onChangeView, onToggle, dbStatus = 'live' }) {
  const [ready, setReady] = useState(false)
  const layout = option.layout || 'cinema'
  const sleeper = isSleeperOption(option)
  const scene = scenes[sleeper ? 'sleeper' : layout] || scenes.cinema
  const eyeMode = view.mode === 'eye'
  const extMode = view.mode === 'exterior'
  const isBus = layout === 'bus'

  useEffect(() => {
    setReady(false)
  }, [option.id])

  const focus = useMemo(() => pickFocus(seatMap, selectedIds, view.seatId), [seatMap, selectedIds, view.seatId])
  const eyeSeatId = eyeMode ? view.seatId || focus?.id || null : null
  const eyeSeat = eyeSeatId && seatMap ? seatMap.seats.find((seat) => seat.id === eyeSeatId) : null
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const handleReady = useCallback(() => setReady(true), [])

  const handleSeatClick = (seat) => {
    if (eyeMode) {
      onChangeView({ mode: 'eye', seatId: seat.id })
      return
    }
    onToggle(seat)
  }

  const canvasView = {
    mode: view.mode,
    seatId: eyeSeatId,
    key: view.key,
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 sm:px-5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-navy text-gold">
            <Eye size={15} />
          </span>
          <div className="min-w-0">
            <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-muted">
              <L en="3D seat view" ur="تھری ڈی سیٹ ویو" />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-ink">
              <L en={scene.en} ur={scene.ur} />
              <span className="rounded-full bg-cream px-1.5 py-0.5 text-[8px] font-semibold text-ink-soft ring-1 ring-line">
                {option.label}
              </span>
              {option.coach && (
                <span className="rounded-full bg-cream px-1.5 py-0.5 text-[8px] font-semibold text-ink-soft ring-1 ring-line">
                  <L en={`Coach ${option.coach}`} ur={`کوچ ${option.coach}`} />
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center rounded-full border border-line bg-cream/60 p-0.5">
          <button
            onClick={() => onChangeView({ mode: 'overview', seatId: null })}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[9px] font-semibold transition-colors ${
              !eyeMode && !extMode ? 'bg-navy text-cream' : 'text-muted hover:text-ink'
            }`}
          >
            <ScanEye size={11} /> <L en={isBus ? 'Interior 3D' : 'Overview'} ur="اندرونی منظر" />
          </button>
          <button
            onClick={() => onChangeView({ mode: 'eye', seatId: focus?.id || null })}
            className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[9px] font-semibold transition-colors ${
              eyeMode ? 'bg-navy text-cream' : 'text-muted hover:text-ink'
            }`}
          >
            <Eye size={11} /> <L en="Seat view" ur="سیٹ ویو" />
          </button>
          {isBus && (
            <button
              onClick={() => onChangeView({ mode: 'exterior', seatId: null })}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[9px] font-semibold transition-colors ${
                extMode ? 'bg-navy text-cream' : 'text-muted hover:text-ink'
              }`}
            >
              <BusFront size={11} /> <L en="Exterior 3D" ur="بیرونی بس" />
            </button>
          )}
        </div>
      </div>

      <div className={`relative mt-3 overflow-hidden ${layout === 'cinema' ? 'bg-[#0b0c10]' : 'bg-[#b8cde0]'} h-[300px] sm:h-[360px] lg:h-[400px]`}>
        <SeatViewCanvas
          item={item}
          option={option}
          seatMap={seatMap}
          selectedIds={selectedIds}
          view={canvasView}
          onSeatClick={handleSeatClick}
          onReady={handleReady}
        />

        {!ready && (
          <div className="absolute inset-0 grid place-items-center bg-cream/85 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-navy/20 border-t-navy" />
              <div className="text-[9.5px] font-semibold text-ink-soft">
                <L en="Building the 3D view…" ur="تھری ڈی ویو بن رہا ہے…" />
              </div>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1">
          {legend.map((item) => (
            <span
              key={item.en}
              className="flex items-center gap-1 rounded-full bg-white/85 px-1.5 py-0.5 text-[7.5px] font-semibold text-ink-soft shadow-[0_4px_10px_-6px_rgba(8,26,51,0.4)] backdrop-blur"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color }} />
              <L en={item.en} ur={item.ur} />
            </span>
          ))}
        </div>

        {eyeSeat && (
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-navy/95 px-3 py-2 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/10 text-gold">
                <Eye size={12} />
              </span>
              <div className="min-w-0">
                <div className="truncate text-[10px] font-semibold text-cream">
                  {eyeSeat.label} · {eyeSeat.kind}
                </div>
                <div className="text-[8px] text-cream/55">
                  {formatRs(eyeSeat.price)} · <StatusLine seat={eyeSeat} />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {eyeSeat.status === 'sold' ? (
                <span className="rounded-full bg-white/10 px-2 py-1 text-[8px] font-semibold text-cream/85">
                  <L en="Booked" ur="بُک شدہ" />{eyeSeat.bookedBy === 'f' ? ' · ♀ Female' : eyeSeat.bookedBy === 'm' ? ' · ♂ Male' : ''}
                </span>
              ) : eyeSeat.status === 'pending' ? (
                <span className="rounded-full bg-amber-500/25 px-2 py-1 text-[8px] font-semibold text-amber-200">
                  <L en="Pending" ur="زیر التوا" />{eyeSeat.bookedBy === 'f' ? ' · ♀ Female' : eyeSeat.bookedBy === 'm' ? ' · ♂ Male' : ''}
                </span>
              ) : eyeSeat.status === 'held' && !selectedSet.has(eyeSeat.id) ? (
                <span className="rounded-full bg-[#e7a23c]/25 px-2 py-1 text-[8px] font-semibold text-[#ffd188]">
                  <L en="On hold" ur="ہولڈ پر" />
                </span>
              ) : selectedSet.has(eyeSeat.id) ? (
                <button
                  onClick={() => onToggle(eyeSeat)}
                  className="flex items-center gap-1 rounded-full border border-white/25 px-2 py-1 text-[8px] font-semibold text-cream hover:bg-white/10"
                >
                  <X size={9} /> <L en="Remove" ur="ہٹائیں" />
                </button>
              ) : (
                <button
                  onClick={() => onToggle(eyeSeat)}
                  className="flex items-center gap-1 rounded-full bg-gold px-2 py-1 text-[8px] font-bold text-navy hover:brightness-105"
                >
                  <Check size={9} /> <L en="Select" ur="منتخب" />
                </button>
              )}
              <button
                onClick={() => onChangeView({ mode: 'overview', seatId: null })}
                className="grid h-6 w-6 place-items-center rounded-full text-cream/60 hover:bg-white/10 hover:text-cream"
                aria-label="Back to overview"
              >
                <X size={10} />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[8.5px] text-muted sm:px-5">
        <span className="flex items-center gap-1">
          <Info size={10} className="shrink-0 text-gold-2" />
          <L
            en="Drag to orbit · tap a seat to pick it · Seat colours match the map"
            ur="گھمانے کے لیے کھینچیں · سیٹ چننے کے لیے دبائیں · رنگ نقشے سے ملتے ہیں"
          />
        </span>
        <span className="hidden text-muted/70 sm:inline">
          <L en="Approximate demo layout" ur="تخمینی ڈیمو لے آؤٹ" />
        </span>
      </div>
    </section>
  )
}

import { useApp } from '../lib/store.jsx'
import { useMemo , useState } from 'react'
import { Armchair, MonitorPlay, Plane, Presentation, TrainFront } from 'lucide-react'
import { buildSeatMap } from '../lib/seatMap.js'
import { L, useT } from '../lib/i18n.jsx'

const frontMeta = {
  bus: { label: 'Driver', urLabel: 'ڈرائیور', icon: TrainFront },
  train: { label: 'Engine', urLabel: 'انجن', icon: TrainFront },
  flight: { label: 'Cockpit', urLabel: 'کاک پٹ', icon: Plane },
  cinema: { label: 'Screen', urLabel: 'اسکرین', icon: MonitorPlay },
  hall: { label: 'Stage', urLabel: 'اسٹیج', icon: Presentation },
  stadium: { label: 'Pitch side', urLabel: 'پچ کی طرف', icon: Armchair },
}

const layoutNote = {
  bus: { en: '2 + 2 seating · aisle in the middle', ur: '2 + 2 نشستیں · درمیان میں گلیارہ' },
  train: { en: 'Coach layout · aisle seats are marked', ur: 'کوچ ترتیب · گلیارے والی سیٹیں نشان زد ہیں' },
  flight: { en: '3 + 3 cabin · window and aisle seats priced first', ur: '3 + 3 کیبن · کھڑکی اور گلیارے کی سیٹیں پہلے' },
  cinema: { en: 'Centre rows are the sweet spot for the screen', ur: 'درمیانی قطاریں اسکرین کے لیے بہترین ہیں' },
  hall: { en: 'Numbered rows facing the stage', ur: 'اسٹیج کی طرف نمبر شدہ قطاریں' },
  stadium: { en: 'Stand-level rows · front rows get the closest view', ur: 'اسٹینڈ کی قطاریں · سامنے کی قطاریں سب سے قریب' },
}

export default function SeatPicker({ option, itemId, seatMap: providedMap = null, selected, onToggle, travel = false, attendees = {} }) {
  const t = useT()
  const { bookings } = useApp()
  const [ladies, setLadies] = useState(false)
  const map = useMemo(() => providedMap || buildSeatMap(option, itemId), [providedMap, option, itemId])
  const info = useMemo(() => {
    const g = {}, nb = {}
    map.seats.forEach((x) => {
      if (x.bookedBy) g[x.id] = x.bookedBy
    })
    bookings.forEach((b) => {
      if (b.status === 'cancelled' || b.itemId !== itemId || b.optionId !== option.id) return
      ;(b.attendees || []).forEach((a) => { if (a.seatId && !g[a.seatId] && a.gender) g[a.seatId] = /^f/i.test(a.gender || '') ? 'f' : 'm' })
    })
    map.rows.forEach((row) => {
      let run = []
      const flush = () => { run.forEach((x, i) => { nb[x.id] = [run[i - 1], run[i + 1]].filter(Boolean).map((y) => y.id) }); run = [] }
      row.cells.forEach((c) => (c.type === 'aisle' ? flush() : run.push(c.seat)))
      flush()
    })
    map.seats.forEach((x) => { if ((x.status === 'sold' || x.status === 'pending') && !g[x.id]) { let h = 0; for (const ch of x.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; g[x.id] = h % 5 < 2 ? 'f' : 'm' } })
    return { g, nb }
  }, [bookings, map, itemId, option.id])
  const maleBeside = (id) => (info.nb[id] || []).some((n) => info.g[n] === 'm')
  const warn = travel ? selected.filter((id) => /^f/i.test(attendees[id]?.gender || '') && maleBeside(id)) : []
  const Front = frontMeta[option.layout] || frontMeta.stadium
  const FrontIcon = Front.icon
  const note = layoutNote[option.layout] || layoutNote.stadium
  const free = map.seats.filter((s) => s.status === 'available').length
  const pendingCount = map.seats.filter((s) => s.status === 'pending').length
  const heldCount = map.seats.filter((s) => s.status === 'held').length
  const template = ['18px', ...map.rows[0].cells.map((cell) => (cell.type === 'aisle' ? '9px' : 'minmax(17px, 1fr)'))].join(' ')
  const minWidth = ['stadium'].includes(option.layout) ? 560 : option.layout === 'cinema' || option.layout === 'hall' ? 430 : 300

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-muted">
          <span className="flex h-6 w-14 items-center justify-center rounded-b-2xl border border-gold/40 bg-gold-soft/60 text-[7.5px] text-[#7a5a00]">
            {t.lang === 'ur' ? Front.urLabel : Front.label}
          </span>
          <FrontIcon size={12} className="text-gold-2" />
          <span className="normal-case tracking-normal text-muted/80"><L en={note.en} ur={note.ur} /></span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[8.5px] font-semibold text-muted">
          <span className="flex items-center gap-1"><span className="seat-dot !h-2.5 !w-2.5 bg-sage-soft ring-1 ring-sage/40" /> <L en="Free" ur="خالی" /></span>
          <span className="flex items-center gap-1"><span className="seat-dot !h-2.5 !w-2.5 bg-navy" /> <L en="Yours" ur="آپ کی" /></span>
          {pendingCount > 0 && (
            <span className="flex items-center gap-1"><span className="seat-dot !h-2.5 !w-2.5 bg-[#f59e0b]" /> <L en="Pending" ur="زیرِ تصدیق" /></span>
          )}
          {heldCount > 0 && (
            <span className="flex items-center gap-1"><span className="seat-dot !h-2.5 !w-2.5 bg-[#e7a23c]" /> <L en="Held" ur="ہولڈ" /></span>
          )}
          <span className="flex items-center gap-1"><span className="seat-dot !h-2.5 !w-2.5 bg-[#d9d0c1]" /> <L en="Booked" ur="بُک شدہ" /></span>
        </div>
      </div>

      {travel && (
        <div className="mt-3 rounded-2xl border border-line bg-white/70 p-3 text-[10.5px] text-ink-soft">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span><b className="text-sky-600">♂</b> / <b className="text-pink-500">♀</b> {t('marks the gender of the passenger already booked in that seat (names are never shown).', 'اس سیٹ پر پہلے سے بُک مسافر کی جنس (نام نہیں دکھائے جاتے)', 'us seat par pehle se booked passenger ka gender (naam nahi dikhaye jate).')}</span>
            <button type="button" onClick={() => setLadies(!ladies)} aria-pressed={ladies} className={`rounded-full border px-3 py-1.5 text-[10px] font-bold ${ladies ? 'border-transparent bg-navy text-gold' : 'border-line bg-white text-ink'}`}>♀ {t('Ladies comfort view', 'لیڈیز کمفرٹ', 'Ladies comfort view')}</button>
          </div>
          {ladies && <p className="mt-1.5 text-muted">{t('Pink-ringed seats have no male passenger beside them. Faded seats do.', 'گلابی دائرے والی سیٹوں کے ساتھ کوئی مرد مسافر نہیں۔', 'Pink ring wali seats ke saath koi mard passenger nahi. Halki seats ke saath hai.')}</p>}
          {warn.length > 0 && <p className="mt-2 rounded-xl bg-rose/10 p-2 font-semibold text-rose">⚠ {warn.map((id) => map.seats.find((x) => x.id === id)?.label).join(', ')}: {t('a male passenger is booked beside this seat. You can choose another seat.', 'اس سیٹ کے ساتھ مرد مسافر بُک ہے، آپ دوسری سیٹ چن سکتی ہیں۔', 'is seat ke saath mard passenger booked hai, aap doosri seat chun sakti hain.')}</p>}
        </div>
      )}
      <div className="panel-scroll mt-3 overflow-x-auto rounded-2xl border border-line bg-paper/60 p-2.5 sm:p-4">
        <div className="space-y-[5px]" style={{ minWidth }}>
          {map.rows.map((row) => (
            <div key={row.key} className="grid items-center gap-x-1" style={{ gridTemplateColumns: template }}>
              <span className="text-center text-[8px] font-bold text-muted/60">{row.label}</span>
              {row.cells.map((cell) => {
                if (cell.type === 'aisle') return <span key={cell.key} aria-hidden="true" />
                const seat = cell.seat
                const isSelected = selected.includes(seat.id)
                const sold = seat.status === 'sold'
                const pending = seat.status === 'pending'
                const held = seat.status === 'held' && !isSelected
                const blocked = sold || pending || held
                const gCode = seat.bookedBy ?? info.g[seat.id]
                const gLabel = gCode === 'f' ? 'Female ♀' : gCode === 'm' ? 'Male ♂' : gCode === 'o' ? 'Other' : ''
                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={blocked}
                    onClick={() => onToggle(seat)}
                    aria-label={`Seat ${seat.label}, ${seat.kind}, ${sold ? `Booked${gLabel ? ` · ${gLabel}` : ''}` : pending ? `Pending approval${gLabel ? ` · ${gLabel}` : ''}` : held ? t('on hold', 'ہولڈ پر') : `Rs ${seat.price}`}`}
                    aria-pressed={isSelected}
                    title={`${seat.label} · ${seat.kind}${seat.extra ? ` · ${t('extra legroom', 'اضافی جگہ')}` : ''}${sold ? ` · ${t('Booked', 'بُک شدہ')}${gLabel ? ` · ${gLabel}` : ''}` : pending ? ` · ${t('Pending', 'زیر التوا')}${gLabel ? ` · ${gLabel}` : ''}` : held ? ` · ${t('on hold', 'ہولڈ پر')}` : ` · Rs ${seat.price}`}`}
                    className={`group relative aspect-square w-full rounded-[5px] border text-[7px] font-bold transition-all ${
                      sold
                        ? 'cursor-not-allowed border-[#cbbda8] bg-[#e2dbcd] text-transparent'
                        : pending
                          ? 'cursor-not-allowed border-amber-500/60 bg-[#fef3c7] text-transparent'
                          : held
                            ? 'cursor-not-allowed border-[#c98422]/40 bg-[#e7a23c] text-white/90'
                            : isSelected
                              ? 'border-navy bg-navy text-gold shadow-[0_4px_10px_-4px_rgba(0,24,72,0.6)]'
                              : 'border-sage/25 bg-sage-soft text-sage hover:-translate-y-0.5 hover:border-sage hover:bg-[#cfe6dd]'
                    } ${ladies && travel && !blocked && !isSelected ? (maleBeside(seat.id) ? 'opacity-30' : 'ring-2 ring-pink-300') : ''}`}
                  >
                    <span className="pointer-events-none absolute inset-x-[3px] top-[2px] h-[2px] rounded-full bg-current opacity-20" />
                    <span className="relative leading-none">{seat.col}</span>
                    {(sold || pending) && (
                      <span
                        className={`absolute inset-0 grid place-items-center font-bold ${
                          gCode === 'f' ? 'text-pink-500' : gCode === 'm' ? 'text-sky-600' : 'text-slate-500'
                        } ${travel ? 'text-lg sm:text-xl' : 'text-xs sm:text-sm'} ${pending ? 'opacity-65' : ''}`}
                      >
                        {gCode === 'f' ? '♀' : gCode === 'm' ? '♂' : '•'}
                      </span>
                    )}
                    {pending && (
                      <span className="pointer-events-none absolute right-[1px] top-[1px] h-1.5 w-1.5 rounded-full bg-amber-500" title="Pending admin approval" />
                    )}
                    {seat.extra > 0 && !blocked && (
                      <span className="pointer-events-none absolute right-[2px] top-[2px] h-1 w-1 rounded-full bg-gold-2" />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between text-[8.5px] text-muted/70">
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-gold-2" /> <L en="dot = extra legroom (+Rs 300)" ur="نقطہ = اضافی جگہ (+300 روپے)" />
        </span>
        <span><L en={`${option.rows * option.cols} seats · ${free} free`} ur={`${option.rows * option.cols} سیٹیں · ${free} خالی`} /></span>
      </div>
    </div>
  )
}

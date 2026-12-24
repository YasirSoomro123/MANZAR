import { useMemo, useState } from 'react'
import { resolveSeatContext, buildWalkablePath2D } from '../lib/routePath.js'
import { L, useT } from '../lib/i18n.jsx'

// Legacy ellipse fallback for non-stadium bookings (cinema/bus/train) or bookings without bowl data.
const GATES = { A: [30, 130], B: [160, 20], C: [290, 130], D: [160, 240] }
const ANGLE = { A: 180, B: 270, C: 0, D: 90 }
const at = (deg, rx, ry) => [160 + rx * Math.cos((deg * Math.PI) / 180), 130 + ry * Math.sin((deg * Math.PI) / 180)]

function LegacyRouteGuide({ booking, startEmergency = false, startAccess = 'stairs' }) {
  const seat = booking.seats?.[0]?.label || 'your seat'
  const home = /Gate ([A-D])/.exec(booking.meta?.gate || '')?.[1] || 'A'
  const [access, setAccess] = useState(startAccess)
  const [emergency, setEmergency] = useState(startEmergency)
  const [blocked, setBlocked] = useState('')

  // seat position is derived from the label so it stays the same on every visit
  const hash = [...seat].reduce((n, c) => n + c.charCodeAt(0), 0)
  const seatDeg = ANGLE[home] + (hash % 61) - 30
  const dist = (g) => Math.abs(((ANGLE[g] - seatDeg + 540) % 360) - 180)
  const gate = emergency ? Object.keys(GATES).filter((g) => g !== blocked).sort((a, b) => dist(a) - dist(b))[0] : home

  const delta = ((seatDeg - ANGLE[gate] + 540) % 360) - 180
  const arc = Array.from({ length: 9 }, (_, i) => at(ANGLE[gate] + (delta * i) / 8, 108, 88))
  const points = [GATES[gate], ...arc, at(seatDeg, 82, 66)]
  if (emergency) points.reverse()
  const way = { stairs: 'stairs', ramp: 'wheelchair ramp', escalator: 'escalator' }[access]
  const side = delta >= 0 ? 'right (clockwise)' : 'left (anti-clockwise)'
  const steps = emergency
    ? [`${seat} se uthein, ${access === 'stairs' ? 'aisle stairs' : way} se concourse par jayein`, `Green line follow karein, Gate ${gate} ki taraf`, `Gate ${gate} emergency exit se bahar niklein. Lift use na karein.`]
    : [`Gate ${gate} se ticket scan karke enter karein`, `Concourse par ${side} chalein`, `Section ke paas ${way} lein`, `${seat} par pohanch gaye`]
  const color = emergency ? '#d0342c' : '#1f8a5b'
  const chip = (on) => `rounded-full border px-3 py-1.5 text-[11px] font-bold ${on ? 'border-transparent bg-navy text-gold' : 'border-line bg-white text-ink'}`

  return (
    <section className="mt-4 rounded-3xl border border-line bg-white p-4">
      <h3 className="font-display text-[20px] text-ink">{emergency ? 'Emergency exit route' : `Gate ${gate} se seat tak`}</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[['stairs', 'Stairs'], ['ramp', '♿ Ramp'], ['escalator', 'Escalator']].map(([id, label]) => (
          <button key={id} className={chip(access === id)} onClick={() => setAccess(id)}>{label}</button>
        ))}
        <button className={chip(emergency)} onClick={() => setEmergency(!emergency)}>🚨 Emergency Exit</button>
        {emergency && (
          <select value={blocked} onChange={(e) => setBlocked(e.target.value)} className={chip(false)} aria-label="Blocked gate">
            <option value="">Koi gate band nahi</option>
            {Object.keys(GATES).map((g) => <option key={g} value={g}>Gate {g} blocked</option>)}
          </select>
        )}
      </div>
      <svg viewBox="0 0 320 260" className="mx-auto mt-3 w-full max-w-md" role="img" aria-label="Stadium route map">
        <ellipse cx="160" cy="130" rx="125" ry="105" fill="#eef0ea" stroke="#c9cec2" />
        <ellipse cx="160" cy="130" rx="58" ry="46" fill="#7fb069" />
        <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="4" strokeDasharray="8 6" strokeLinejoin="round">
          <animate attributeName="stroke-dashoffset" from="28" to="0" dur="1s" repeatCount="indefinite" />
        </polyline>
        {Object.entries(GATES).map(([g, [x, y]]) => (
          <g key={g}>
            <circle cx={x} cy={y} r="13" fill={g === blocked && emergency ? '#d0342c' : g === gate ? color : '#1b2440'} />
            <text x={x} y={y + 4} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{g === blocked && emergency ? '✕' : g}</text>
          </g>
        ))}
        <circle cx={at(seatDeg, 82, 66)[0]} cy={at(seatDeg, 82, 66)[1]} r="6" fill="#e0a526" stroke="#000" />
      </svg>
      <ol className="mt-2 list-decimal pl-5 text-[12px] leading-6 text-ink">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p className="mt-1 text-[10px] text-muted">Demo map: asal venue signage aur staff ki hidayat ko tarjeeh dein.</p>
    </section>
  )
}

export default function RouteGuide({ booking, startEmergency = false, startAccess = 'stairs' }) {
  const t = useT()
  const [access, setAccess] = useState(startAccess)
  const [emergency, setEmergency] = useState(startEmergency)
  const [blocked, setBlocked] = useState('')

  const context = useMemo(() => resolveSeatContext(booking), [booking])
  const route = useMemo(
    () => (context ? buildWalkablePath2D(context, { emergency, blockedCode: blocked }) : null),
    [context, emergency, blocked],
  )

  if (!context || !route) {
    return <LegacyRouteGuide booking={booking} startEmergency={startEmergency} startAccess={startAccess} />
  }

  const { seat, section, gates } = context
  const seatText = `${seat.sectionShort || section.short} · R${seat.row} S${seat.number}`
  const targetGate = route.targetGate
  const color = emergency ? '#d0342c' : '#1f8a5b'
  const chip = (on) =>
    `rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors ${on ? 'border-transparent bg-navy text-gold' : 'border-line bg-white text-ink hover:border-gold-2'}`

  const way = {
    stairs: { en: 'aisle stairs', ur: 'گلیارے کی سیڑھیاں', roman: 'aisle stairs' },
    ramp: { en: 'wheelchair ramp', ur: 'وہیل چیئر ریمپ', roman: 'wheelchair ramp' },
    escalator: { en: 'escalator', ur: 'اسکیلیٹر', roman: 'escalator' },
  }[access]

  const sideText =
    route.concourseSide === 'clockwise'
      ? { en: 'right (clockwise)', ur: 'دائیں (گھڑی کی سمت)', roman: 'right (clockwise)' }
      : { en: 'left (anti-clockwise)', ur: 'بائیں (گھڑی کے الٹ سمت)', roman: 'left (anti-clockwise)' }

  const aisleDir =
    route.walkToAisleSide === 'right'
      ? { en: 'right', ur: 'دائیں', roman: 'right' }
      : { en: 'left', ur: 'بائیں', roman: 'left' }

  const steps = emergency
    ? [
        {
          en: `Leave ${seatText} and walk ${aisleDir.en} along Row ${seat.row} to the section aisle.`,
          ur: `${seatText} سے اٹھیں اور قطار ${seat.row} میں ${aisleDir.ur} طرف گلیارے پر جائیں۔`,
          roman: `${seatText} se uthein aur Row ${seat.row} mein ${aisleDir.roman} taraf aisle par jayein.`,
        },
        {
          en: `Take the ${way.en} up to the outer concourse ring.`,
          ur: `${way.ur} کے ذریعے بیرونی کونکورس رنگ تک جائیں۔`,
          roman: `${way.roman} se bahar concourse ring par jayein.`,
        },
        {
          en: `Follow the red emergency line ${sideText.en} to ${targetGate.label}.`,
          ur: `سرخ ایمرجنسی لائن کے ساتھ ${sideText.ur} چلتے ہوئے ${targetGate.label} تک جائیں۔`,
          roman: `Red emergency line follow karte hue ${sideText.roman} ${targetGate.label} ki taraf jayein.`,
        },
        {
          en: `Exit through ${targetGate.name} (nearest unblocked gate). Do not use lifts.`,
          ur: `${targetGate.name} (قریب ترین کھلا گیٹ) سے باہر نکلیں۔ لفٹ استعمال نہ کریں۔`,
          roman: `${targetGate.name} emergency exit se bahar niklein. Lift use na karein.`,
        },
      ]
    : [
        {
          en: `Scan your QR ticket and enter at ${targetGate.label}.`,
          ur: `${targetGate.label} پر اپنا QR ٹکٹ اسکین کر کے داخل ہوں۔`,
          roman: `${targetGate.label} se ticket scan karke enter karein.`,
        },
        {
          en: `Walk ${sideText.en} along the outer concourse (~${route.distanceM} m · ${route.walkMinutes} min walk).`,
          ur: `بیرونی کونکورس پر ${sideText.ur} چلیں (تقریباً ${route.distanceM} میٹر · ${route.walkMinutes} منٹ پیدل)۔`,
          roman: `Outer concourse par ${sideText.roman} chalein (~${route.distanceM} m · ${route.walkMinutes} min walk).`,
        },
        {
          en: `At ${section.name}, take the ${way.en} down into the stand aisle.`,
          ur: `${section.name} کے پاس ${way.ur} سے اسٹینڈ کے گلیارے میں جائیں۔`,
          roman: `${section.name} ke paas ${way.roman} se stand aisle mein jayein.`,
        },
        {
          en: `Turn into Row ${seat.row} and reach ${seatText}.`,
          ur: `قطار ${seat.row} میں مڑیں اور ${seatText} پر پہنچ جائیں۔`,
          roman: `Row ${seat.row} mein mur kar ${seatText} par pohanch jayein.`,
        },
      ]

  const polyPoints = route.points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const [seatX, seatY] = route.seatPoint

  return (
    <section className="mt-4 rounded-3xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-[20px] text-ink">
            {emergency ? (
              <L
                en={`Emergency exit · to ${targetGate.name}`}
                ur={`ایمرجنسی راستہ · ${targetGate.name} تک`}
                roman={`Emergency exit · ${targetGate.name} tak`}
              />
            ) : (
              <L
                en={`${targetGate.name} to ${seatText}`}
                ur={`${targetGate.name} سے ${seatText} تک`}
                roman={`${targetGate.name} se ${seatText} tak`}
              />
            )}
          </h3>
          <p className="mt-0.5 text-[10.5px] text-muted">
            {section.name} · Row {seat.row}, Seat {seat.number} · ≈ {route.distanceM} m ({route.walkMinutes} min)
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[9.5px] font-bold ${emergency ? 'bg-rose/10 text-rose' : 'bg-sage-soft text-sage'}`}
        >
          {targetGate.label}
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {[
          ['stairs', { en: 'Stairs', ur: 'سیڑھیاں', roman: 'Stairs' }],
          ['ramp', { en: '♿ Ramp', ur: '♿ ریمپ', roman: '♿ Ramp' }],
          ['escalator', { en: 'Escalator', ur: 'اسکیلیٹر', roman: 'Escalator' }],
        ].map(([id, label]) => (
          <button key={id} type="button" className={chip(access === id)} onClick={() => setAccess(id)}>
            <L en={label.en} ur={label.ur} roman={label.roman} />
          </button>
        ))}
        <button type="button" className={chip(emergency)} onClick={() => setEmergency(!emergency)}>
          <L en="🚨 Emergency Exit" ur="🚨 ایمرجنسی راستہ" roman="🚨 Emergency Exit" />
        </button>
        {emergency && (
          <select
            value={blocked}
            onChange={(e) => setBlocked(e.target.value)}
            className={chip(false)}
            aria-label={t('Blocked gate', 'بند گیٹ', 'Blocked gate')}
          >
            <option value="">{t('No gate blocked', 'کوئی گیٹ بند نہیں', 'Koi gate band nahi')}</option>
            {gates.map((g) => (
              <option key={g.code} value={g.code}>
                {t(`${g.name} blocked`, `${g.name} بند ہے`, `${g.name} blocked`)}
              </option>
            ))}
          </select>
        )}
      </div>

      <svg viewBox="0 0 320 260" className="mx-auto mt-3 w-full max-w-md" role="img" aria-label={t('Stadium walkable route map', 'اسٹیڈیم پیدل راستہ نقشہ', 'Stadium route map')}>
        {/* Outer concourse plaza */}
        <ellipse cx="160" cy="130" rx="134" ry="111" fill="#f3f1eb" stroke="#c9cec2" />
        {/* Walkable concourse ring */}
        <ellipse cx="160" cy="130" rx="112" ry="92" fill="none" stroke="#d9d6cc" strokeWidth="8" />
        {/* Real stand arcs */}
        {route.sectionArcs.map((arc) => (
          <polygon
            key={arc.id}
            points={arc.points}
            fill={arc.active ? '#dbe9e2' : '#e3e2db'}
            stroke={arc.active ? '#7fb2a3' : '#cfcdc4'}
            strokeWidth={arc.active ? '1.3' : '0.8'}
          />
        ))}
        {/* Field */}
        <ellipse cx="160" cy="130" rx="57" ry="44" fill="#6ea562" />
        <rect x="150" y="126" width="20" height="8" rx="1.5" fill="#d9c39a" />
        {/* Animated walkable route line */}
        <polyline
          points={polyPoints}
          fill="none"
          stroke="#ffffff"
          strokeWidth="6.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          opacity="0.85"
        />
        <polyline
          points={polyPoints}
          fill="none"
          stroke={color}
          strokeWidth="3.8"
          strokeDasharray="7 5"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <animate attributeName="stroke-dashoffset" from={emergency ? '0' : '24'} to={emergency ? '24' : '0'} dur="1s" repeatCount="indefinite" />
        </polyline>
        {/* Real gates */}
        {route.gatePins.map((g) => {
          const isBlocked = emergency && g.code === blocked
          const isTarget = g.code === targetGate.code
          return (
            <g key={g.code}>
              <title>{g.label}</title>
              <circle
                cx={g.x}
                cy={g.y}
                r={isTarget ? 12.5 : 10}
                fill={isBlocked ? '#d0342c' : isTarget ? color : '#1b2440'}
                stroke={isTarget ? '#fff' : 'none'}
                strokeWidth={isTarget ? '2' : '0'}
              />
              <text
                x={g.x}
                y={g.y + 3.5}
                textAnchor="middle"
                fill="#fff"
                fontSize={isTarget ? '10.5' : '9'}
                fontWeight="700"
              >
                {isBlocked ? '✕' : g.code}
              </text>
            </g>
          )
        })}
        {/* Real seat pin */}
        <circle cx={seatX} cy={seatY} r="7.5" fill={color} opacity="0.25" />
        <circle cx={seatX} cy={seatY} r="4.8" fill="#e0a526" stroke="#0b1d3a" strokeWidth="1.5" />
      </svg>

      <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-[12px] leading-6 text-ink">
        {steps.map((s, idx) => (
          <li key={idx}>
            <L en={s.en} ur={s.ur} roman={s.roman} />
          </li>
        ))}
      </ol>
      <p className="mt-1.5 text-[10px] text-muted">
        <L
          en="Demo map: follow actual venue signage and steward instructions on match day."
          ur="ڈیمو نقشہ: میچ کے دن اصل اسٹیڈیم کے بورڈز اور عملے کی ہدایات پر عمل کریں۔"
          roman="Demo map: asal venue signage aur staff ki hidayat ko tarjeeh dein."
        />
      </p>
    </section>
  )
}

export function TravelGuide({ booking }) {
  const g = booking.meta?.gate || ''
  const kind = /^Coach/.test(g) ? 'train' : /^Check-in/.test(g) ? 'flight' : 'bus'
  const S = {
    bus: [['Arrive 30 minutes early at the boarding point.', 'Boarding point par 30 منٹ پہلے پہنچیں۔', 'Boarding point par 30 minute pehle pohanchein.'], ['Show the QR ticket to the conductor.', 'کنڈکٹر کو QR ٹکٹ دکھائیں۔', 'Conductor ko QR ticket dikhayein.'], ['Walk to your seat number and sit.', 'اپنی سیٹ نمبر پر بیٹھیں۔', 'Apni seat number par baithein.']],
    train: [['Find your coach number on the platform board.', 'پلیٹ فارم بورڈ پر اپنی بوگی کا نمبر دیکھیں۔', 'Platform board par apni coach dekhein.'], ['Board through the door nearest your coach.', 'اپنی بوگی کے قریب دروازے سے سوار ہوں۔', 'Apni coach ke qareeb darwaze se sawar hon.'], ['Walk to your seat number.', 'اپنی سیٹ نمبر پر جائیں۔', 'Apni seat number par jayein.']],
    flight: [['Go to the check-in desk and drop your bags.', 'چیک اِن ڈیسک پر سامان جمع کروائیں۔', 'Check-in desk par saman jama karwayein.'], ['Pass security and walk to your gate.', 'سیکیورٹی کے بعد اپنے گیٹ پر جائیں۔', 'Security ke baad apne gate par jayein.'], ['Board and find your seat row.', 'سوار ہو کر اپنی رو تلاش کریں۔', 'Sawar ho kar apni row dhoondein.']],
  }[kind]
  const E = {
    bus: ['Know where the rear door and the emergency window are. In an emergency stay calm, follow the conductor and use the nearest door or marked window.', 'پچھلا دروازہ اور ہنگامی کھڑکی پہلے دیکھ لیں۔ ہنگامی صورت میں پرسکون رہیں، کنڈکٹر کی بات مانیں۔', 'Pichla darwaza aur emergency window pehle dekh lein. Emergency mein pursukoon rahein, conductor ki baat manein.'],
    train: ['Note the doors at both ends of your coach. In an emergency follow the guard and use the nearest door. Do not pull the chain without need.', 'اپنی بوگی کے دونوں سروں کے دروازے دیکھ لیں۔ ہنگامی صورت میں گارڈ کی ہدایت پر عمل کریں۔', 'Apni coach ke dono sirun ke darwaze dekh lein. Emergency mein guard ki hidayat par amal karein.'],
    flight: ['Count the rows to your nearest exit and listen to the crew briefing. In an emergency leave belongings and follow the crew.', 'اپنی قریبی ایمرجنسی ایگزٹ تک رو گن لیں اور عملے کی ہدایت سنیں۔', 'Apni qareebi exit tak rows ginn lein aur crew ki hidayat sunein.'],
  }[kind]
  return (
    <section className="mt-4 rounded-3xl border border-line bg-white p-4">
      <L as="h3" stack className="font-display text-[20px] text-ink" en="Your journey" ur="آپ کا سفر" roman="Aap ka safar" />
      <ol className="mt-2 list-decimal px-5 text-[12px] leading-6 text-ink">{S.map(([en, ur, roman], i) => <L key={i} as="li" stack en={en} ur={ur} roman={roman} />)}</ol>
      <div className="mt-3 rounded-2xl bg-rose/10 p-3 text-[12px] font-semibold text-rose"><L stack en={'🚨 ' + E[0]} ur={'🚨 ' + E[1]} roman={'🚨 ' + E[2]} /></div>
    </section>
  )
}

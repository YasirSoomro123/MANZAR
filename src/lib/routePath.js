import { VENUES, venueById } from '../data/venues.js'
import { buildSeatMap } from './seatEngine.js'
import { parseBowlSeatLabel } from './inventory.js'

const DEG = Math.PI / 180

function normalizeAngleDeg(deg) {
  return ((deg % 360) + 360) % 360
}

function signedAngleDeltaDeg(fromDeg, toDeg) {
  return ((toDeg - fromDeg + 540) % 360) - 180
}

function gateShortCode(gateName = '') {
  const m = /Gate\s+([A-Z])/i.exec(String(gateName))
  return m ? m[1].toUpperCase() : String(gateName).trim().slice(0, 1).toUpperCase() || 'A'
}

export function resolveVenueForBooking(booking) {
  if (!booking) return null
  if (booking.venueId || booking.meta?.venueId) {
    const byId = venueById(booking.venueId || booking.meta?.venueId)
    if (byId?.bowl) return byId
  }
  const venueName = String(booking.venue || '').trim().toLowerCase()
  if (!venueName) return null
  return (
    VENUES.find(
      (v) =>
        v.bowl &&
        (v.name.toLowerCase() === venueName || v.shortName.toLowerCase() === venueName),
    ) || null
  )
}

export function getVenueGates(venue) {
  if (!venue?.sections?.length) return []
  return venue.sections
    .map((sec) => {
      const midAngleDeg = (sec.a0 + sec.a1) / 2
      return {
        code: gateShortCode(sec.gate),
        name: sec.gate,
        label: sec.gateLabel || sec.gate,
        sectionId: sec.id,
        sectionName: sec.name,
        sectionShort: sec.short,
        midAngleDeg: normalizeAngleDeg(midAngleDeg),
        midAngleRad: midAngleDeg * DEG,
        a0: sec.a0,
        a1: sec.a1,
      }
    })
    .sort((a, b) => a.code.localeCompare(b.code))
}

// Resolves a real stadium seat object (section, row, number, angle, x, y, z, gate, gateLabel)
// from a booking's saved seat data or, for legacy/seeded bookings, from the venue's buildSeatMap.
export function resolveSeatContext(booking) {
  const venue = resolveVenueForBooking(booking)
  if (!venue?.bowl) return null

  const firstSeat = booking?.seats?.[0]
  if (!firstSeat) return null

  const seatMap = buildSeatMap(venue)
  if (!seatMap) return null

  let seat = null
  const candidateId = firstSeat.bowlSeatId || (firstSeat.sectionId && firstSeat.row && firstSeat.number ? `${firstSeat.sectionId}-${firstSeat.row}-${firstSeat.number}` : firstSeat.id)
  if (candidateId && seatMap.byId.has(candidateId)) {
    seat = seatMap.byId.get(candidateId)
  }

  if (!seat && firstSeat.label) {
    const parsed = parseBowlSeatLabel(firstSeat.label)
    if (parsed) {
      const section = venue.sections.find(
        (s) =>
          s.id.toLowerCase() === parsed.sectionKey ||
          s.short.toLowerCase() === parsed.sectionKey ||
          s.name.toLowerCase() === parsed.sectionKey,
      )
      if (section) {
        seat = seatMap.byId.get(`${section.id}-${parsed.row}-${parsed.number}`) || null
      }
    }
  }

  // Fallback if booking saved real section/row/number/angle directly
  if (!seat && firstSeat.sectionId && typeof firstSeat.angle === 'number') {
    seat = {
      id: firstSeat.id || `${firstSeat.sectionId}-${firstSeat.row || 1}-${firstSeat.number || 1}`,
      sectionId: firstSeat.sectionId,
      sectionName: firstSeat.sectionName || firstSeat.type || firstSeat.sectionId,
      sectionShort: firstSeat.sectionShort || firstSeat.sectionName || firstSeat.sectionId,
      row: firstSeat.row || 1,
      number: firstSeat.number || 1,
      angle: firstSeat.angle,
      x: firstSeat.x ?? 0,
      y: firstSeat.y ?? venue.bowl.baseY,
      z: firstSeat.z ?? 0,
      gate: firstSeat.gate || booking.meta?.gate || 'Gate A',
      gateLabel: firstSeat.gateLabel || booking.meta?.gateLabel || booking.meta?.gate || 'Gate A',
    }
  }

  if (!seat) return null

  const section = venue.sections.find((s) => s.id === seat.sectionId) || venue.sections[0]
  const gates = getVenueGates(venue)

  // Always preserve the gate assigned at booking time if saved
  const savedGateRaw = firstSeat.gate || booking.meta?.gate || seat.gate
  const savedCode = gateShortCode(savedGateRaw)
  const homeGate = gates.find((g) => g.code === savedCode) || gates.find((g) => g.sectionId === section?.id) || gates[0]

  return {
    venue,
    seat: {
      ...seat,
      gate: firstSeat.gate || seat.gate || homeGate?.name || 'Gate A',
      gateLabel: firstSeat.gateLabel || booking.meta?.gateLabel || seat.gateLabel || homeGate?.label || 'Gate A',
    },
    section,
    gates,
    homeGate,
  }
}

// Assigns a deterministic real bowl seat when a user books a stadium event from the 2D grid
// (without coming from the 3D bowl first), so every stadium ticket has a real section and gate.
export function assignBowlSeatForGrid(venueId, optionId, gridSeat, index = 0) {
  const venue = venueById(venueId)
  if (!venue?.bowl || !venue?.sections?.length) return null

  const tierToSections = {
    vip: ['pavilion'],
    premium: ['east', 'north', 'south'],
    general: ['se', 'sw', 'nw', 'ne'],
  }
  const preferredIds = tierToSections[optionId] || venue.sections.map((s) => s.id)
  const pool = venue.sections.filter((s) => preferredIds.includes(s.id))
  const candidates = pool.length ? pool : venue.sections

  const rowNum = Number(gridSeat?.row) || index + 1
  const colNum = Number(gridSeat?.col) || index + 1
  const secIndex = (Math.max(0, rowNum - 1) + Math.floor((Math.max(1, colNum) - 1) / 8)) % candidates.length
  const section = candidates[secIndex]

  const seatMap = buildSeatMap(venue)
  if (!seatMap) return null

  const clampedRow = Math.min(section.rows, Math.max(1, rowNum))
  const rowSeats = seatMap.seats.filter((s) => s.sectionId === section.id && s.row === clampedRow)
  if (!rowSeats.length) return null
  const seat = rowSeats[(Math.max(1, colNum) - 1) % rowSeats.length]

  return {
    bowlSeatId: seat.id,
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
  }
}

export function pickTargetGate(gates, seatAngleDeg, homeGate, { emergency = false, blockedCode = '' } = {}) {
  if (!gates?.length) return null
  if (!emergency) return homeGate || gates[0]
  const open = gates.filter((g) => g.code !== blockedCode)
  const pool = open.length ? open : gates
  return pool
    .slice()
    .sort((a, b) => Math.abs(signedAngleDeltaDeg(seatAngleDeg, a.midAngleDeg)) - Math.abs(signedAngleDeltaDeg(seatAngleDeg, b.midAngleDeg)))[0]
}

// Picks the radial aisle edge (a0 or a1) on the seat's section that leads best toward targetGateDeg.
function pickAisleAngleDeg(section, seatAngleDeg, targetGateDeg) {
  const aisleStart = section.a0 + 0.5
  const aisleEnd = section.a1 - 0.5
  const dToStart = Math.abs(signedAngleDeltaDeg(seatAngleDeg, aisleStart))
  const dToEnd = Math.abs(signedAngleDeltaDeg(seatAngleDeg, aisleEnd))
  const startTotal = dToStart + Math.abs(signedAngleDeltaDeg(aisleStart, targetGateDeg))
  const endTotal = dToEnd + Math.abs(signedAngleDeltaDeg(aisleEnd, targetGateDeg))
  return startTotal <= endTotal ? aisleStart : aisleEnd
}

// Finds the two real open exit corridor gaps on either side of a section
// (between adjacent stands) and picks the one minimizing total walk distance to the target gate.
function pickExitCorridor(section, venue, seatDeg, targetGateDeg) {
  const ordered = venue.sections
    .map((s) => {
      const a0 = normalizeAngleDeg(s.a0)
      const a1 = normalizeAngleDeg(s.a1)
      const mid = normalizeAngleDeg((s.a0 + s.a1) / 2)
      return { sec: s, a0, a1, mid }
    })
    .sort((x, y) => x.mid - y.mid)

  const idx = ordered.findIndex((item) => item.sec.id === section.id)
  const prev = ordered[(idx - 1 + ordered.length) % ordered.length]
  const next = ordered[(idx + 1) % ordered.length]

  const gapBeforeSpan = ((section.a0 - prev.sec.a1) % 360 + 360) % 360
  const gapBeforeDeg = normalizeAngleDeg(prev.sec.a1 + gapBeforeSpan / 2)

  const gapAfterSpan = ((next.sec.a0 - section.a1) % 360 + 360) % 360
  const gapAfterDeg = normalizeAngleDeg(section.a1 + gapAfterSpan / 2)

  const aisleStartDeg = normalizeAngleDeg(section.a0 + 0.5)
  const aisleEndDeg = normalizeAngleDeg(section.a1 - 0.5)

  const costBefore =
    Math.abs(signedAngleDeltaDeg(seatDeg, aisleStartDeg)) +
    Math.abs(signedAngleDeltaDeg(gapBeforeDeg, targetGateDeg))
  const costAfter =
    Math.abs(signedAngleDeltaDeg(seatDeg, aisleEndDeg)) +
    Math.abs(signedAngleDeltaDeg(gapAfterDeg, targetGateDeg))

  if (costBefore <= costAfter) {
    return { aisleDeg: aisleStartDeg, gapDeg: gapBeforeDeg }
  }
  return { aisleDeg: aisleEndDeg, gapDeg: gapAfterDeg }
}

// Computes the real ground-level walkable 3D path (never climbs over a wall):
// seat -> row curve to side aisle -> DOWN the aisle stairs to ground level
// -> THROUGH the open ground-level corridor gap between stands
// -> along the outer ground concourse ring -> straight to the plaza Exit Gate archway.
export function buildWalkablePath3D(seat, venue, targetGate = null) {
  if (!seat || !venue?.bowl || !venue?.sections?.length) return null
  const bowl = venue.bowl
  const section = venue.sections.find((s) => s.id === seat.sectionId)
  if (!section) return null

  const gates = getVenueGates(venue)
  const gate =
    targetGate ||
    gates.find((g) => g.name === seat.gate || g.code === gateShortCode(seat.gate)) ||
    gates.find((g) => g.sectionId === section.id) ||
    gates[0]

  const seatDeg = normalizeAngleDeg(seat.angle / DEG)
  const { aisleDeg, gapDeg } = pickExitCorridor(section, venue, seatDeg, gate.midAngleDeg)
  const maxRows = Math.max(...venue.sections.map((s) => s.rows))
  const outerA = bowl.seatA + maxRows * bowl.rowDepth + 0.3
  const outerB = bowl.seatB + maxRows * bowl.rowDepth + 0.3

  const rowA = bowl.seatA + (seat.row - 1) * bowl.rowDepth
  const rowB = bowl.seatB + (seat.row - 1) * bowl.rowDepth
  const rowY = seat.y + 0.56

  // Bottom of the aisle stairs (Row 1 front edge down to ground level walkway)
  const frontA = bowl.seatA - 1.4
  const frontB = bowl.seatB - 1.4
  const groundY = 0.52

  const concourseA = outerA + 5.6
  const concourseB = outerB + 5.2

  const gateA = outerA + 13.5
  const gateB = outerB + 12.2

  const points = []
  const pushEllipsePt = (a, b, deg, y) => {
    const rad = deg * DEG
    points.push([a * Math.cos(rad), y, b * Math.sin(rad)])
  }

  // 1) Seat position
  points.push([seat.x, rowY, seat.z])

  // 2) Walk laterally along the row curve to the side aisle
  const rowDelta = signedAngleDeltaDeg(seatDeg, aisleDeg)
  const rowSteps = Math.max(3, Math.ceil(Math.abs(rowDelta) / 4))
  for (let i = 1; i <= rowSteps; i += 1) {
    pushEllipsePt(rowA, rowB, seatDeg + (rowDelta * i) / rowSteps, rowY)
  }

  // 3) Walk DOWN the aisle stairs toward Row 1 (descending from seat height to ground level)
  const downSteps = Math.max(4, Math.ceil(seat.row / 2))
  for (let i = 1; i <= downSteps; i += 1) {
    const f = i / downSteps
    const a = rowA + (bowl.seatA - rowA) * f
    const b = rowB + (bowl.seatB - rowB) * f
    const y = rowY + (bowl.baseY + 0.45 - rowY) * f
    pushEllipsePt(a, b, aisleDeg, y)
  }

  // Step off the bottom stair onto the pitch-side ground apron, then shift into the open gap corridor
  pushEllipsePt(frontA, frontB, aisleDeg, groundY)
  pushEllipsePt(frontA, frontB, gapDeg, groundY)

  // 4) Walk straight OUT through the open ground-level exit corridor between the two stands
  const corridorSteps = 6
  for (let i = 1; i <= corridorSteps; i += 1) {
    const f = i / corridorSteps
    const a = frontA + (concourseA - frontA) * f
    const b = frontB + (concourseB - frontB) * f
    pushEllipsePt(a, b, gapDeg, groundY)
  }

  // 5) Follow the outer ground-level concourse arc to the assigned Gate angle
  const arcDelta = signedAngleDeltaDeg(gapDeg, gate.midAngleDeg)
  const arcSteps = Math.max(5, Math.ceil(Math.abs(arcDelta) / 5))
  for (let i = 1; i <= arcSteps; i += 1) {
    pushEllipsePt(concourseA, concourseB, gapDeg + (arcDelta * i) / arcSteps, groundY)
  }

  // 6) Final straight approach into the ground-level plaza Exit Gate archway
  const gatePos = [gateA * Math.cos(gate.midAngleRad), groundY, gateB * Math.sin(gate.midAngleRad)]
  points.push(gatePos)

  let distanceM = 0
  for (let i = 1; i < points.length; i += 1) {
    distanceM += Math.hypot(
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
      points[i][2] - points[i - 1][2],
    )
  }

  const walkMinutes = Math.max(1, Math.round(distanceM / 65))
  const side = arcDelta >= 0 ? 'clockwise' : 'counter-clockwise'

  return {
    points,
    gate,
    portalPosition: gatePos,
    gatePosition: gatePos,
    aisleAngleDeg: normalizeAngleDeg(aisleDeg),
    gapAngleDeg: normalizeAngleDeg(gapDeg),
    distanceM: Math.round(distanceM),
    walkMinutes,
    side,
  }
}

// Computes the real walkable 2D SVG path (mapped directly from the venue's real bowl angles and row radius).
export function buildWalkablePath2D(context, { emergency = false, blockedCode = '' } = {}) {
  const { venue, seat, section, gates, homeGate } = context
  const cx = 160
  const cy = 130
  const at = (deg, rx, ry) => [cx + rx * Math.cos(deg * DEG), cy + ry * Math.sin(deg * DEG)]

  const seatDeg = normalizeAngleDeg(seat.angle / DEG)
  const targetGate = pickTargetGate(gates, seatDeg, homeGate, { emergency, blockedCode })
  const aisleDeg = pickAisleAngleDeg(section, seatDeg, targetGate.midAngleDeg)

  const maxRows = Math.max(...venue.sections.map((s) => s.rows))
  const rowFrac = Math.min(1, Math.max(0, (seat.row - 1) / Math.max(1, maxRows - 1)))
  const seatRx = 68 + rowFrac * 26
  const seatRy = 54 + rowFrac * 22
  const backRx = 97
  const backRy = 79
  const concRx = 112
  const concRy = 92
  const gateRx = 130
  const gateRy = 107

  const path = []

  // Seat -> lateral along row -> aisle
  path.push(at(seatDeg, seatRx, seatRy))
  const rowDelta = signedAngleDeltaDeg(seatDeg, aisleDeg)
  const rowSteps = Math.max(2, Math.ceil(Math.abs(rowDelta) / 6))
  for (let i = 1; i <= rowSteps; i += 1) {
    path.push(at(seatDeg + (rowDelta * i) / rowSteps, seatRx, seatRy))
  }

  // Aisle radial out -> back of stand -> concourse ring
  path.push(at(aisleDeg, backRx, backRy))
  path.push(at(aisleDeg, concRx, concRy))

  // Concourse arc -> gate angle
  const arcDelta = signedAngleDeltaDeg(aisleDeg, targetGate.midAngleDeg)
  const arcSteps = Math.max(4, Math.ceil(Math.abs(arcDelta) / 8))
  for (let i = 1; i <= arcSteps; i += 1) {
    path.push(at(aisleDeg + (arcDelta * i) / arcSteps, concRx, concRy))
  }

  // Out to gate
  path.push(at(targetGate.midAngleDeg, gateRx, gateRy))

  // Entry mode flows Gate -> Concourse -> Aisle -> Seat; emergency flows Seat -> Gate.
  if (!emergency) path.reverse()

  const gatePins = gates.map((g) => {
    const [x, y] = at(g.midAngleDeg, gateRx, gateRy)
    return { ...g, x, y }
  })

  const sectionArcs = venue.sections.map((sec) => {
    const steps = 16
    const outerPts = []
    const innerPts = []
    const secOuterFrac = Math.min(1, sec.rows / maxRows)
    const oRx = 68 + secOuterFrac * 26
    const oRy = 54 + secOuterFrac * 22
    for (let i = 0; i <= steps; i += 1) {
      const deg = sec.a0 + ((sec.a1 - sec.a0) * i) / steps
      outerPts.push(at(deg, oRx, oRy).map((n) => n.toFixed(1)).join(','))
    }
    for (let i = steps; i >= 0; i -= 1) {
      const deg = sec.a0 + ((sec.a1 - sec.a0) * i) / steps
      innerPts.push(at(deg, 65, 51).map((n) => n.toFixed(1)).join(','))
    }
    return {
      id: sec.id,
      active: sec.id === section.id,
      points: [...outerPts, ...innerPts].join(' '),
      labelPos: at((sec.a0 + sec.a1) / 2, 81, 66),
    }
  })

  const [sx, sy] = at(seatDeg, seatRx, seatRy)
  const metrics = buildWalkablePath3D(seat, venue, targetGate)
  const walkToAisleSide = rowDelta >= 0 ? 'right' : 'left'
  const concourseSide = emergency
    ? arcDelta >= 0
      ? 'clockwise'
      : 'anti-clockwise'
    : arcDelta >= 0
      ? 'anti-clockwise'
      : 'clockwise'

  return {
    points: path,
    seatPoint: [sx, sy],
    gatePins,
    sectionArcs,
    targetGate,
    aisleDeg,
    walkToAisleSide,
    concourseSide,
    distanceM: metrics?.distanceM || 0,
    walkMinutes: metrics?.walkMinutes || 1,
  }
}

const DEG = Math.PI / 180

export const STATUS_COLORS = {
  available: '#7fb2a3',
  pending: '#d97706',
  held: '#e7a23c',
  sold: '#cec7ba',
  selected: '#0a2a56',
  hovered: '#b7ddce',
}

export const STATUS_LABELS = {
  available: 'Available',
  pending: 'Pending approval',
  held: 'On hold',
  sold: 'Booked / Sold',
  selected: 'Selected',
}

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function hash01(str) {
  return hashString(str) / 4294967295
}

function ellipseArcLength(a, b, t0, t1, steps = 32) {
  let length = 0
  let px = a * Math.cos(t0)
  let pz = b * Math.sin(t0)
  for (let i = 1; i <= steps; i += 1) {
    const t = t0 + ((t1 - t0) * i) / steps
    const x = a * Math.cos(t)
    const z = b * Math.sin(t)
    length += Math.hypot(x - px, z - pz)
    px = x
    pz = z
  }
  return length
}

function ellipseNormal(a, b, t) {
  const nx = Math.cos(t) / a
  const nz = Math.sin(t) / b
  const len = Math.hypot(nx, nz) || 1
  return { x: nx / len, z: nz / len }
}

export function buildSeatMap(venue) {
  if (!venue?.bowl || !venue?.sections?.length) return null

  const bowl = venue.bowl
  const seats = []
  const byId = new Map()
  const sectionMeta = []

  for (const section of venue.sections) {
    const t0 = section.a0 * DEG
    const t1 = section.a1 * DEG
    const meanRadius = (bowl.seatA + bowl.seatB) / 2
    const pad = 1.15 / meanRadius
    const perRow = []
    const sectionSeats = []
    let sectionAvailable = 0
    let sectionTotal = 0
    let sectionSold = 0
    let sectionHeld = 0

    for (let row = 1; row <= section.rows; row += 1) {
      const a = bowl.seatA + (row - 1) * bowl.rowDepth
      const b = bowl.seatB + (row - 1) * bowl.rowDepth
      const arc = ellipseArcLength(a, b, t0 + pad, t1 - pad)
      const count = Math.max(5, Math.floor((arc - 0.6) / bowl.seatGap))
      const step = (t1 - t0 - pad * 2) / count
      const y = bowl.baseY + (row - 1) * bowl.rowRise + 0.02

      perRow.push(count)

      for (let i = 0; i < count; i += 1) {
        const seatNo = i + 1
        const t = t0 + pad + (i + 0.5) * step
        const x = a * Math.cos(t)
        const z = b * Math.sin(t)
        const n = ellipseNormal(a, b, t)
        const ry = Math.atan2(-n.x, -n.z)

        const local = hash01(`${venue.seed}|${section.id}|${row}|${seatNo}`)
        const cluster = hash01(
          `${venue.seed}|${section.id}|${Math.floor(row / 4)}|${Math.floor(seatNo / 11)}`,
        )
        const score = cluster * 0.34 + local * 0.66

        const accessible =
          Boolean(section.accessible) &&
          row <= 2 &&
          (seatNo <= 2 || seatNo >= count - 1)

        const id = `${section.id}-${row}-${seatNo}`
        sectionSeats.push({
          score,
          seat: {
            id,
            sectionId: section.id,
            sectionName: section.name,
            sectionShort: section.short,
            tier: section.tier,
            gate: section.gate,
            gateLabel: section.gateLabel,
            row,
            number: seatNo,
            price: section.price,
            status: 'available',
            accessible,
            angle: t,
            x,
            y,
            z,
            ry,
          },
        })
      }
    }

    sectionSeats.sort((a, b) => a.score - b.score)
    const soldTarget = Math.round(sectionSeats.length * section.occupancy)
    const heldTarget = Math.max(2, Math.round(sectionSeats.length * 0.018))
    let heldCount = 0

    sectionSeats.forEach((entry, index) => {
      const seat = entry.seat
      if (index < soldTarget) {
        seat.status = 'sold'
      } else if (heldCount < heldTarget && hash01(`${seat.id}|hold`) > 0.82) {
        seat.status = 'held'
        heldCount += 1
      }
      if (seat.accessible) seat.status = 'available'

      seats.push(seat)
      byId.set(seat.id, seat)
      sectionTotal += 1
      if (seat.status === 'available') sectionAvailable += 1
      else if (seat.status === 'sold') sectionSold += 1
      else sectionHeld += 1
    })

    sectionMeta.push({
      ...section,
      seats: sectionTotal,
      available: sectionAvailable,
      sold: sectionSold,
      held: sectionHeld,
      availablePct: sectionTotal ? Math.round((sectionAvailable / sectionTotal) * 100) : 0,
      minRowSeats: Math.min(...perRow),
      maxRowSeats: Math.max(...perRow),
      midAngle: ((section.a0 + section.a1) / 2) * DEG,
    })
  }

  const total = seats.length
  const available = sectionMeta.reduce((sum, s) => sum + s.available, 0)
  const sold = sectionMeta.reduce((sum, s) => sum + s.sold, 0)
  const held = sectionMeta.reduce((sum, s) => sum + s.held, 0)

  return {
    venue,
    seats,
    byId,
    sections: sectionMeta,
    stats: {
      total,
      available,
      sold,
      held,
      availablePct: total ? Math.round((available / total) * 100) : 0,
      accessible: seats.filter((s) => s.accessible).length,
      minPrice: Math.min(...venue.sections.map((s) => s.price)),
      maxPrice: Math.max(...venue.sections.map((s) => s.price)),
    },
  }
}

export const COLOR_VARIANTS = {
  available: [
    [0.24, 0.58, 0.48],
    [0.20, 0.54, 0.44],
    [0.28, 0.62, 0.52],
    [0.22, 0.56, 0.46],
  ],
  sold: [
    [0.54, 0.50, 0.46],
    [0.49, 0.46, 0.42],
    [0.58, 0.54, 0.50],
  ],
  pending: [
    [0.95, 0.58, 0.14],
    [0.90, 0.52, 0.10],
  ],
  held: [
    [0.94, 0.72, 0.24],
    [0.90, 0.68, 0.20],
  ],
  selected: [[0.04, 0.15, 0.38]],
}

export function seatColor(seat, selected, hovered) {
  const key = selected ? 'selected' : hovered ? 'hovered' : seat.status
  if (key === 'hovered') return [0.72, 0.87, 0.81]
  const variants = COLOR_VARIANTS[key] || COLOR_VARIANTS.available
  const idx = hashString(`${seat.id}|c`) % variants.length
  return variants[idx]
}

export function formatRs(amount) {
  return `Rs ${Number(amount).toLocaleString('en-PK')}`
}

export function sectionCameraTarget(section, bowl) {
  const midRow = Math.max(3, Math.round(section.rows * 0.5))
  const a = bowl.seatA + (midRow - 1) * bowl.rowDepth
  const b = bowl.seatB + (midRow - 1) * bowl.rowDepth
  const t = section.midAngle
  const x = a * Math.cos(t)
  const z = b * Math.sin(t)
  const y = bowl.baseY + (midRow - 1) * bowl.rowRise
  return {
    target: [x, y + 2, z],
    position: [x * 0.18, y + 26, z * 0.18],
    fov: 44,
  }
}

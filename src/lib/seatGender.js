// Marks sold/pending travel seats with passenger gender ('m' | 'f') WITHOUT mutating input objects.
// Real SQLite database gender always wins; seeded baseline sold seats get a deterministic demo gender.
export function markSeatGenders(map, bookings, itemId, optionId, dbGenderBySeatId = {}) {
  if (!map) return map
  const g = { ...dbGenderBySeatId }
  ;(bookings || []).forEach((b) => {
    if (b.status === 'cancelled' || b.itemId !== itemId || b.optionId !== optionId) return
    ;(b.attendees || []).forEach((a) => {
      if (a.seatId && !g[a.seatId] && a.gender) {
        g[a.seatId] = /^f/i.test(a.gender) ? 'f' : 'm'
      }
    })
  })

  const seats = map.seats.map((s) => {
    if (s.status !== 'sold' && s.status !== 'pending') {
      if (!s.bookedBy) return s
      const { bookedBy: _removed, ...rest } = s
      return rest
    }
    if (s.bookedBy) return s
    if (g[s.id]) return { ...s, bookedBy: g[s.id] }
    if (g[s.label]) return { ...s, bookedBy: g[s.label] }
    let h = 0
    for (const ch of s.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    return { ...s, bookedBy: h % 5 < 2 ? 'f' : 'm' }
  })

  const byId = new Map(seats.map((s) => [s.id, s]))
  const rows = map.rows.map((row) => ({
    ...row,
    cells: row.cells.map((cell) =>
      cell.type === 'seat' ? { ...cell, seat: byId.get(cell.seat.id) || cell.seat } : cell,
    ),
  }))

  return { ...map, seats, rows }
}

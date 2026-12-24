import { useEffect, useState } from 'react'
import { api } from './api.js'

export const HOLD_DURATION_MS = 5 * 60 * 1000
const TAB_OWNER_KEY = 'manzar.tabOwnerId'
const INVENTORY_EVENT = 'manzar:inventory-change'

export function getTabOwnerId() {
  if (typeof window === 'undefined') return 'server'
  try {
    let id = window.sessionStorage.getItem(TAB_OWNER_KEY)
    if (!id) {
      id = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      window.sessionStorage.setItem(TAB_OWNER_KEY, id)
    }
    return id
  } catch {
    return 'tab-fallback'
  }
}

export function gridSeatKey(itemId, optionId, seatId, tripDate = '') {
  return `grid::${itemId || ''}::${optionId || ''}::${tripDate || ''}::${seatId || ''}`
}

export function bowlSeatKey(eventId, seatId) {
  return `bowl::${eventId || ''}::${seatId || ''}`
}

function normalizeText(value = '') {
  return String(value).trim().toLowerCase().replace(/\s+/g, ' ')
}

export function parseBowlSeatLabel(label = '') {
  const match = /^\s*(.+?)\s+R(\d+)\s+S(\d+)\s*$/i.exec(String(label))
  if (!match) return null
  return {
    sectionKey: normalizeText(match[1]),
    row: Number(match[2]),
    number: Number(match[3]),
  }
}

export function emitInventoryChange() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(INVENTORY_EVENT))
}

export async function fetchSeatAvailability({ mode = 'grid', itemId = '', optionId = '', tripDate = '', eventId = '', ownerId = getTabOwnerId() }) {
  return api.getSeatAvailability({ mode, itemId, optionId, tripDate, eventId, ownerId })
}

export async function holdSeatsServer({ mode = 'grid', itemId = '', optionId = '', tripDate = '', eventId = '', seatIds = [], durationMs = HOLD_DURATION_MS, ownerId = getTabOwnerId() }) {
  return api.holdSeats({ mode, itemId, optionId, tripDate, eventId, seatIds, durationMs, ownerId })
}

export async function releaseHoldsServer({ mode = 'grid', itemId = '', optionId = '', tripDate = '', eventId = '', seatIds = [], ownerId = getTabOwnerId() }) {
  try {
    return await api.releaseHolds({ mode, itemId, optionId, tripDate, eventId, seatIds, ownerId })
  } catch {
    return null
  }
}

// Applies real-time SQLite database availability overlay to a 2D/3D cabin seat map WITHOUT mutating baseMap.
export function applyGridInventory(map, dbAvailability = null) {
  if (!map) return map

  const statusById = dbAvailability?.statusBySeatId || {}
  const genderById = dbAvailability?.genderBySeatId || {}
  const confirmedSet = new Set(dbAvailability?.confirmedIds || [])
  const pendingSet = new Set(dbAvailability?.pendingIds || [])
  const heldByOthersSet = new Set(dbAvailability?.heldByOthers || [])

  const seats = map.seats.map((seat) => {
    const id = seat.id
    const label = seat.label
    const dbStatus = statusById[id] || statusById[label] || null
    const realGender = genderById[id] || genderById[label] || null

    if (confirmedSet.has(id) || confirmedSet.has(label) || dbStatus === 'confirmed') {
      return {
        ...seat,
        status: 'sold',
        dbStatus: 'confirmed',
        bookedBy: realGender || seat.bookedBy || undefined,
      }
    }
    if (pendingSet.has(id) || pendingSet.has(label) || dbStatus === 'pending') {
      return {
        ...seat,
        status: 'pending',
        dbStatus: 'pending',
        bookedBy: realGender || seat.bookedBy || undefined,
      }
    }
    if (heldByOthersSet.has(id) || heldByOthersSet.has(label) || dbStatus === 'held') {
      return {
        ...seat,
        status: 'held',
        dbStatus: 'held',
      }
    }
    return { ...seat }
  })

  const seatById = new Map(seats.map((s) => [s.id, s]))
  const rows = map.rows.map((row) => ({
    ...row,
    cells: row.cells.map((cell) =>
      cell.type === 'seat' ? { ...cell, seat: seatById.get(cell.seat.id) || cell.seat } : cell,
    ),
  }))

  return { ...map, seats, rows }
}

// Applies real-time SQLite database availability overlay to a 3D stadium seatMap WITHOUT mutating baseSeatMap.
export function applyBowlInventory(seatMap, dbAvailability = null) {
  if (!seatMap) return seatMap
  const confirmedSet = new Set(dbAvailability?.confirmedIds || [])
  const pendingSet = new Set(dbAvailability?.pendingIds || [])
  const heldSet = new Set(dbAvailability?.heldByOthers || [])
  const genderById = dbAvailability?.genderBySeatId || {}

  if (!confirmedSet.size && !pendingSet.size && !heldSet.size) return seatMap

  const byId = new Map()
  const sectionCounts = new Map()
  const seats = seatMap.seats.map((seat) => {
    let next = seat
    const realGender = genderById[seat.id] || undefined
    if (confirmedSet.has(seat.id)) {
      next = { ...seat, status: 'sold', dbStatus: 'confirmed', ...(realGender ? { bookedBy: realGender } : {}) }
    } else if (pendingSet.has(seat.id)) {
      next = { ...seat, status: 'pending', dbStatus: 'pending', ...(realGender ? { bookedBy: realGender } : {}) }
    } else if (heldSet.has(seat.id)) {
      next = { ...seat, status: 'held', dbStatus: 'held' }
    }
    byId.set(next.id, next)
    let counts = sectionCounts.get(next.sectionId)
    if (!counts) {
      counts = { total: 0, available: 0, sold: 0, pending: 0, held: 0 }
      sectionCounts.set(next.sectionId, counts)
    }
    counts.total += 1
    if (next.status === 'available') counts.available += 1
    else if (next.status === 'sold') counts.sold += 1
    else if (next.status === 'pending') counts.pending += 1
    else counts.held += 1
    return next
  })

  const sections = seatMap.sections.map((sec) => {
    const c = sectionCounts.get(sec.id) || { total: sec.seats, available: sec.available, sold: sec.sold, pending: 0, held: sec.held }
    return {
      ...sec,
      seats: c.total,
      available: c.available,
      sold: c.sold,
      pending: c.pending,
      held: c.held,
      availablePct: c.total ? Math.round((c.available / c.total) * 100) : 0,
    }
  })

  const total = seats.length
  const available = sections.reduce((sum, s) => sum + s.available, 0)
  const sold = sections.reduce((sum, s) => sum + s.sold, 0)
  const pending = sections.reduce((sum, s) => sum + (s.pending || 0), 0)
  const held = sections.reduce((sum, s) => sum + s.held, 0)

  return {
    ...seatMap,
    seats,
    byId,
    sections,
    stats: {
      ...seatMap.stats,
      total,
      available,
      sold,
      pending,
      held,
      availablePct: total ? Math.round((available / total) * 100) : 0,
    },
  }
}

// Subscribes to real-time SSE inventory changes + periodic tick for hold expiry.
export function useInventoryVersion(tickMs = 20000) {
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const bump = () => setVersion((v) => v + 1)
    window.addEventListener(INVENTORY_EVENT, bump)
    const id = window.setInterval(bump, tickMs)
    return () => {
      window.removeEventListener(INVENTORY_EVENT, bump)
      window.clearInterval(id)
    }
  }, [tickMs])

  return version
}

// SessionStorage bridge so 3D stadium picks flow into BookingPage checkout
const BOWL_DRAFT_KEY = 'manzar.bowlDraft.v1'

export function saveBowlDraft(draft) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(BOWL_DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }))
  } catch {
    /* ignore */
  }
}

export function readBowlDraft(eventId) {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(BOWL_DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || (eventId && parsed.eventId !== eventId)) return null
    return parsed
  } catch {
    return null
  }
}

export function clearBowlDraft() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(BOWL_DRAFT_KEY)
  } catch {
    /* ignore */
  }
}

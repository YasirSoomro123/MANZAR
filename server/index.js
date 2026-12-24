import express from 'express'
import cors from 'cors'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HOLD_DURATION_MS,
  cancelBookingTx,
  createBookingAtomic,
  db,
  getBookingByRef,
  getDatabaseStats,
  getSeatAvailability,
  getUserSettings,
  hashPassword,
  listAllBookingsForAdmin,
  listBookings,
  listCustomEvents,
  logAudit,
  makeToken,
  pruneExpiredHolds,
  randomSalt,
  sanitizeUser,
  uid,
  upsertUserSettings,
  verifyBookingTx,
} from './db.js'
import { buildEventOptions } from '../src/data/catalog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, '..', 'dist')
const PORT = Number(process.env.PORT || 4000)

const app = express()
app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '2mb' }))

// ─── Real-time Server-Sent Events (SSE) broadcast hub ───────────────────────
const sseClients = new Set()

function broadcast(type, payload = {}) {
  const message = `data: ${JSON.stringify({ type, ...payload, ts: Date.now() })}\n\n`
  for (const res of sseClients) {
    try {
      res.write(message)
    } catch {
      sseClients.delete(res)
    }
  }
}

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders?.()

  res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now(), db: getDatabaseStats() })}\n\n`)
  sseClients.add(res)

  const keepAlive = setInterval(() => {
    try { res.write(': ping\n\n') } catch {}
  }, 20000)

  req.on('close', () => {
    clearInterval(keepAlive)
    sseClients.delete(res)
  })
})

// Periodic hold expiry cleanup + live broadcast when seats expire
setInterval(() => {
  const removed = pruneExpiredHolds()
  if (removed > 0) {
    broadcast('inventory:changed', { reason: 'hold_expired', removed })
  }
}, 10000)

// ─── Auth middleware ────────────────────────────────────────────────────────
function getSessionUser(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : (req.query.token || '')
  if (!token) return null
  const row = db.prepare(`
    SELECT s.token, s.expires_at, u.*
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(token)
  if (!row) return null
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return null
  }
  return { token: row.token, user: row }
}

function requireAuth(req, res, next) {
  const session = getSessionUser(req)
  if (!session) return res.status(401).json({ ok: false, error: 'Authentication required.' })
  req.sessionToken = session.token
  req.user = session.user
  next()
}

function requireAdmin(req, res, next) {
  const session = getSessionUser(req)
  if (!session) return res.status(401).json({ ok: false, error: 'Authentication required.' })
  if (session.user.role !== 'admin') return res.status(403).json({ ok: false, error: 'Admin privileges required.' })
  req.sessionToken = session.token
  req.user = session.user
  next()
}

// ─── Health & Bootstrap ─────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'live', db: getDatabaseStats(), clients: sseClients.size })
})

app.get('/api/bootstrap', (req, res) => {
  const session = getSessionUser(req)
  const customEvents = listCustomEvents()
  const bookings = session ? listBookings({ userId: session.user.id, role: session.user.role }) : []
  const users = session?.user.role === 'admin'
    ? db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map(sanitizeUser)
    : session
      ? [sanitizeUser(session.user)]
      : []

  res.json({
    ok: true,
    user: session ? sanitizeUser(session.user) : null,
    settings: session ? getUserSettings(session.user.id) : null,
    bookings,
    users,
    customEvents,
    db: getDatabaseStats(),
  })
})

// ─── Auth Routes ────────────────────────────────────────────────────────────
app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  if (!email || !password) return res.status(400).json({ ok: false, error: 'Email and password are required.' })

  const account = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!account) return res.status(401).json({ ok: false, error: 'No account found with that email.' })

  const hash = hashPassword(password, account.salt)
  if (hash !== account.hash) return res.status(401).json({ ok: false, error: 'That password does not match this account.' })

  const token = makeToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, account.id, now.toISOString(), expiresAt)

  logAudit({ actorId: account.id, actorName: account.name, action: 'auth.login', entityType: 'user', entityId: account.id, details: { role: account.role } })

  res.json({
    ok: true,
    token,
    user: sanitizeUser(account),
    settings: getUserSettings(account.id),
    bookings: listBookings({ userId: account.id, role: account.role }),
    users: account.role === 'admin' ? db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map(sanitizeUser) : [sanitizeUser(account)],
  })
})

app.post('/api/auth/signup', (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const phone = String(req.body?.phone || '').trim()
  const city = String(req.body?.city || 'Lahore').trim()
  const password = String(req.body?.password || '')

  if (!name || name.length < 2) return res.status(400).json({ ok: false, error: 'Enter your full name.' })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Enter a valid email address.' })
  if (password.length < 6) return res.status(400).json({ ok: false, error: 'Use at least 6 characters for your password.' })

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
  if (existing) return res.status(409).json({ ok: false, error: 'An account with this email already exists. Sign in instead.' })

  const id = uid('u')
  const salt = randomSalt()
  const hash = hashPassword(password, salt)
  const now = new Date().toISOString()

  db.prepare(`
    INSERT INTO users (id, name, email, phone, city, role, salt, hash, created_at)
    VALUES (?, ?, ?, ?, ?, 'user', ?, ?, ?)
  `).run(id, name, email, phone, city, salt, hash, now)

  const settings = upsertUserSettings(id, {})
  const token = makeToken()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, id, now, expiresAt)

  logAudit({ actorId: id, actorName: name, action: 'auth.signup', entityType: 'user', entityId: id, details: { email, city } })
  broadcast('users:changed', { userId: id })

  const created = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  res.status(201).json({
    ok: true,
    token,
    user: sanitizeUser(created),
    settings,
    bookings: [],
    users: [sanitizeUser(created)],
  })
})

app.post('/api/auth/logout', (req, res) => {
  const session = getSessionUser(req)
  if (session) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(session.token)
  }
  res.json({ ok: true })
})

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({
    ok: true,
    user: sanitizeUser(req.user),
    settings: getUserSettings(req.user.id),
  })
})

app.patch('/api/users/me', requireAuth, (req, res) => {
  const name = req.body?.name != null ? String(req.body.name).trim() : req.user.name
  const phone = req.body?.phone != null ? String(req.body.phone).trim() : req.user.phone
  const city = req.body?.city != null ? String(req.body.city).trim() : req.user.city
  if (!name) return res.status(400).json({ ok: false, error: 'Name cannot be empty.' })
  db.prepare('UPDATE users SET name = ?, phone = ?, city = ? WHERE id = ?').run(name, phone, city, req.user.id)
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
  logAudit({ actorId: req.user.id, actorName: name, action: 'user.profile_updated', entityType: 'user', entityId: req.user.id })
  broadcast('users:changed', { userId: req.user.id })
  res.json({ ok: true, user: sanitizeUser(updated) })
})

app.patch('/api/users/me/settings', requireAuth, (req, res) => {
  const patch = {}
  if (['gold', 'sage', 'sky'].includes(req.body?.accent)) patch.accent = req.body.accent
  if (typeof req.body?.motion === 'boolean') patch.motion = req.body.motion
  if (['both', 'en', 'ur', 'roman'].includes(req.body?.language)) patch.language = req.body.language
  if (typeof req.body?.offers === 'boolean') patch.offers = req.body.offers
  if (typeof req.body?.reminders === 'boolean') patch.reminders = req.body.reminders
  const next = upsertUserSettings(req.user.id, patch)
  res.json({ ok: true, settings: next })
})

// ─── Catalog / Venues / Travel (DB-backed) ──────────────────────────────────
app.get('/api/cities', (_req, res) => {
  res.json({ ok: true, cities: db.prepare('SELECT * FROM cities').all() })
})

app.get('/api/venues', (_req, res) => {
  const rows = db.prepare('SELECT * FROM venues').all().map((v) => ({
    id: v.id,
    name: v.name,
    shortName: v.short_name,
    city: v.city_id,
    cityName: v.city_name,
    category: v.category,
    template: v.template,
    status: v.status,
    photo: v.photo,
    address: v.address,
    tagline: v.tagline,
    capacity: v.capacity,
    capacityLabel: v.capacity_label,
    bowl: v.bowl_json ? JSON.parse(v.bowl_json) : null,
    sections: v.sections_json ? JSON.parse(v.sections_json) : null,
    facts: v.facts_json ? JSON.parse(v.facts_json) : [],
  }))
  res.json({ ok: true, venues: rows })
})

app.get('/api/events', (_req, res) => {
  res.json({ ok: true, events: listCustomEvents() })
})

app.get('/api/travel', (req, res) => {
  const mode = req.query.mode || ''
  const rows = mode
    ? db.prepare('SELECT * FROM travel_routes WHERE mode = ? ORDER BY depart_time ASC').all(mode)
    : db.prepare('SELECT * FROM travel_routes ORDER BY mode, depart_time ASC').all()
  res.json({
    ok: true,
    routes: rows.map((r) => ({
      id: r.id,
      mode: r.mode,
      operator: r.operator,
      service: r.service,
      from: r.from_city,
      to: r.to_city,
      depart: r.depart_time,
      durationMin: r.duration_min,
      station: r.station,
      arrivalStation: r.arrival_station,
      options: JSON.parse(r.options_json || '[]'),
      amenities: JSON.parse(r.amenities_json || '[]'),
      rating: r.rating,
    })),
  })
})

// ─── Real-Time Seat Availability & Holds ────────────────────────────────────
app.get('/api/seats/availability', (req, res) => {
  const mode = req.query.mode === 'bowl' ? 'bowl' : 'grid'
  const itemId = String(req.query.itemId || '')
  const optionId = String(req.query.optionId || '')
  const tripDate = String(req.query.tripDate || '')
  const eventId = String(req.query.eventId || '')
  const ownerId = String(req.query.ownerId || '')

  const availability = getSeatAvailability({ mode, itemId, optionId, tripDate, eventId, ownerId })
  res.json({ ok: true, ...availability })
})

app.post('/api/holds', (req, res) => {
  const session = getSessionUser(req)
  const mode = req.body?.mode === 'bowl' ? 'bowl' : 'grid'
  const itemId = String(req.body?.itemId || '')
  const optionId = String(req.body?.optionId || '')
  const tripDate = String(req.body?.tripDate || '')
  const eventId = String(req.body?.eventId || '')
  const ownerId = String(req.body?.ownerId || '')
  const seatIds = Array.isArray(req.body?.seatIds) ? req.body.seatIds.map(String).filter(Boolean) : []
  const durationMs = Number(req.body?.durationMs || HOLD_DURATION_MS)

  if (!seatIds.length) return res.status(400).json({ ok: false, error: 'No seats specified.' })

  const now = Date.now()
  const expiresAt = now + durationMs
  db.exec('BEGIN IMMEDIATE')
  try {
    const avail = getSeatAvailability({ mode, itemId, optionId, tripDate, eventId, ownerId })
    const soldSet = new Set(avail.soldIds)
    const heldSet = new Set(avail.heldByOthers)
    const soldConflicts = seatIds.filter((id) => soldSet.has(id))
    const holdConflicts = seatIds.filter((id) => heldSet.has(id))
    if (soldConflicts.length || holdConflicts.length) {
      db.exec('ROLLBACK')
      return res.status(409).json({ ok: false, soldConflicts, holdConflicts })
    }
    const upsert = db.prepare(`
      INSERT INTO seat_holds (hold_key, scope_type, item_id, option_id, event_id, trip_date, seat_id, owner_id, user_id, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(hold_key) DO UPDATE SET
        owner_id = excluded.owner_id,
        user_id = excluded.user_id,
        expires_at = excluded.expires_at
    `)
    const isoNow = new Date(now).toISOString()
    for (const seatId of seatIds) {
      const holdKey = mode === 'bowl'
        ? `bowl::${eventId}::${seatId}`
        : `grid::${itemId}::${optionId}::${tripDate}::${seatId}`
      upsert.run(holdKey, mode, itemId, optionId, eventId, tripDate, seatId, ownerId, session?.user.id || null, expiresAt, isoNow)
    }
    db.exec('COMMIT')
    broadcast('inventory:changed', { mode, itemId, optionId, tripDate, eventId, reason: 'hold_created' })
    res.json({ ok: true, expiresAt, seatIds })
  } catch (err) {
    try { db.exec('ROLLBACK') } catch {}
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.delete('/api/holds', (req, res) => {
  const mode = req.body?.mode === 'bowl' ? 'bowl' : 'grid'
  const itemId = String(req.body?.itemId || '')
  const optionId = String(req.body?.optionId || '')
  const tripDate = String(req.body?.tripDate || '')
  const eventId = String(req.body?.eventId || '')
  const ownerId = String(req.body?.ownerId || '')
  const seatIds = Array.isArray(req.body?.seatIds) ? req.body.seatIds.map(String).filter(Boolean) : []

  if (seatIds.length) {
    const del = db.prepare('DELETE FROM seat_holds WHERE hold_key = ? AND (owner_id = ? OR ? = "")')
    for (const seatId of seatIds) {
      const holdKey = mode === 'bowl'
        ? `bowl::${eventId}::${seatId}`
        : `grid::${itemId}::${optionId}::${tripDate}::${seatId}`
      del.run(holdKey, ownerId, ownerId)
    }
    broadcast('inventory:changed', { mode, itemId, optionId, tripDate, eventId, reason: 'hold_released' })
  }
  res.json({ ok: true })
})

// ─── Bookings Routes ────────────────────────────────────────────────────────
app.get('/api/bookings', requireAuth, (req, res) => {
  const bookings = listBookings({ userId: req.user.id, role: req.user.role })
  res.json({ ok: true, bookings })
})

app.get('/api/bookings/:ref', requireAuth, (req, res) => {
  const booking = getBookingByRef(req.params.ref)
  if (!booking) return res.status(404).json({ ok: false, error: 'Booking not found.' })
  if (booking.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Not allowed to view this booking.' })
  }
  res.json({ ok: true, booking })
})

app.post('/api/bookings', requireAuth, (req, res) => {
  try {
    const result = createBookingAtomic(req.body || {}, req.user)
    if (!result.ok) {
      return res.status(409).json({
        ok: false,
        soldConflicts: result.soldConflicts,
        holdConflicts: result.holdConflicts,
        error: 'One or more seats are no longer available.',
      })
    }
    const b = result.booking
    broadcast('booking:created', {
      ref: b.ref,
      status: b.status,
      itemId: b.itemId,
      optionId: b.optionId,
      tripDate: b.tripDate,
      eventId: b.eventId || '',
    })
    broadcast('inventory:changed', {
      mode: b.eventId && b.optionId === 'bowl-3d' ? 'bowl' : 'grid',
      itemId: b.itemId,
      optionId: b.optionId,
      tripDate: b.tripDate,
      eventId: b.eventId || '',
      reason: 'booking_created',
    })
    res.status(201).json({ ok: true, booking: b })
  } catch (err) {
    console.error('[POST /api/bookings]', err)
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/bookings/:ref/verify', requireAdmin, (req, res) => {
  const updated = verifyBookingTx(req.params.ref, req.user)
  if (!updated) return res.status(404).json({ ok: false, error: 'Booking not found.' })
  broadcast('booking:updated', {
    ref: updated.ref,
    status: updated.status,
    itemId: updated.itemId,
    optionId: updated.optionId,
    tripDate: updated.tripDate,
    eventId: updated.eventId || '',
  })
  broadcast('inventory:changed', {
    mode: updated.eventId && updated.optionId === 'bowl-3d' ? 'bowl' : 'grid',
    itemId: updated.itemId,
    optionId: updated.optionId,
    tripDate: updated.tripDate,
    eventId: updated.eventId || '',
    reason: 'booking_verified',
  })
  res.json({ ok: true, booking: updated })
})

app.post('/api/bookings/:ref/cancel', requireAuth, (req, res) => {
  const existing = getBookingByRef(req.params.ref)
  if (!existing) return res.status(404).json({ ok: false, error: 'Booking not found.' })
  if (existing.userId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, error: 'Not allowed to cancel this booking.' })
  }
  const updated = cancelBookingTx(req.params.ref, req.user)
  broadcast('booking:updated', {
    ref: updated.ref,
    status: updated.status,
    itemId: updated.itemId,
    optionId: updated.optionId,
    tripDate: updated.tripDate,
    eventId: updated.eventId || '',
  })
  broadcast('inventory:changed', {
    mode: updated.eventId && updated.optionId === 'bowl-3d' ? 'bowl' : 'grid',
    itemId: updated.itemId,
    optionId: updated.optionId,
    tripDate: updated.tripDate,
    eventId: updated.eventId || '',
    reason: 'booking_cancelled',
  })
  res.json({ ok: true, booking: updated })
})

// ─── Admin Routes ───────────────────────────────────────────────────────────
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const bookings = listAllBookingsForAdmin()
  const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all().map(sanitizeUser)
  const payments = db.prepare('SELECT * FROM payments ORDER BY paid_at DESC LIMIT 30').all()
  const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40').all().map((a) => ({
    id: a.id,
    actorId: a.actor_id,
    actorName: a.actor_name,
    action: a.action,
    entityType: a.entity_type,
    entityId: a.entity_id,
    details: a.details_json ? JSON.parse(a.details_json) : null,
    createdAt: a.created_at,
  }))
  res.json({
    ok: true,
    db: getDatabaseStats(),
    bookings,
    users,
    payments,
    auditLogs,
    customEvents: listCustomEvents(),
  })
})

app.post('/api/admin/events', requireAdmin, (req, res) => {
  const body = req.body || {}
  const title = String(body.title || '').trim()
  const venue = String(body.venue || '').trim()
  if (!title || !venue) return res.status(400).json({ ok: false, error: 'Title and venue are required.' })

  const id = uid('adm')
  const group = body.group === 'entertainment' ? 'entertainment' : 'sports'
  const topic = String(body.topic || (group === 'sports' ? 'psl' : 'cinema'))
  const priceFrom = Number(body.priceFrom || body.price) || 1000
  const options = body.options || buildEventOptions({ group, topic, price: priceFrom })
  const now = new Date().toISOString()
  const art = body.art || (group === 'sports' ? { from: '#0b3d2e', to: '#06251c', ink: '#fccc00' } : { from: '#3b1d55', to: '#1c0f2e', ink: '#fccc00' })
  const badges = body.badges || ['Admin', group === 'sports' ? 'Match' : 'Event']

  db.prepare(`
    INSERT INTO events (
      id, group_type, topic, title, subtitle, city, venue, address, date_iso, gates,
      price_from, badges_json, options_json, art_json, note, source, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', ?, ?)
  `).run(
    id, group, topic, title, body.subtitle || `${venue} · Admin listing`, body.city || 'Lahore', venue,
    body.address || body.city || 'Lahore', body.dateISO || now, body.gates || 'Gates open 1 hour before',
    priceFrom, JSON.stringify(badges), JSON.stringify(options), JSON.stringify(art),
    body.note || 'Added from the admin console and stored in SQLite.', req.user.id, now,
  )

  logAudit({ actorId: req.user.id, actorName: req.user.name, action: 'event.created', entityType: 'event', entityId: id, details: { title, venue, city: body.city } })
  broadcast('events:changed', { id, action: 'created' })

  const event = listCustomEvents().find((e) => e.id === id)
  res.status(201).json({ ok: true, event })
})

app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
  const existing = db.prepare(`SELECT id, title FROM events WHERE id = ? AND source = 'admin'`).get(req.params.id)
  if (!existing) return res.status(404).json({ ok: false, error: 'Admin event not found.' })
  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id)
  logAudit({ actorId: req.user.id, actorName: req.user.name, action: 'event.deleted', entityType: 'event', entityId: req.params.id, details: { title: existing.title } })
  broadcast('events:changed', { id: req.params.id, action: 'deleted' })
  res.json({ ok: true })
})

// ─── Production Static Serving (Single-command pitch mode!) ────────────────
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR))
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next()
    res.sendFile(path.join(DIST_DIR, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  console.error('[server error]', err)
  res.status(500).json({ ok: false, error: err?.message || 'Internal server error' })
})

app.listen(PORT, '0.0.0.0', () => {
  const stats = getDatabaseStats()
  console.log(`\n  Manzar Full-Stack Server running at http://localhost:${PORT}`)
  console.log(`  Database: ${stats.engine} -> server/data/${stats.file} (${stats.sizeKB} KB)`)
  console.log(`  Tables: users=${stats.counts.users}, bookings=${stats.counts.bookings}, seats=${stats.counts.booking_seats}, events=${stats.counts.events}, routes=${stats.counts.travel_routes}, venues=${stats.counts.venues}\n`)
})

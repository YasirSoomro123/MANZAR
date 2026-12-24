import { DatabaseSync } from 'node:sqlite'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PK_CITIES, CATALOG, buildEventOptions } from '../src/data/catalog.js'
import { TRAVEL, todayISO } from '../src/data/travel.js'
import { VENUES, EVENTS as STADIUM_EVENTS } from '../src/data/venues.js'
import { isoAt } from '../src/lib/format.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, 'data')
export const DB_PATH = path.join(DATA_DIR, 'manzar.db')

fs.mkdirSync(DATA_DIR, { recursive: true })

export const db = new DatabaseSync(DB_PATH)
db.exec('PRAGMA journal_mode = WAL;')
db.exec('PRAGMA foreign_keys = ON;')
db.exec('PRAGMA busy_timeout = 5000;')

export const DEFAULT_SETTINGS = {
  accent: 'gold',
  motion: true,
  language: 'both',
  offers: true,
  reminders: true,
}

export const HOLD_DURATION_MS = 5 * 60 * 1000

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}${crypto.randomBytes(4).toString('hex')}`
}

export function makeRef() {
  const stamp = Date.now().toString(36).toUpperCase().slice(-4)
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase().slice(0, 3)
  return `MZR-${stamp}${rand}`
}

export function randomSalt() {
  return crypto.randomBytes(16).toString('hex')
}

export function hashPassword(password, salt) {
  return crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex')
}

export function makeToken() {
  return crypto.randomBytes(32).toString('hex')
}

export function normalizeGender(raw = '') {
  const s = String(raw || '').trim().toLowerCase()
  if (s.startsWith('f')) return 'f'
  if (s.startsWith('m')) return 'm'
  if (s.startsWith('o')) return 'o'
  return ''
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cities (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      urdu TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      city TEXT DEFAULT 'Lahore',
      role TEXT NOT NULL DEFAULT 'user',
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id TEXT PRIMARY KEY,
      accent TEXT NOT NULL DEFAULT 'gold',
      motion INTEGER NOT NULL DEFAULT 1,
      language TEXT NOT NULL DEFAULT 'both',
      offers INTEGER NOT NULL DEFAULT 1,
      reminders INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS venues (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      short_name TEXT DEFAULT '',
      city_id TEXT,
      city_name TEXT DEFAULT '',
      category TEXT DEFAULT 'sports',
      template TEXT DEFAULT 'stadium',
      status TEXT DEFAULT 'live',
      photo TEXT,
      photo_alt TEXT DEFAULT '',
      photo_note TEXT DEFAULT '',
      address TEXT DEFAULT '',
      tagline TEXT DEFAULT '',
      fact_line TEXT DEFAULT '',
      capacity INTEGER DEFAULT 0,
      capacity_label TEXT DEFAULT '',
      opened TEXT DEFAULT '',
      renovated TEXT,
      home TEXT DEFAULT '',
      note TEXT DEFAULT '',
      seed TEXT DEFAULT '',
      bowl_json TEXT,
      sections_json TEXT,
      facts_json TEXT
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      venue_id TEXT,
      event_id TEXT,
      group_type TEXT NOT NULL,
      topic TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      series TEXT DEFAULT '',
      format TEXT DEFAULT '',
      city TEXT DEFAULT '',
      venue TEXT DEFAULT '',
      address TEXT DEFAULT '',
      date_iso TEXT NOT NULL,
      time_label TEXT DEFAULT '',
      gates TEXT DEFAULT '',
      price_from INTEGER DEFAULT 0,
      teams_json TEXT,
      badges_json TEXT,
      options_json TEXT,
      art_json TEXT,
      film_json TEXT,
      note TEXT DEFAULT '',
      source TEXT NOT NULL DEFAULT 'catalog',
      created_by TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS travel_routes (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL,
      operator TEXT NOT NULL,
      service TEXT DEFAULT '',
      from_city TEXT NOT NULL,
      to_city TEXT NOT NULL,
      depart_time TEXT NOT NULL,
      duration_min INTEGER NOT NULL,
      station TEXT DEFAULT '',
      arrival_station TEXT DEFAULT '',
      options_json TEXT NOT NULL,
      amenities_json TEXT,
      rating REAL DEFAULT 4.5
    );

    CREATE TABLE IF NOT EXISTS bookings (
      ref TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      group_type TEXT NOT NULL,
      topic TEXT DEFAULT '',
      item_id TEXT DEFAULT '',
      option_id TEXT DEFAULT '',
      event_id TEXT DEFAULT '',
      venue_id TEXT DEFAULT '',
      trip_date TEXT DEFAULT '',
      title TEXT NOT NULL,
      subtitle TEXT DEFAULT '',
      from_label TEXT DEFAULT '',
      to_label TEXT DEFAULT '',
      city TEXT DEFAULT '',
      venue TEXT DEFAULT '',
      date_iso TEXT NOT NULL,
      time_label TEXT DEFAULT '',
      total INTEGER NOT NULL DEFAULT 0,
      payment_method TEXT DEFAULT '',
      payment_ref TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      meta_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      verified_by TEXT,
      verified_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS booking_seats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref TEXT NOT NULL,
      item_id TEXT DEFAULT '',
      option_id TEXT DEFAULT '',
      event_id TEXT DEFAULT '',
      trip_date TEXT DEFAULT '',
      seat_id TEXT NOT NULL,
      seat_label TEXT NOT NULL,
      section_id TEXT DEFAULT '',
      section_name TEXT DEFAULT '',
      section_short TEXT DEFAULT '',
      row_label TEXT DEFAULT '',
      seat_number TEXT DEFAULT '',
      gate TEXT DEFAULT '',
      gate_label TEXT DEFAULT '',
      price INTEGER NOT NULL DEFAULT 0,
      seat_type TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      x REAL,
      y REAL,
      z REAL,
      angle REAL,
      attendee_name TEXT DEFAULT '',
      attendee_gender TEXT DEFAULT '',
      attendee_cnic TEXT DEFAULT '',
      attendee_phone TEXT DEFAULT '',
      attendee_age TEXT DEFAULT '',
      FOREIGN KEY (booking_ref) REFERENCES bookings(ref) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS seat_holds (
      hold_key TEXT PRIMARY KEY,
      scope_type TEXT NOT NULL,
      item_id TEXT DEFAULT '',
      option_id TEXT DEFAULT '',
      event_id TEXT DEFAULT '',
      trip_date TEXT DEFAULT '',
      seat_id TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      user_id TEXT,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_ref TEXT NOT NULL,
      method TEXT NOT NULL,
      label TEXT DEFAULT '',
      detail TEXT DEFAULT '',
      reference TEXT DEFAULT '',
      amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'paid_pending_verify',
      paid_at TEXT NOT NULL,
      verified_at TEXT,
      FOREIGN KEY (booking_ref) REFERENCES bookings(ref) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id TEXT,
      actor_name TEXT DEFAULT 'System',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_booking_seats_grid ON booking_seats(item_id, option_id, trip_date, status);
    CREATE INDEX IF NOT EXISTS idx_booking_seats_bowl ON booking_seats(event_id, status);
    CREATE INDEX IF NOT EXISTS idx_booking_seats_ref ON booking_seats(booking_ref);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_holds_expires ON seat_holds(expires_at);
    CREATE INDEX IF NOT EXISTS idx_holds_grid ON seat_holds(scope_type, item_id, option_id, trip_date);
    CREATE INDEX IF NOT EXISTS idx_holds_bowl ON seat_holds(scope_type, event_id);
  `)
}

export function logAudit({ actorId = null, actorName = 'System', action, entityType, entityId = '', details = null }) {
  db.prepare(`
    INSERT INTO audit_logs (actor_id, actor_name, action, entity_type, entity_id, details_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(actorId, actorName, action, entityType, entityId, details ? JSON.stringify(details) : null, new Date().toISOString())
}

function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, phone, city, role, salt, hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const insertSettings = db.prepare(`
      INSERT INTO user_settings (user_id, accent, motion, language, offers, reminders, updated_at)
      VALUES (?, 'gold', 1, 'both', 1, 1, ?)
    `)
    const now = new Date().toISOString()
    const seedUsers = [
      { id: 'u-demo', name: 'Ayesha Khan', email: 'demo@manzar.pk', phone: '0300 4471265', city: 'Lahore', role: 'user', password: 'manzar123' },
      { id: 'u-admin', name: 'Bilal Ahmed', email: 'admin@manzar.pk', phone: '0321 9084471', city: 'Karachi', role: 'admin', password: 'admin123' },
      { id: 'u-sana', name: 'Sana Iqbal', email: 'sana@manzar.pk', phone: '0333 7712004', city: 'Islamabad', role: 'user', password: 'manzar123' },
      { id: 'u-hamza', name: 'Hamza Raza', email: 'hamza@manzar.pk', phone: '0345 6620913', city: 'Rawalpindi', role: 'user', password: 'manzar123' },
      { id: 'u-zara', name: 'Zara Malik', email: 'zara@manzar.pk', phone: '0301 5560932', city: 'Multan', role: 'user', password: 'manzar123' },
    ]
    for (const u of seedUsers) {
      const salt = randomSalt()
      insertUser.run(u.id, u.name, u.email, u.phone, u.city, u.role, salt, hashPassword(u.password, salt), now)
      insertSettings.run(u.id, now)
    }
  }

  const cityCount = db.prepare('SELECT COUNT(*) AS count FROM cities').get().count
  if (cityCount === 0) {
    const insertCity = db.prepare('INSERT INTO cities (id, name, urdu) VALUES (?, ?, ?)')
    for (const c of PK_CITIES) {
      insertCity.run(c.id, c.name, c.urdu || '')
    }
  }

  const venueCount = db.prepare('SELECT COUNT(*) AS count FROM venues').get().count
  if (venueCount === 0) {
    const insertVenue = db.prepare(`
      INSERT INTO venues (
        id, name, short_name, city_id, city_name, category, template, status, photo, photo_alt, photo_note,
        address, tagline, fact_line, capacity, capacity_label, opened, renovated, home, note, seed,
        bowl_json, sections_json, facts_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    for (const v of VENUES) {
      insertVenue.run(
        v.id, v.name, v.shortName || '', v.city || '', v.cityName || '',
        v.category || 'sports', v.template || 'stadium', v.status || 'live',
        v.photo || null, v.photoAlt || '', v.photoNote || '',
        v.address || '', v.tagline || '', v.factLine || '',
        v.capacity || 0, v.capacityLabel || '', v.opened || '', v.renovated || null,
        v.home || '', v.note || '', v.seed || '',
        v.bowl ? JSON.stringify(v.bowl) : null,
        v.sections ? JSON.stringify(v.sections) : null,
        v.facts ? JSON.stringify(v.facts) : null,
      )
    }
  }

  const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count
  if (eventCount === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (
        id, venue_id, event_id, group_type, topic, title, subtitle, series, format, city, venue, address,
        date_iso, time_label, gates, price_from, teams_json, badges_json, options_json, art_json, film_json,
        note, source, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const now = new Date().toISOString()
    for (const item of CATALOG) {
      const st = STADIUM_EVENTS.find((e) => e.id === item.eventId)
      insertEvent.run(
        item.id,
        item.venue3d || null,
        item.eventId || null,
        item.group,
        item.topic,
        item.title,
        item.subtitle || '',
        st?.series || '',
        st?.format || '',
        item.city || '',
        item.venue || '',
        item.address || '',
        item.dateISO,
        st?.time || '',
        item.gates || st?.gates || '',
        item.priceFrom || 0,
        item.teams ? JSON.stringify(item.teams) : null,
        item.badges ? JSON.stringify(item.badges) : null,
        item.options ? JSON.stringify(item.options) : null,
        item.art ? JSON.stringify(item.art) : null,
        item.film ? JSON.stringify(item.film) : null,
        item.note || '',
        'catalog',
        'u-admin',
        now,
      )
    }
  }

  const travelCount = db.prepare('SELECT COUNT(*) AS count FROM travel_routes').get().count
  if (travelCount === 0) {
    const insertTravel = db.prepare(`
      INSERT INTO travel_routes (
        id, mode, operator, service, from_city, to_city, depart_time, duration_min,
        station, arrival_station, options_json, amenities_json, rating
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    for (const tr of TRAVEL) {
      insertTravel.run(
        tr.id, tr.mode, tr.operator, tr.service || '', tr.from, tr.to, tr.depart, tr.durationMin,
        tr.station || '', tr.arrivalStation || '',
        JSON.stringify(tr.options || []),
        JSON.stringify(tr.amenities || []),
        tr.rating ?? 4.5,
      )
    }
  }

  const bookingCount = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count
  if (bookingCount === 0) {
    const now = new Date().toISOString()
    const tomorrow = todayISO(1)
    const seedBookings = [
      {
        ref: 'MZR-7K2QF',
        userId: 'u-demo',
        group: 'travel',
        topic: 'train',
        itemId: 'train-tezgam-up',
        optionId: 'ac-standard',
        tripDate: tomorrow,
        title: 'Tezgam · 7 UP',
        subtitle: 'Karachi → Lahore · AC Standard',
        from: 'Karachi',
        to: 'Lahore',
        city: 'Karachi',
        venue: 'Karachi Cantt',
        dateISO: `${tomorrow}T17:00:00+05:00`,
        timeLabel: '5:00 PM',
        seats: [
          { seatId: 'C1-2A', label: 'C1-2A', price: 4800, type: 'AC Standard', row: '2', number: 'A' },
          { seatId: 'C1-2B', label: 'C1-2B', price: 4800, type: 'AC Standard', row: '2', number: 'B' },
        ],
        attendees: [
          { seatId: 'C1-2A', name: 'Ayesha Khan', gender: 'Female', cnic: '35202-1122334-2', phone: '0300-4471265', age: '26' },
          { seatId: 'C1-2B', name: 'Fatima Khan', gender: 'Female', cnic: '35202-1122335-2', phone: '0300-4471266', age: '24' },
        ],
        total: 9600,
        payment: 'JazzCash',
        status: 'confirmed',
        meta: { gate: 'Platform 3', arrival: '10:00 AM · Lahore Junction', payment: { method: 'JazzCash', label: 'JazzCash · 0300 •••• 265', detail: '0300 •••• 265', reference: 'TXN-SEED-7K2Q', status: 'verified', paidAt: now } },
      },
      {
        ref: 'MZR-4D8TN',
        userId: 'u-demo',
        group: 'entertainment',
        topic: 'cinema',
        itemId: 'cin-dune-1',
        optionId: 'gold',
        tripDate: isoAt(2).slice(0, 10),
        title: 'Dune: Part Three',
        subtitle: 'Nueplex DHA · Screen 4 · Gold',
        city: 'Lahore',
        venue: 'Nueplex Cinemas, DHA',
        dateISO: isoAt(2, 19, 30),
        timeLabel: '7:30 PM',
        seats: [
          { seatId: 'C-05', label: 'C-05', price: 2400, type: 'Gold', row: 'C', number: '5' },
          { seatId: 'C-06', label: 'C-06', price: 2400, type: 'Gold', row: 'C', number: '6' },
        ],
        attendees: [
          { seatId: 'C-05', name: 'Ayesha Khan', gender: 'Female', cnic: '35202-1122334-2', phone: '0300-4471265', age: '26' },
          { seatId: 'C-06', name: 'Zara Malik', gender: 'Female', cnic: '35202-9988776-2', phone: '0301-5560932', age: '25' },
        ],
        total: 4800,
        payment: 'Raast',
        status: 'confirmed',
        meta: { gate: 'Lobby B', arrival: 'Arrive 15 minutes early', payment: { method: 'Raast', label: 'Raast · 0300 •••• 265', detail: '0300 •••• 265', reference: 'TXN-SEED-4D8T', status: 'verified', paidAt: now } },
      },
      {
        ref: 'MZR-9PL21',
        userId: 'u-demo',
        group: 'sports',
        topic: 'psl',
        itemId: 'spt-psl-08',
        optionId: 'bowl-3d',
        eventId: 'gad-psl-08',
        venueId: 'gaddafi-stadium',
        tripDate: isoAt(6).slice(0, 10),
        title: 'Lahore Qalandars vs Karachi Kings',
        subtitle: 'PSL Season 11 · Match 8 · Imran Khan Enclosure',
        city: 'Lahore',
        venue: 'Gaddafi Stadium',
        dateISO: isoAt(6, 19, 0),
        timeLabel: '7:00 PM',
        seats: [
          { seatId: 'pavilion-14-42', bowlSeatId: 'pavilion-14-42', label: 'Imran Khan R14 S42', sectionId: 'pavilion', sectionName: 'Imran Khan Enclosure', sectionShort: 'Imran Khan', row: '14', number: '42', gate: 'Gate A', gateLabel: 'Gate A · Imran Khan', price: 3500, type: 'Imran Khan Enclosure' },
          { seatId: 'pavilion-14-43', bowlSeatId: 'pavilion-14-43', label: 'Imran Khan R14 S43', sectionId: 'pavilion', sectionName: 'Imran Khan Enclosure', sectionShort: 'Imran Khan', row: '14', number: '43', gate: 'Gate A', gateLabel: 'Gate A · Imran Khan', price: 3500, type: 'Imran Khan Enclosure' },
        ],
        attendees: [
          { seatId: 'pavilion-14-42', name: 'Ayesha Khan', gender: 'Female', cnic: '35202-1122334-2', phone: '0300-4471265', age: '26' },
          { seatId: 'pavilion-14-43', name: 'Sana Iqbal', gender: 'Female', cnic: '61101-2233445-2', phone: '0333-7712004', age: '27' },
        ],
        total: 7000,
        payment: 'Card',
        status: 'confirmed',
        meta: { gate: 'Gate A · Imran Khan', gateLabel: 'Gate A · Imran Khan', venueId: 'gaddafi-stadium', eventId: 'gad-psl-08', arrival: 'Gates open 5:00 PM', payment: { method: 'Card', label: 'Visa •••• 4242', detail: '•••• •••• •••• 4242', reference: 'TXN-SEED-9PL2', status: 'verified', paidAt: now } },
      },
      {
        ref: 'MZR-BS104',
        userId: 'u-sana',
        group: 'travel',
        topic: 'bus',
        itemId: 'bus-daewoo-lhr-isb-0700',
        optionId: 'business',
        tripDate: tomorrow,
        title: 'Daewoo Express',
        subtitle: 'Lahore → Islamabad · Business Class',
        from: 'Lahore',
        to: 'Islamabad',
        city: 'Lahore',
        venue: 'Daewoo Express terminal · Lahore',
        dateISO: `${tomorrow}T07:00:00+05:00`,
        timeLabel: '07:00',
        seats: [
          { seatId: '2A', label: '2A', price: 3500, type: 'Business Class', row: '2', number: 'A' },
          { seatId: '2B', label: '2B', price: 3500, type: 'Business Class', row: '2', number: 'B' },
        ],
        attendees: [
          { seatId: '2A', name: 'Sana Iqbal', gender: 'Female', cnic: '61101-2233445-2', phone: '0333-7712004', age: '27' },
          { seatId: '2B', name: 'Hina Iqbal', gender: 'Female', cnic: '61101-2233446-2', phone: '0333-7712005', age: '23' },
        ],
        total: 7000,
        payment: 'JazzCash',
        status: 'confirmed',
        meta: { gate: 'Boarding point · Daewoo Express terminal · Lahore', arrival: 'Arrives 11:20 AM · Daewoo Express terminal · Islamabad', payment: { method: 'JazzCash', label: 'JazzCash · 0333 •••• 004', detail: '0333 •••• 004', reference: 'TXN-SEED-BS10', status: 'verified', paidAt: now } },
      },
      {
        ref: 'MZR-BS209',
        userId: 'u-hamza',
        group: 'travel',
        topic: 'bus',
        itemId: 'bus-daewoo-lhr-isb-0700',
        optionId: 'business',
        tripDate: tomorrow,
        title: 'Daewoo Express',
        subtitle: 'Lahore → Islamabad · Business Class',
        from: 'Lahore',
        to: 'Islamabad',
        city: 'Lahore',
        venue: 'Daewoo Express terminal · Lahore',
        dateISO: `${tomorrow}T07:00:00+05:00`,
        timeLabel: '07:00',
        seats: [
          { seatId: '4C', label: '4C', price: 3200, type: 'Business Class', row: '4', number: 'C' },
        ],
        attendees: [
          { seatId: '4C', name: 'Hamza Raza', gender: 'Male', cnic: '37405-1234567-1', phone: '0345-6620913', age: '29' },
        ],
        total: 3200,
        payment: 'Easypaisa',
        status: 'pending',
        meta: { gate: 'Boarding point · Daewoo Express terminal · Lahore', arrival: 'Arrives 11:20 AM · Daewoo Express terminal · Islamabad', payment: { method: 'Easypaisa', label: 'Easypaisa · 0345 •••• 913', detail: '0345 •••• 913', reference: 'TXN-SEED-BS20', status: 'paid', paidAt: now } },
      },
      {
        ref: 'MZR-3CXLQ',
        userId: 'u-demo',
        group: 'travel',
        topic: 'bus',
        itemId: 'bus-daewoo-lhr-isb-0700',
        optionId: 'business',
        tripDate: isoAt(-4).slice(0, 10),
        title: 'Daewoo Express · Business Class',
        subtitle: 'Lahore → Islamabad · 07:00',
        from: 'Lahore',
        to: 'Islamabad',
        city: 'Lahore',
        venue: 'Daewoo Terminal, Kalma Chowk',
        dateISO: isoAt(-4, 7, 0),
        timeLabel: '7:00 AM',
        seats: [{ seatId: '3A', label: '3A', price: 3200, type: 'Business Class', row: '3', number: 'A' }],
        attendees: [{ seatId: '3A', name: 'Ayesha Khan', gender: 'Female', cnic: '35202-1122334-2', phone: '0300-4471265', age: '26' }],
        total: 3200,
        payment: 'Easypaisa',
        status: 'cancelled',
        meta: { note: 'Demo refund settled to wallet', payment: { method: 'Easypaisa', label: 'Easypaisa · 0300 •••• 265', detail: '0300 •••• 265', reference: 'TXN-SEED-3CXL', status: 'refunded', paidAt: isoAt(-6, 12, 0) } },
      },
      {
        ref: 'MZR-6WQ2S',
        userId: 'u-hamza',
        group: 'travel',
        topic: 'flight',
        itemId: 'flight-serene-522',
        optionId: 'economy',
        tripDate: isoAt(2).slice(0, 10),
        title: 'SereneAir · ER-522',
        subtitle: 'Islamabad → Karachi · Economy',
        from: 'Islamabad',
        to: 'Karachi',
        city: 'Islamabad',
        venue: 'Islamabad International · ISB',
        dateISO: isoAt(2, 14, 0),
        timeLabel: '2:00 PM',
        seats: [{ seatId: '14A', label: '14A', price: 20500, type: 'Economy', row: '14', number: 'A' }],
        attendees: [{ seatId: '14A', name: 'Hamza Raza', gender: 'Male', cnic: '37405-1234567-1', phone: '0345-6620913', age: '29' }],
        total: 20500,
        payment: 'Card',
        status: 'confirmed',
        meta: { gate: 'Gate 7', arrival: 'Terminal 1 · 4:10 PM', payment: { method: 'Card', label: 'Visa •••• 4242', detail: '•••• •••• •••• 4242', reference: 'TXN-SEED-6WQ2', status: 'verified', paidAt: now } },
      },
      {
        ref: 'MZR-2EXPO',
        userId: 'u-sana',
        group: 'entertainment',
        topic: 'expo',
        itemId: 'exp-auto-show',
        optionId: 'general',
        tripDate: isoAt(25).slice(0, 10),
        title: 'Pakistan Auto Show 2027',
        subtitle: 'Expo Centre Lahore · General',
        city: 'Lahore',
        venue: 'Expo Centre Lahore',
        dateISO: isoAt(25, 11, 0),
        timeLabel: '11:00 AM',
        seats: [
          { seatId: 'H-04', label: 'H-04', price: 1200, type: 'General', row: 'H', number: '4' },
          { seatId: 'H-05', label: 'H-05', price: 1200, type: 'General', row: 'H', number: '5' },
        ],
        attendees: [
          { seatId: 'H-04', name: 'Sana Iqbal', gender: 'Female', cnic: '61101-2233445-2', phone: '0333-7712004', age: '27' },
          { seatId: 'H-05', name: 'Zara Malik', gender: 'Female', cnic: '35202-9988776-2', phone: '0301-5560932', age: '25' },
        ],
        total: 2400,
        payment: 'JazzCash',
        status: 'confirmed',
        meta: { gate: 'Hall 2 · East entrance', payment: { method: 'JazzCash', label: 'JazzCash · 0333 •••• 004', detail: '0333 •••• 004', reference: 'TXN-SEED-2EXP', status: 'verified', paidAt: now } },
      },
    ]

    for (const b of seedBookings) {
      insertBookingRow(b, { verifiedBy: b.status === 'confirmed' ? 'u-admin' : null, verifiedAt: b.status === 'confirmed' ? now : null, skipAudit: true })
    }

    logAudit({
      actorId: 'u-admin',
      actorName: 'System Seed',
      action: 'db.seeded',
      entityType: 'database',
      entityId: 'manzar.db',
      details: { users: 5, bookings: seedBookings.length, events: CATALOG.length, travelRoutes: TRAVEL.length, venues: VENUES.length },
    })
  }
}

export function sanitizeUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    city: row.city || 'Lahore',
    role: row.role || 'user',
    createdAt: row.created_at,
  }
}

export function getUserSettings(userId) {
  const row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId)
  if (!row) return { ...DEFAULT_SETTINGS }
  return {
    accent: row.accent || 'gold',
    motion: Boolean(row.motion),
    language: row.language || 'both',
    offers: Boolean(row.offers),
    reminders: Boolean(row.reminders),
  }
}

export function upsertUserSettings(userId, patch) {
  const current = getUserSettings(userId)
  const next = { ...current, ...patch }
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO user_settings (user_id, accent, motion, language, offers, reminders, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      accent = excluded.accent,
      motion = excluded.motion,
      language = excluded.language,
      offers = excluded.offers,
      reminders = excluded.reminders,
      updated_at = excluded.updated_at
  `).run(userId, next.accent, next.motion ? 1 : 0, next.language, next.offers ? 1 : 0, next.reminders ? 1 : 0, now)
  return next
}

function hydrateBookingRow(row) {
  if (!row) return null
  const seatRows = db.prepare('SELECT * FROM booking_seats WHERE booking_ref = ? ORDER BY id ASC').all(row.ref)
  const seats = seatRows.map((s) => ({
    id: s.seat_id,
    seatId: s.seat_id,
    bowlSeatId: s.event_id ? s.seat_id : undefined,
    label: s.seat_label,
    price: s.price,
    type: s.seat_type,
    status: s.status,
    ...(s.section_id ? { sectionId: s.section_id } : {}),
    ...(s.section_name ? { sectionName: s.section_name } : {}),
    ...(s.section_short ? { sectionShort: s.section_short } : {}),
    ...(s.row_label ? { row: /^\d+$/.test(s.row_label) ? Number(s.row_label) : s.row_label } : {}),
    ...(s.seat_number ? { number: /^\d+$/.test(s.seat_number) ? Number(s.seat_number) : s.seat_number } : {}),
    ...(s.gate ? { gate: s.gate } : {}),
    ...(s.gate_label ? { gateLabel: s.gate_label } : {}),
    ...(s.x != null ? { x: s.x, y: s.y, z: s.z, angle: s.angle } : {}),
  }))
  const attendees = seatRows
    .filter((s) => s.attendee_name || s.attendee_gender || s.attendee_cnic)
    .map((s) => ({
      seatId: s.seat_id,
      seatLabel: s.seat_label,
      name: s.attendee_name,
      gender: s.attendee_gender === 'f' ? 'Female' : s.attendee_gender === 'm' ? 'Male' : s.attendee_gender === 'o' ? 'Other' : '',
      cnic: s.attendee_cnic,
      phone: s.attendee_phone,
      age: s.attendee_age,
    }))
  const meta = row.meta_json ? JSON.parse(row.meta_json) : {}
  return {
    ref: row.ref,
    userId: row.user_id,
    group: row.group_type,
    topic: row.topic,
    itemId: row.item_id,
    optionId: row.option_id,
    eventId: row.event_id || undefined,
    venueId: row.venue_id || undefined,
    tripDate: row.trip_date || '',
    title: row.title,
    subtitle: row.subtitle,
    from: row.from_label,
    to: row.to_label,
    city: row.city,
    venue: row.venue,
    dateISO: row.date_iso,
    timeLabel: row.time_label,
    seats,
    attendees,
    total: row.total,
    payment: row.payment_method,
    paymentRef: row.payment_ref,
    status: row.status,
    meta,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    verifiedBy: row.verified_by,
    verifiedAt: row.verified_at,
  }
}

export function listBookings({ userId = null, role = 'user' } = {}) {
  const rows = role === 'admin'
    ? db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all()
    : db.prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC').all(userId || '')
  return rows.map(hydrateBookingRow)
}

export function listAllBookingsForAdmin() {
  return db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all().map(hydrateBookingRow)
}

export function getBookingByRef(ref) {
  const row = db.prepare('SELECT * FROM bookings WHERE ref = ?').get(ref)
  return hydrateBookingRow(row)
}

export function insertBookingRow(input, { verifiedBy = null, verifiedAt = null, skipAudit = false } = {}) {
  const now = new Date().toISOString()
  const ref = input.ref || makeRef()
  const status = input.status || 'pending'
  const tripDate = input.tripDate || input.meta?.tripDate || (input.dateISO ? String(input.dateISO).slice(0, 10) : '')
  const paymentInfo = input.meta?.payment || null
  const paymentRef = paymentInfo?.reference || input.paymentRef || ''
  const attendeeMap = new Map()
  const attendeeList = Array.isArray(input.attendees) ? input.attendees : []
  for (const a of attendeeList) {
    if (a.seatId) attendeeMap.set(String(a.seatId).trim().toLowerCase(), a)
    if (a.seatLabel) attendeeMap.set(String(a.seatLabel).trim().toLowerCase(), a)
  }

  db.prepare(`
    INSERT INTO bookings (
      ref, user_id, group_type, topic, item_id, option_id, event_id, venue_id, trip_date,
      title, subtitle, from_label, to_label, city, venue, date_iso, time_label, total,
      payment_method, payment_ref, status, meta_json, created_at, updated_at, verified_by, verified_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    ref,
    input.userId,
    input.group || 'sports',
    input.topic || '',
    input.itemId || '',
    input.optionId || '',
    input.eventId || input.meta?.eventId || '',
    input.venueId || input.meta?.venueId || '',
    tripDate,
    input.title || '',
    input.subtitle || '',
    input.from || '',
    input.to || '',
    input.city || '',
    input.venue || '',
    input.dateISO || now,
    input.timeLabel || '',
    Number(input.total) || 0,
    input.payment || paymentInfo?.method || '',
    paymentRef,
    status,
    JSON.stringify({ ...(input.meta || {}), tripDate }),
    input.createdAt || now,
    now,
    verifiedBy,
    verifiedAt,
  )

  const insertSeat = db.prepare(`
    INSERT INTO booking_seats (
      booking_ref, item_id, option_id, event_id, trip_date, seat_id, seat_label,
      section_id, section_name, section_short, row_label, seat_number, gate, gate_label,
      price, seat_type, status, x, y, z, angle,
      attendee_name, attendee_gender, attendee_cnic, attendee_phone, attendee_age
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const seatList = input.seats || []
  for (let idx = 0; idx < seatList.length; idx += 1) {
    const s = seatList[idx]
    const seatId = String(s.bowlSeatId || s.seatId || s.id || s.label || '')
    const att =
      attendeeMap.get(seatId.trim().toLowerCase()) ||
      attendeeMap.get(String(s.id || '').trim().toLowerCase()) ||
      attendeeMap.get(String(s.label || '').trim().toLowerCase()) ||
      attendeeList[idx] ||
      {}
    const genderCode = normalizeGender(att.gender || s.gender || '')
    insertSeat.run(
      ref,
      input.itemId || '',
      input.optionId || '',
      input.eventId || input.meta?.eventId || '',
      tripDate,
      seatId,
      String(s.label || seatId),
      s.sectionId || '',
      s.sectionName || '',
      s.sectionShort || '',
      s.row != null ? String(s.row) : '',
      s.number != null ? String(s.number) : '',
      s.gate || '',
      s.gateLabel || '',
      Number(s.price) || 0,
      s.type || '',
      status,
      s.x != null ? Number(s.x) : null,
      s.y != null ? Number(s.y) : null,
      s.z != null ? Number(s.z) : null,
      s.angle != null ? Number(s.angle) : null,
      att.name || '',
      genderCode,
      att.cnic || '',
      att.phone || '',
      att.age != null ? String(att.age) : '',
    )
  }

  db.prepare(`
    INSERT INTO payments (id, booking_ref, method, label, detail, reference, amount, status, paid_at, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uid('pay'),
    ref,
    input.payment || paymentInfo?.method || 'Demo',
    paymentInfo?.label || input.payment || 'Demo payment',
    paymentInfo?.detail || '',
    paymentRef,
    Number(input.total) || 0,
    status === 'confirmed' ? 'verified' : status === 'cancelled' ? 'refunded' : 'paid_pending_verify',
    paymentInfo?.paidAt || now,
    verifiedAt,
  )

  if (!skipAudit) {
    logAudit({
      actorId: input.userId,
      actorName: input.actorName || 'Customer',
      action: 'booking.created',
      entityType: 'booking',
      entityId: ref,
      details: { title: input.title, itemId: input.itemId, optionId: input.optionId, tripDate, seats: (input.seats || []).map((s) => s.label || s.seatId || s.id), total: input.total },
    })
  }

  return getBookingByRef(ref)
}

export function pruneExpiredHolds(now = Date.now()) {
  const result = db.prepare('DELETE FROM seat_holds WHERE expires_at <= ?').run(now)
  return result.changes || 0
}

export function getSeatAvailability({ mode = 'grid', itemId = '', optionId = '', tripDate = '', eventId = '', ownerId = '' }) {
  const now = Date.now()
  pruneExpiredHolds(now)

  const confirmedIds = []
  const pendingIds = []
  const soldIds = []
  const genderBySeatId = {}
  const statusBySeatId = {}
  const heldByOthers = []
  const heldByMe = []

  if (mode === 'bowl') {
    const rows = db.prepare(`
      SELECT seat_id, status, attendee_gender, booking_ref
      FROM booking_seats
      WHERE event_id = ? AND status IN ('pending', 'confirmed')
    `).all(eventId)
    for (const r of rows) {
      soldIds.push(r.seat_id)
      statusBySeatId[r.seat_id] = r.status
      if (r.status === 'confirmed') confirmedIds.push(r.seat_id)
      else pendingIds.push(r.seat_id)
      if (r.attendee_gender) genderBySeatId[r.seat_id] = r.attendee_gender
    }

    const holds = db.prepare(`
      SELECT seat_id, owner_id, expires_at
      FROM seat_holds
      WHERE scope_type = 'bowl' AND event_id = ? AND expires_at > ?
    `).all(eventId, now)
    for (const h of holds) {
      if (statusBySeatId[h.seat_id]) continue
      if (ownerId && h.owner_id === ownerId) heldByMe.push(h.seat_id)
      else {
        heldByOthers.push(h.seat_id)
        statusBySeatId[h.seat_id] = 'held'
      }
    }
  } else {
    const rows = tripDate
      ? db.prepare(`
          SELECT seat_id, seat_label, status, attendee_gender, booking_ref
          FROM booking_seats
          WHERE item_id = ? AND option_id = ? AND (trip_date = ? OR trip_date = '' OR trip_date IS NULL)
            AND status IN ('pending', 'confirmed')
        `).all(itemId, optionId, tripDate)
      : db.prepare(`
          SELECT seat_id, seat_label, status, attendee_gender, booking_ref
          FROM booking_seats
          WHERE item_id = ? AND option_id = ? AND status IN ('pending', 'confirmed')
        `).all(itemId, optionId)

    for (const r of rows) {
      const id = r.seat_id || r.seat_label
      if (!soldIds.includes(id)) soldIds.push(id)
      if (r.seat_label && r.seat_label !== id && !soldIds.includes(r.seat_label)) soldIds.push(r.seat_label)
      statusBySeatId[id] = r.status
      if (r.seat_label) statusBySeatId[r.seat_label] = r.status
      if (r.status === 'confirmed') {
        if (!confirmedIds.includes(id)) confirmedIds.push(id)
      } else if (!pendingIds.includes(id)) {
        pendingIds.push(id)
      }
      if (r.attendee_gender) {
        genderBySeatId[id] = r.attendee_gender
        if (r.seat_label) genderBySeatId[r.seat_label] = r.attendee_gender
      }
    }

    const holds = tripDate
      ? db.prepare(`
          SELECT seat_id, owner_id, expires_at
          FROM seat_holds
          WHERE scope_type = 'grid' AND item_id = ? AND option_id = ? AND (trip_date = ? OR trip_date = '')
            AND expires_at > ?
        `).all(itemId, optionId, tripDate, now)
      : db.prepare(`
          SELECT seat_id, owner_id, expires_at
          FROM seat_holds
          WHERE scope_type = 'grid' AND item_id = ? AND option_id = ? AND expires_at > ?
        `).all(itemId, optionId, now)

    for (const h of holds) {
      if (statusBySeatId[h.seat_id]) continue
      if (ownerId && h.owner_id === ownerId) heldByMe.push(h.seat_id)
      else {
        heldByOthers.push(h.seat_id)
        statusBySeatId[h.seat_id] = 'held'
      }
    }
  }

  return {
    mode,
    itemId,
    optionId,
    tripDate,
    eventId,
    confirmedIds,
    pendingIds,
    soldIds,
    heldByOthers,
    heldByMe,
    genderBySeatId,
    statusBySeatId,
    checkedAt: new Date(now).toISOString(),
  }
}

export function createBookingAtomic(input, actorUser) {
  const isBowl = Boolean(input.eventId && input.optionId === 'bowl-3d')
  const mode = isBowl ? 'bowl' : 'grid'
  const tripDate = input.tripDate || input.meta?.tripDate || (input.dateISO ? String(input.dateISO).slice(0, 10) : '')
  const ownerId = input.ownerId || ''
  const seatIds = (input.seats || []).map((s) => String(s.bowlSeatId || s.seatId || s.id || s.label || '')).filter(Boolean)

  db.exec('BEGIN IMMEDIATE')
  try {
    const avail = getSeatAvailability({
      mode,
      itemId: input.itemId || '',
      optionId: input.optionId || '',
      tripDate,
      eventId: input.eventId || '',
      ownerId,
    })
    const soldSet = new Set(avail.soldIds)
    const heldSet = new Set(avail.heldByOthers)
    const soldConflicts = seatIds.filter((id) => soldSet.has(id))
    const holdConflicts = seatIds.filter((id) => heldSet.has(id))

    if (soldConflicts.length || holdConflicts.length) {
      db.exec('ROLLBACK')
      return { ok: false, soldConflicts, holdConflicts }
    }

    const booking = insertBookingRow({
      ...input,
      userId: actorUser.id,
      actorName: actorUser.name,
      tripDate,
      status: 'pending',
    })

    // Remove holds for booked seats so they transition cleanly from held -> pending
    const deleteHold = isBowl
      ? db.prepare(`DELETE FROM seat_holds WHERE scope_type = 'bowl' AND event_id = ? AND seat_id = ?`)
      : db.prepare(`DELETE FROM seat_holds WHERE scope_type = 'grid' AND item_id = ? AND option_id = ? AND trip_date = ? AND seat_id = ?`)
    for (const sid of seatIds) {
      if (isBowl) deleteHold.run(input.eventId || '', sid)
      else deleteHold.run(input.itemId || '', input.optionId || '', tripDate, sid)
    }

    db.exec('COMMIT')
    return { ok: true, booking }
  } catch (err) {
    try { db.exec('ROLLBACK') } catch {}
    throw err
  }
}

export function verifyBookingTx(ref, adminUser) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const existing = db.prepare('SELECT * FROM bookings WHERE ref = ?').get(ref)
    if (!existing) {
      db.exec('ROLLBACK')
      return null
    }
    const now = new Date().toISOString()
    db.prepare(`UPDATE bookings SET status = 'confirmed', verified_by = ?, verified_at = ?, updated_at = ? WHERE ref = ?`)
      .run(adminUser.id, now, now, ref)
    db.prepare(`UPDATE booking_seats SET status = 'confirmed' WHERE booking_ref = ?`)
      .run(ref)
    db.prepare(`UPDATE payments SET status = 'verified', verified_at = ? WHERE booking_ref = ?`)
      .run(now, ref)
    logAudit({
      actorId: adminUser.id,
      actorName: adminUser.name,
      action: 'booking.verified',
      entityType: 'booking',
      entityId: ref,
      details: { title: existing.title, itemId: existing.item_id, optionId: existing.option_id, tripDate: existing.trip_date, eventId: existing.event_id },
    })
    db.exec('COMMIT')
    return getBookingByRef(ref)
  } catch (err) {
    try { db.exec('ROLLBACK') } catch {}
    throw err
  }
}

export function cancelBookingTx(ref, actorUser) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const existing = db.prepare('SELECT * FROM bookings WHERE ref = ?').get(ref)
    if (!existing) {
      db.exec('ROLLBACK')
      return null
    }
    const now = new Date().toISOString()
    db.prepare(`UPDATE bookings SET status = 'cancelled', updated_at = ? WHERE ref = ?`)
      .run(now, ref)
    db.prepare(`UPDATE booking_seats SET status = 'cancelled' WHERE booking_ref = ?`)
      .run(ref)
    db.prepare(`UPDATE payments SET status = 'refunded' WHERE booking_ref = ?`)
      .run(ref)
    logAudit({
      actorId: actorUser.id,
      actorName: actorUser.name,
      action: 'booking.cancelled',
      entityType: 'booking',
      entityId: ref,
      details: { title: existing.title, itemId: existing.item_id, optionId: existing.option_id, tripDate: existing.trip_date, eventId: existing.event_id },
    })
    db.exec('COMMIT')
    return getBookingByRef(ref)
  } catch (err) {
    try { db.exec('ROLLBACK') } catch {}
    throw err
  }
}

export function listCustomEvents() {
  return db.prepare(`SELECT * FROM events WHERE source = 'admin' ORDER BY created_at DESC`).all().map((row) => ({
    id: row.id,
    group: row.group_type,
    topic: row.topic,
    title: row.title,
    subtitle: row.subtitle,
    city: row.city,
    venue: row.venue,
    address: row.address,
    dateISO: row.date_iso,
    gates: row.gates,
    priceFrom: row.price_from,
    badges: row.badges_json ? JSON.parse(row.badges_json) : [],
    options: row.options_json ? JSON.parse(row.options_json) : buildEventOptions({ group: row.group_type, topic: row.topic, price: row.price_from }),
    art: row.art_json ? JSON.parse(row.art_json) : null,
    note: row.note,
    source: row.source,
    createdAt: row.created_at,
  }))
}

export function getDatabaseStats() {
  const tables = ['users', 'sessions', 'user_settings', 'cities', 'venues', 'events', 'travel_routes', 'bookings', 'booking_seats', 'seat_holds', 'payments', 'audit_logs']
  const counts = {}
  for (const t of tables) {
    counts[t] = db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c
  }
  let sizeBytes = 0
  try {
    sizeBytes = fs.statSync(DB_PATH).size
  } catch {}
  return {
    engine: 'SQLite (WAL mode)',
    file: path.basename(DB_PATH),
    sizeKB: Math.round((sizeBytes / 1024) * 10) / 10,
    counts,
    updatedAt: new Date().toISOString(),
  }
}

function ensureCatalogVenuesAndEvents() {
  const insertVenue = db.prepare(`
    INSERT OR IGNORE INTO venues (
      id, name, short_name, city_id, city_name, category, template, status, photo, photo_alt, photo_note,
      address, tagline, fact_line, capacity, capacity_label, opened, renovated, home, note, seed,
      bowl_json, sections_json, facts_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  for (const v of VENUES) {
    insertVenue.run(
      v.id, v.name, v.shortName || '', v.city || '', v.cityName || '',
      v.category || 'sports', v.template || 'stadium', v.status || 'live',
      v.photo || null, v.photoAlt || '', v.photoNote || '',
      v.address || '', v.tagline || '', v.factLine || '',
      v.capacity || 0, v.capacityLabel || '', v.opened || '', v.renovated || null,
      v.home || '', v.note || '', v.seed || '',
      v.bowl ? JSON.stringify(v.bowl) : null,
      v.sections ? JSON.stringify(v.sections) : null,
      v.facts ? JSON.stringify(v.facts) : null,
    )
  }

  const insertEvent = db.prepare(`
    INSERT OR IGNORE INTO events (
      id, venue_id, event_id, group_type, topic, title, subtitle, series, format, city, venue, address,
      date_iso, time_label, gates, price_from, teams_json, badges_json, options_json, art_json, film_json,
      note, source, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const now = new Date().toISOString()
  for (const item of CATALOG) {
    const st = STADIUM_EVENTS.find((e) => e.id === item.eventId)
    insertEvent.run(
      item.id,
      item.venue3d || null,
      item.eventId || null,
      item.group,
      item.topic,
      item.title,
      item.subtitle || '',
      st?.series || '',
      st?.format || '',
      item.city || '',
      item.venue || '',
      item.address || '',
      item.dateISO,
      st?.time || '',
      item.gates || st?.gates || '',
      item.priceFrom || 0,
      item.teams ? JSON.stringify(item.teams) : null,
      item.badges ? JSON.stringify(item.badges) : null,
      item.options ? JSON.stringify(item.options) : null,
      item.art ? JSON.stringify(item.art) : null,
      item.film ? JSON.stringify(item.film) : null,
      item.note || '',
      'catalog',
      'u-admin',
      now,
    )
  }
}

initSchema()
seedIfEmpty()
ensureCatalogVenuesAndEvents()

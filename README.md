# Manzar — Full-Stack 3D Seat Booking Platform

> *Pehle manzar dekho, phir seat lo.*

Manzar is a full-stack stadium, cinema, hall, and intercity travel (bus / train / flight) booking platform with **real-time SQLite persistence**, **Server-Sent Events (SSE) live sync**, and **realistic interactive 3D coaches & stadiums**.

## Quick Start (Pitch Mode — Single Command)

```bash
npm install
npm run build
npm start
```

Open **http://localhost:4000**

For development (hot-reload frontend + backend API):

```bash
npm run dev
```
- Frontend: http://localhost:5173 (proxies `/api` to backend)
- Backend API + SQLite DB: http://localhost:4000

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo@manzar.pk` | `manzar123` |
| Admin | `admin@manzar.pk` | `admin123` |

## What Was Fixed & Built

1. **Real-Time Database Fix (Booked & Approved Bus Seats Sync)**
   - Replaced fragile browser-only `localStorage` persistence with a real **SQLite (WAL mode)** relational database at `server/data/manzar.db`.
   - Every seat booking, 5-minute hold, admin verification, cancellation, and event creation runs atomically inside SQLite transactions with conflict prevention (`409 Conflict` if double-booked).
   - Connected **Server-Sent Events (`/api/stream`)** so when a user books a seat or an admin verifies/rejects payment, **every open browser tab, 2D seat map, 3D bus, and 3D stadium updates instantaneously**.
   - Fixed seat status matching by `(item_id, option_id, trip_date, seat_id)` for travel/events and `(event_id, seat_id)` for 3D stadiums, eliminated in-place object mutation bugs in `markSeatGenders`, and clearly distinguished **Available**, **Yours**, **Pending Admin Approval (amber)**, **On Hold**, and **Booked / Confirmed (with ♂/♀ passenger indicator)**.

2. **Realistic Real-Time 3D Luxury Bus (`src/components/seatview/RealisticBus3D.jsx`)**
   - Operator-specific coach liveries (**Daewoo Express**, **Faisal Movers**, **Skyways**, **Niazi Express**, **Bilal Travels**, **Q-Connect**).
   - Three live 3D modes: **Interior 3D** (roof cutaway for seat picking), **Seat View** (eye-level POV looking down the aisle onto the motorway), and **Exterior 3D** (aerodynamic coach body, alloy wheels, LED headlights/tail lights, destination LED matrix board).
   - Ergonomic sculpted seats with curved cushions, reclined backrests, bolsters, white antimacassar headrest covers, armrests, LED aisle strips, overhead luggage racks, right-hand-drive cockpit, glowing dashboard, and overhead live route TV showing real-time DB seat counts!

3. **Realistic Real-Time 3D Stadiums (`src/components/venue/`)**
   - Live interactive **Day / Dusk / Night** lighting switcher with atmospheric sky dome, golden-hour sunset glow, and night starfield.
   - Angled floodlight truss towers with volumetric night light halos.
   - Animated LED boundary perimeter advertising ribbon.
   - Live **Jumbotron scoreboard** displaying match teams and real-time DB free/total seat counts.
   - Full real-time sync of booked, pending, held, and selected seats across all 4 stadiums (Gaddafi, National Bank, Rawalpindi, Iqbal).

4. **Database Schema (12 Normalized SQLite Tables)**
   - `cities`, `users`, `user_settings`, `sessions`, `venues`, `events`, `travel_routes`, `bookings`, `booking_seats`, `seat_holds`, `payments`, `audit_logs`
   - View live row counts, payments, and audit log stream in **Admin Console → Database**.

## Suggested Pitch Demo Flow

1. Sign in as **Customer** (`demo@manzar.pk` / `manzar123`).
2. Go to **Travel → Bus → Daewoo Express (Lahore → Islamabad)**.
3. Show **Interior 3D**, **Seat View**, and **Exterior 3D** (point out **DB Live** badge, live route TV, and pre-booked ♀ seats `2A`, `2B` + pending ♂ seat `4C`).
4. Pick a free seat (e.g. `1A`), fill details, and pay (JazzCash/Card test `4242...`).
5. Click **Open seat map** on the ticket → seat `1A` is now locked as **Pending**.
6. Sign in as **Admin** (`admin@manzar.pk` / `admin123`) → **Verify & confirm** payment → inspect **Database** tab to show live SQLite tables & audit trail.
7. Click **View Seat Map** → seat `1A` is now **Booked / Confirmed** in BOTH the 2D grid and 3D luxury coach!
8. Open **3D Stadium (Gaddafi Stadium)** → toggle **Day / Dusk / Night** → point out the live Jumbotron, floodlights, LED perimeter ribbon, and live seat availability.

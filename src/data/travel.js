import { addMinutes, durationLabel, isoAt, timeLabel } from '../lib/format.js'
import { PK_CITIES } from './catalog.js'

export const MODES = [
  { id: 'bus', label: 'Bus', icon: 'bus', blurb: 'Daewoo, Faisal Movers, Skyways & more' },
  { id: 'train', label: 'Train', icon: 'train', blurb: 'Rabta names, numbers, classes & times' },
  { id: 'flight', label: 'Flight', icon: 'plane', blurb: 'PIA, AirSial, SereneAir, Fly Jinnah' },
]

export const cityName = (id) => PK_CITIES.find((c) => c.id === id)?.name || id

const STATIONS = {
  karachi: 'Karachi Cantt',
  lahore: 'Lahore Junction',
  islamabad: 'Islamabad',
  rawalpindi: 'Rawalpindi',
  peshawar: 'Peshawar Cantt',
  quetta: 'Quetta',
  sialkot: 'Sialkot Junction',
  sargodha: 'Sargodha',
  multan: 'Multan Cantt',
  hyderabad: 'Hyderabad',
  faisalabad: 'Faisalabad',
  gujranwala: 'Gujranwala',
}

const AIRPORTS = {
  karachi: 'Jinnah International · KHI',
  lahore: 'Allama Iqbal International · LHE',
  islamabad: 'Islamabad International · ISB',
  rawalpindi: 'Islamabad International · ISB',
  peshawar: 'Bacha Khan International · PEW',
  quetta: 'Quetta International · UET',
  skardu: 'Skardu International · KDU',
  multan: 'Multan International · MUX',
  sialkot: 'Sialkot International · SKT',
  faisalabad: 'Faisalabad International · LYP',
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function busOptions(fare, primary = 'Business') {
  const secondary = primary === 'Executive' ? 'Business' : 'Executive'
  const secondaryFare = Math.round((fare * 1.18) / 50) * 50
  return [
    {
      id: slug(primary),
      label: `${primary} Class`,
      price: fare,
      layout: 'bus',
      rows: 12,
      cols: 4,
      aisleAfter: [2],
      rowLabel: 'number',
      perks: 'Reclining seat · AC · Wi-Fi · charging point',
    },
    {
      id: slug(secondary),
      label: `${secondary} Class`,
      price: secondaryFare,
      layout: 'bus',
      rows: 10,
      cols: 4,
      aisleAfter: [2],
      rowLabel: 'number',
      perks: 'Extra legroom · snacks · priority boarding',
    },
  ]
}

function trainOption(coach, label, price, { rows = 14, cols = 5, aisleAfter = [3], perks = '' } = {}) {
  return {
    id: slug(label),
    label,
    price,
    layout: 'train',
    rows,
    cols,
    aisleAfter,
    rowLabel: 'number',
    coach,
    perks,
  }
}

function flightOptions(fare) {
  return [
    {
      id: 'economy',
      label: 'Economy',
      price: fare,
      layout: 'plane',
      rows: 18,
      cols: 6,
      aisleAfter: [3],
      rowLabel: 'number',
      perks: '20kg checked · cabin bag · meal',
    },
    {
      id: 'business',
      label: 'Business',
      price: Math.round((fare * 2.25) / 100) * 100,
      layout: 'plane',
      rows: 4,
      cols: 4,
      aisleAfter: [2],
      rowLabel: 'number',
      perks: 'Flat bed · lounge access · 40kg checked',
    },
  ]
}

function bus(id, operator, from, to, depart, durationMin, fare, primary = 'Business') {
  return {
    id: `bus-${id}`,
    mode: 'bus',
    operator,
    service: `${primary} Class`,
    from,
    to,
    depart,
    durationMin,
    station: `${operator} terminal · ${cityName(from)}`,
    arrivalStation: `${operator} terminal · ${cityName(to)}`,
    options: busOptions(fare, primary),
    amenities: ['Wi-Fi', 'AC', 'Charging', 'Snacks'],
    rating: 4.6,
  }
}

function train(id, name, number, from, to, depart, durationMin, classes) {
  return {
    id: `train-${id}`,
    mode: 'train',
    operator: name,
    service: number,
    from,
    to,
    depart,
    durationMin,
    station: STATIONS[from] || cityName(from),
    arrivalStation: STATIONS[to] || cityName(to),
    options: classes,
    amenities: ['AC classes', 'Dining car', 'Charging'],
    rating: 4.3,
  }
}

function flight(id, airline, number, from, to, depart, durationMin, fare) {
  return {
    id: `flight-${id}`,
    mode: 'flight',
    operator: airline,
    service: number,
    from,
    to,
    depart,
    durationMin,
    station: AIRPORTS[from] || cityName(from),
    arrivalStation: AIRPORTS[to] || cityName(to),
    options: flightOptions(fare),
    amenities: ['Cabin bag', 'Meal', 'Seat selection'],
    rating: 4.4,
  }
}

export const TRAVEL = [
  // — Bus (Bookme-style operators and schedules) —
  bus('daewoo-lhr-isb-0700', 'Daewoo Express', 'lahore', 'islamabad', '07:00', 260, 3200),
  bus('daewoo-lhr-isb-1530', 'Daewoo Express', 'lahore', 'islamabad', '15:30', 260, 3200),
  bus('faisal-lhr-khi-1800', 'Faisal Movers', 'lahore', 'karachi', '18:00', 990, 6500, 'Executive'),
  bus('faisal-khi-lhr-1900', 'Faisal Movers', 'karachi', 'lahore', '19:00', 990, 6500, 'Executive'),
  bus('skyways-isb-lhr-0900', 'Skyways', 'islamabad', 'lahore', '09:00', 280, 2900),
  bus('niazi-mux-lhr-2230', 'Niazi Express', 'multan', 'lahore', '22:30', 330, 1850),
  bus('bilal-khi-hyd-0800', 'Bilal Travels', 'karachi', 'hyderabad', '08:00', 120, 950),
  bus('qconnect-khi-lhr-2000', 'Q-Connect', 'karachi', 'lahore', '20:00', 960, 5800, 'Executive'),
  bus('daewoo-lhr-mux-1000', 'Daewoo Express', 'lahore', 'multan', '10:00', 300, 2600),
  bus('faisal-fsd-lhr-0730', 'Faisal Movers', 'faisalabad', 'lahore', '07:30', 150, 1400),
  bus('skyways-pew-isb-0630', 'Skyways', 'peshawar', 'islamabad', '06:30', 150, 1500),
  bus('daewoo-rwp-lhr-1100', 'Daewoo Express', 'rawalpindi', 'lahore', '11:00', 270, 3000),

  // — Train (Rabta-style names, numbers and classes) —
  train('tezgam-up', 'Tezgam', '7 UP', 'karachi', 'lahore', '17:00', 1020, [
    trainOption('B1', 'AC Business', 6500, { rows: 10, cols: 4, aisleAfter: [2], perks: '2+2 recliner · meals included' }),
    trainOption('C1', 'AC Standard', 4800, { perks: '3+2 AC coach · charging points' }),
    trainOption('E1', 'Economy', 1750, { rows: 16, perks: 'Fan coach · open windows' }),
  ]),
  train('greenline-up', 'Green Line Express', '5 UP', 'karachi', 'islamabad', '22:00', 990, [
    trainOption('S1', 'AC Sleeper', 9500, { rows: 9, cols: 4, aisleAfter: [2], perks: 'Berth · privacy curtain · meals' }),
    trainOption('B1', 'AC Business', 7200, { rows: 10, cols: 4, aisleAfter: [2], perks: '2+2 recliner · Wi-Fi' }),
    trainOption('C1', 'AC Standard', 5400, { perks: '3+2 AC coach' }),
  ]),
  train('karakoram-up', 'Karakoram Express', '41 UP', 'karachi', 'lahore', '15:00', 1050, [
    trainOption('B1', 'AC Business', 6200, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 4300, {}),
    trainOption('E1', 'Economy', 1650, { rows: 16 }),
  ]),
  train('iqbal-up', 'Allama Iqbal Express', '17 UP', 'karachi', 'sialkot', '20:00', 1200, [
    trainOption('C1', 'AC Standard', 4900, {}),
    trainOption('E1', 'Economy', 1900, { rows: 16 }),
  ]),
  train('awam-up', 'Awam Express', '13 UP', 'karachi', 'peshawar', '06:00', 1740, [
    trainOption('C1', 'AC Standard', 5600, {}),
    trainOption('E1', 'Economy', 2200, { rows: 16 }),
  ]),
  train('khyber-up', 'Khyber Mail', '1 UP', 'karachi', 'peshawar', '22:30', 2010, [
    trainOption('S1', 'AC Sleeper', 11500, { rows: 9, cols: 4, aisleAfter: [2] }),
    trainOption('B1', 'AC Business', 8200, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 6200, {}),
    trainOption('E1', 'Economy', 2400, { rows: 16 }),
  ]),
  train('jaffar-up', 'Jaffar Express', '39 UP', 'quetta', 'peshawar', '09:00', 1560, [
    trainOption('B1', 'AC Business', 7400, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 5300, {}),
    trainOption('E1', 'Economy', 2100, { rows: 16 }),
  ]),
  train('pakistan-up', 'Pakistan Express', '45 UP', 'karachi', 'rawalpindi', '16:00', 1290, [
    trainOption('B1', 'AC Business', 6800, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 4900, {}),
    trainOption('E1', 'Economy', 2000, { rows: 16 }),
  ]),
  train('sirsyed-up', 'Sir Syed Express', '21 UP', 'rawalpindi', 'karachi', '08:15', 1320, [
    trainOption('B1', 'AC Business', 6800, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 4900, {}),
    trainOption('E1', 'Economy', 2000, { rows: 16 }),
  ]),
  train('millat-up', 'Millat Express', '15 UP', 'karachi', 'sargodha', '19:30', 1140, [
    trainOption('C1', 'AC Standard', 4600, {}),
    trainOption('E1', 'Economy', 1800, { rows: 16 }),
  ]),
  train('tezgam-down', 'Tezgam', '8 DN', 'lahore', 'karachi', '17:30', 1020, [
    trainOption('B1', 'AC Business', 6500, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 4800, {}),
    trainOption('E1', 'Economy', 1750, { rows: 16 }),
  ]),
  train('greenline-down', 'Green Line Express', '6 DN', 'islamabad', 'karachi', '22:30', 990, [
    trainOption('S1', 'AC Sleeper', 9500, { rows: 9, cols: 4, aisleAfter: [2] }),
    trainOption('B1', 'AC Business', 7200, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 5400, {}),
  ]),
  train('karakoram-down', 'Karakoram Express', '42 DN', 'lahore', 'karachi', '14:30', 1050, [
    trainOption('B1', 'AC Business', 6200, { rows: 10, cols: 4, aisleAfter: [2] }),
    trainOption('C1', 'AC Standard', 4300, {}),
    trainOption('E1', 'Economy', 1650, { rows: 16 }),
  ]),

  // — Flights (Bookme-style domestic schedule) —
  flight('pia-304', 'PIA', 'PK-304', 'lahore', 'karachi', '08:00', 110, 18500),
  flight('airsial-142', 'AirSial', 'PF-142', 'karachi', 'lahore', '10:15', 115, 16800),
  flight('serene-522', 'SereneAir', 'ER-522', 'islamabad', 'karachi', '14:00', 130, 20500),
  flight('flyjinnah-862', 'Fly Jinnah', '9P-862', 'lahore', 'islamabad', '18:30', 65, 12500),
  flight('airblue-402', 'Airblue', 'PA-402', 'karachi', 'islamabad', '07:20', 125, 19500),
  flight('pia-351', 'PIA', 'PK-351', 'karachi', 'quetta', '12:10', 90, 14800),
  flight('airsial-733', 'AirSial', 'PF-733', 'islamabad', 'skardu', '06:45', 70, 22500),
  flight('pia-305', 'PIA', 'PK-305', 'karachi', 'lahore', '17:45', 110, 18500),
  flight('serene-521', 'SereneAir', 'ER-521', 'karachi', 'islamabad', '09:00', 130, 20500),
  flight('flyjinnah-861', 'Fly Jinnah', '9P-861', 'islamabad', 'lahore', '16:00', 65, 12500),
  flight('airblue-401', 'Airblue', 'PA-401', 'islamabad', 'karachi', '19:30', 125, 19500),
  flight('pia-352', 'PIA', 'PK-352', 'quetta', 'karachi', '14:30', 90, 14800),
]

export function travelById(id) {
  return TRAVEL.find((trip) => trip.id === id)
}

export function todayISO(offset = 0) {
  return isoAt(offset).slice(0, 10)
}

export function tripItem(schedule, day = todayISO()) {
  const departISO = `${day}T${schedule.depart}:00+05:00`
  const arriveISO = addMinutes(departISO, schedule.durationMin)
  const priceFrom = Math.min(...schedule.options.map((option) => option.price))
  return {
    id: schedule.id,
    group: 'travel',
    topic: schedule.mode,
    title: schedule.mode === 'train' ? `${schedule.operator} · ${schedule.service}` : schedule.operator,
    service: schedule.service,
    subtitle: `${cityName(schedule.from)} → ${cityName(schedule.to)}`,
    from: schedule.from,
    to: schedule.to,
    fromLabel: cityName(schedule.from),
    toLabel: cityName(schedule.to),
    city: cityName(schedule.from),
    venue: schedule.station,
    arrivalVenue: schedule.arrivalStation,
    dateISO: departISO,
    day,
    arriveISO,
    durationMin: schedule.durationMin,
    departure: schedule.depart,
    arrival: timeLabel(arriveISO),
    priceFrom,
    options: schedule.options,
    amenities: schedule.amenities,
    rating: schedule.rating,
    mode: schedule.mode,
    badges: [
      schedule.mode === 'train' ? `Train ${schedule.service}` : schedule.service,
      durationLabel(schedule.durationMin),
    ],
    note:
      schedule.mode === 'train'
        ? 'Rabta-style demo schedule. Coach, class and seat are assigned at booking.'
        : schedule.mode === 'flight'
          ? 'Demo schedule. Fares are illustrative and no payment is taken.'
          : 'Bookme-style demo schedule. Boarding point is printed on the ticket.',
  }
}

export function searchTravel({ mode = 'bus', from = '', to = '', date = todayISO(1) } = {}) {
  return TRAVEL.filter((trip) => trip.mode === mode)
    .filter((trip) => (!from || trip.from === from) && (!to || trip.to === to))
    .map((trip) => tripItem(trip, date))
    .sort((a, b) => a.departure.localeCompare(b.departure))
}

export function travelCitiesForMode(mode) {
  const ids = new Set(TRAVEL.filter((trip) => trip.mode === mode).flatMap((trip) => [trip.from, trip.to]))
  return PK_CITIES.filter((city) => ids.has(city.id))
}

import { isoAt } from '../lib/format.js'

export const GROUPS = [
  {
    id: 'sports',
    name: 'Sports',
    urdu: 'کھیل',
    tagline: 'Cricket under lights',
    blurb: 'PSL season, international series and domestic finals at Pakistan’s biggest grounds.',
    icon: 'trophy',
    art: { from: '#0b3d2e', to: '#06251c', ink: '#fccc00' },
    topics: [
      { id: 'all', label: 'All sports' },
      { id: 'psl', label: 'PSL Season 11' },
      { id: 'international', label: 'International' },
      { id: 'domestic', label: 'Domestic' },
    ],
  },
  {
    id: 'entertainment',
    name: 'Entertainment & Events',
    urdu: 'تفریح',
    tagline: 'Screens, stages & expos',
    blurb: 'Cinema showtimes, Expo Centre halls and public festivals across the country.',
    icon: 'sparkles',
    art: { from: '#3b1d55', to: '#1c0f2e', ink: '#fccc00' },
    topics: [
      { id: 'all', label: 'Everything' },
      { id: 'cinema', label: 'Cinema' },
      { id: 'expo', label: 'Expo Centre' },
      { id: 'public', label: 'Public events' },
    ],
  },
  {
    id: 'travel',
    name: 'Travel',
    urdu: 'سفر',
    tagline: 'Bus, train & flight',
    blurb: 'Bookme-style bus and air schedules plus Rabta train names, classes and times.',
    icon: 'bus',
    art: { from: '#0c2b4a', to: '#071a2e', ink: '#fccc00' },
    topics: [
      { id: 'bus', label: 'Bus' },
      { id: 'train', label: 'Train' },
      { id: 'flight', label: 'Flight' },
    ],
  },
]

export const PK_CITIES = [
  { id: 'karachi', name: 'Karachi', urdu: 'کراچی' },
  { id: 'lahore', name: 'Lahore', urdu: 'لاہور' },
  { id: 'islamabad', name: 'Islamabad', urdu: 'اسلام آباد' },
  { id: 'rawalpindi', name: 'Rawalpindi', urdu: 'راولپنڈی' },
  { id: 'faisalabad', name: 'Faisalabad', urdu: 'فیصل آباد' },
  { id: 'multan', name: 'Multan', urdu: 'ملتان' },
  { id: 'peshawar', name: 'Peshawar', urdu: 'پشاور' },
  { id: 'quetta', name: 'Quetta', urdu: 'کوئٹہ' },
  { id: 'sialkot', name: 'Sialkot', urdu: 'سیالکوٹ' },
  { id: 'hyderabad', name: 'Hyderabad', urdu: 'حیدرآباد' },
  { id: 'gujranwala', name: 'Gujranwala', urdu: 'گوجرانوالہ' },
  { id: 'sargodha', name: 'Sargodha', urdu: 'سرگودھا' },
  { id: 'skardu', name: 'Skardu', urdu: 'سکردو' },
]

const letterCols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function stadiumOptions({ general = 1500, premium = 3200, vip = 6500 }) {
  return [
    {
      id: 'general',
      label: 'General Enclosure',
      price: general,
      layout: 'stadium',
      rows: 12,
      cols: 20,
      aisleAfter: [5, 16],
      rowLabel: 'number',
      perks: 'Behind the boundary · lively crowd',
    },
    {
      id: 'premium',
      label: 'Premium Stand',
      price: premium,
      layout: 'stadium',
      rows: 9,
      cols: 20,
      aisleAfter: [5, 16],
      rowLabel: 'number',
      perks: 'Side-on view · covered seating',
    },
    {
      id: 'vip',
      label: 'VIP Box',
      price: vip,
      layout: 'stadium',
      rows: 5,
      cols: 14,
      aisleAfter: [7],
      rowLabel: 'number',
      perks: 'Pitch-facing · lounge access · padded seat',
    },
  ]
}

function cinemaOptions({ standard = 1200, gold = 2400, recliner = 3600 }) {
  return [
    {
      id: 'standard',
      label: 'Standard',
      price: standard,
      layout: 'cinema',
      rows: 10,
      cols: 14,
      aisleAfter: [2, 12],
      rowLabel: 'letter',
      perks: 'Dolby Atmos · stadium seating',
    },
    {
      id: 'gold',
      label: 'Gold',
      price: gold,
      layout: 'cinema',
      rows: 6,
      cols: 12,
      aisleAfter: [2, 10],
      rowLabel: 'letter',
      perks: 'Wider seat · centre rows',
    },
    {
      id: 'recliner',
      label: 'Luxe Recliner',
      price: recliner,
      layout: 'cinema',
      rows: 3,
      cols: 8,
      aisleAfter: [4],
      rowLabel: 'letter',
      perks: 'Full recline · table service',
    },
  ]
}

function hallOptions({ general = 1000, premium = 2200 }) {
  return [
    {
      id: 'general',
      label: 'General',
      price: general,
      layout: 'hall',
      rows: 11,
      cols: 16,
      aisleAfter: [4, 12],
      rowLabel: 'letter',
      perks: 'Numbered hall seating',
    },
    {
      id: 'premium',
      label: 'Premium',
      price: premium,
      layout: 'hall',
      rows: 6,
      cols: 12,
      aisleAfter: [6],
      rowLabel: 'letter',
      perks: 'Front block · fast-track entry',
    },
  ]
}

const LQ = { name: 'Lahore Qalandars', short: 'LQ', color: '#12624f' }
const KK = { name: 'Karachi Kings', short: 'KK', color: '#2059a8' }
const IU = { name: 'Islamabad United', short: 'IU', color: '#c53030' }
const PZ = { name: 'Peshawar Zalmi', short: 'PZ', color: '#f2c11b' }
const MS = { name: 'Multan Sultans', short: 'MS', color: '#3b7a57' }
const PAK = { name: 'Pakistan', short: 'PAK', color: '#0b5d3b' }
const NZ = { name: 'New Zealand', short: 'NZ', color: '#23262b' }
const SA = { name: 'South Africa', short: 'SA', color: '#007a4d' }

export const SPORTS = [
  {
    id: 'spt-psl-08',
    group: 'sports',
    topic: 'psl',
    title: 'Lahore Qalandars vs Karachi Kings',
    subtitle: 'PSL Season 11 · Match 8 · Night',
    city: 'Lahore',
    venue: 'Gaddafi Stadium',
    address: 'Gulberg III, Lahore',
    dateISO: isoAt(6, 19, 0),
    gates: 'Gates open 5:00 PM',
    venue3d: 'gaddafi-stadium',
    eventId: 'gad-psl-08',
    priceFrom: 1500,
    teams: [LQ, KK],
    badges: ['PSL', 'Night match'],
    options: stadiumOptions({}),
    note: 'Live 3D bowl. Pick a stand, a row, then your exact seat.',
  },
  {
    id: 'spt-odi-02',
    group: 'sports',
    topic: 'international',
    title: 'Pakistan vs New Zealand',
    subtitle: '2nd ODI · Day & night',
    city: 'Lahore',
    venue: 'Gaddafi Stadium',
    address: 'Gulberg III, Lahore',
    dateISO: isoAt(8, 14, 0),
    gates: 'Gates open 12:00 PM',
    venue3d: 'gaddafi-stadium',
    eventId: 'gad-odi-02',
    priceFrom: 1500,
    teams: [PAK, NZ],
    badges: ['ODI', 'Day & night'],
    options: stadiumOptions({ premium: 3600, vip: 7200 }),
    note: 'Live 3D bowl with sun and shade labels on every stand.',
  },
  {
    id: 'spt-psl-12',
    group: 'sports',
    topic: 'psl',
    title: 'Lahore Qalandars vs Islamabad United',
    subtitle: 'PSL Season 11 · Match 12 · Night',
    city: 'Lahore',
    venue: 'Gaddafi Stadium',
    address: 'Gulberg III, Lahore',
    dateISO: isoAt(11, 19, 0),
    gates: 'Gates open 5:00 PM',
    venue3d: 'gaddafi-stadium',
    eventId: 'gad-psl-12',
    priceFrom: 1500,
    teams: [LQ, IU],
    badges: ['PSL', 'Rivalry'],
    options: stadiumOptions({}),
    note: 'Live 3D bowl. This is the fixture the demo bowl opens by default.',
  },
  {
    id: 'spt-psl-09',
    group: 'sports',
    topic: 'psl',
    title: 'Karachi Kings vs Peshawar Zalmi',
    subtitle: 'PSL Season 11 · Match 9 · Night',
    city: 'Karachi',
    venue: 'National Bank Stadium',
    address: 'Gulberg Town, Karachi',
    dateISO: isoAt(7, 19, 0),
    gates: 'Gates open 5:00 PM',
    priceFrom: 1200,
    teams: [KK, PZ],
    badges: ['PSL', 'Sea breeze'],
    venue3d: 'national-bank-stadium',
    eventId: 'nbk-psl-09',
    options: stadiumOptions({ general: 1200, premium: 2800, vip: 5800 }),
    note: 'Live 3D bowl at National Bank Stadium. Pick a stand, a row, then your seat.',
  },
  {
    id: 'spt-psl-13',
    group: 'sports',
    topic: 'psl',
    title: 'Karachi Kings vs Multan Sultans',
    subtitle: 'PSL Season 11 · Match 13 · Night',
    city: 'Karachi',
    venue: 'National Bank Stadium',
    address: 'Gulberg Town, Karachi',
    dateISO: isoAt(12, 19, 0),
    gates: 'Gates open 5:00 PM',
    priceFrom: 1200,
    teams: [KK, MS],
    badges: ['PSL', 'Night match'],
    venue3d: 'national-bank-stadium',
    eventId: 'nbk-psl-13',
    options: stadiumOptions({ general: 1200, premium: 2800, vip: 5800 }),
    note: 'Live 3D bowl at National Bank Stadium with gate and arrival-slot rules.',
  },
  {
    id: 'spt-psl-10',
    group: 'sports',
    topic: 'psl',
    title: 'Islamabad United vs Karachi Kings',
    subtitle: 'PSL Season 11 · Match 10 · Night',
    city: 'Rawalpindi',
    venue: 'Rawalpindi Cricket Stadium',
    address: 'Double Road, Rawalpindi',
    dateISO: isoAt(9, 19, 0),
    gates: 'Gates open 5:00 PM',
    priceFrom: 1000,
    teams: [IU, KK],
    badges: ['PSL', 'Pindi crowd'],
    venue3d: 'rawalpindi-cricket-stadium',
    eventId: 'rwp-psl-10',
    options: stadiumOptions({ general: 1000, premium: 2400, vip: 5200 }),
    note: 'Live 3D bowl at Rawalpindi Cricket Stadium. Close-in stands, seat-level picks.',
  },
  {
    id: 'spt-test-01',
    group: 'sports',
    topic: 'international',
    title: 'Pakistan vs South Africa',
    subtitle: '1st Test · Day 1 · Red ball',
    city: 'Rawalpindi',
    venue: 'Rawalpindi Cricket Stadium',
    address: 'Double Road, Rawalpindi',
    dateISO: isoAt(14, 10, 0),
    gates: 'Gates open 8:30 AM',
    priceFrom: 800,
    teams: [PAK, SA],
    badges: ['Test', 'Day 1'],
    venue3d: 'rawalpindi-cricket-stadium',
    eventId: 'rwp-test-01',
    options: stadiumOptions({ general: 800, premium: 2000, vip: 4500 }),
    note: 'Live 3D bowl — daytime Test cricket with the covered blocks flagged.',
  },
  {
    id: 'spt-domestic-final',
    group: 'sports',
    topic: 'domestic',
    title: 'Pakistan Cup Final',
    subtitle: 'Domestic 50-over final',
    city: 'Rawalpindi',
    venue: 'Rawalpindi Cricket Stadium',
    address: 'Double Road, Rawalpindi',
    dateISO: isoAt(5, 15, 0),
    gates: 'Gates open 1:30 PM',
    priceFrom: 500,
    teams: [
      { name: 'Central Punjab', short: 'CP', color: '#12624f' },
      { name: 'Sindh', short: 'SIN', color: '#2a6bb0' },
    ],
    badges: ['Domestic', 'Final'],
    venue3d: 'rawalpindi-cricket-stadium',
    eventId: 'rwp-domestic-final',
    options: stadiumOptions({ general: 500, premium: 1200, vip: 2500 }),
    note: 'Live 3D bowl. Family-friendly pricing with the same gate rules.',
  },
  {
    id: 'spt-psl-14',
    group: 'sports',
    topic: 'psl',
    title: 'Multan Sultans vs Lahore Qalandars',
    subtitle: 'PSL Season 11 · Match 14 · Night',
    city: 'Multan',
    venue: 'Multan Cricket Stadium',
    address: 'Vehari Road, Multan',
    dateISO: isoAt(10, 19, 0),
    gates: 'Gates open 5:00 PM',
    priceFrom: 1200,
    teams: [MS, LQ],
    badges: ['PSL', 'Night match'],
    venue3d: 'multan-cricket-stadium',
    eventId: 'mux-psl-14',
    options: stadiumOptions({ general: 1200, premium: 2800, vip: 5600 }),
    note: 'Live 3D bowl at Multan Cricket Stadium with arched canopy and Mughal domes.',
  },
  {
    id: 'spt-champions',
    group: 'sports',
    topic: 'domestic',
    title: 'Champions Cup Qualifier',
    subtitle: 'Domestic T20 · Qualifier',
    city: 'Faisalabad',
    venue: 'Iqbal Stadium',
    address: 'Iqbal Stadium, Faisalabad',
    dateISO: isoAt(4, 16, 0),
    gates: 'Gates open 2:30 PM',
    priceFrom: 400,
    teams: [
      { name: 'Lions', short: 'LIO', color: '#b4534b' },
      { name: 'Stallions', short: 'STA', color: '#6b4c9a' },
    ],
    badges: ['Domestic', 'T20'],
    venue3d: 'iqbal-stadium',
    eventId: 'iqb-champions',
    options: stadiumOptions({ general: 400, premium: 900, vip: 2000 }),
    note: 'Live 3D bowl at Iqbal Stadium, Faisalabad — the Champions Cup home.',
  },
]

const cinemaScreens = [
  {
    venue: 'Nueplex Cinemas, DHA',
    address: 'DHA Phase 8, Lahore',
    city: 'Lahore',
    screen: 'Screen 4 · Dolby Atmos',
  },
  {
    venue: 'Cinepax, Ocean Mall',
    address: 'Clifton Block 9, Karachi',
    city: 'Karachi',
    screen: 'Screen 2 · 4K Laser',
  },
  {
    venue: 'Universal Cinema',
    address: 'Gulberg II, Lahore',
    city: 'Lahore',
    screen: 'Screen 1 · IMAX-style',
  },
  {
    venue: 'Capri Cinema',
    address: 'M.A. Jinnah Road, Karachi',
    city: 'Karachi',
    screen: 'Main hall · restored 1970s screen',
  },
]

const films = {
  dune: {
    title: 'Dune: Part Three',
    genre: 'Sci-fi epic',
    language: 'English',
    duration: 165,
    rating: 'PG-13',
    art: { from: '#233729', to: '#b79a63', ink: '#fff6e2' },
    tag: 'IMAX-style',
  },
  maula: {
    title: 'The Legend of Maula Jatt 2',
    genre: 'Action drama',
    language: 'Punjabi / Urdu',
    duration: 158,
    rating: 'U/A',
    art: { from: '#2a0d0d', to: '#8c1c13', ink: '#f4c76b' },
    tag: 'Local blockbuster',
  },
  jeevan: {
    title: 'Jeevan',
    genre: 'Family drama',
    language: 'Urdu',
    duration: 142,
    rating: 'U',
    art: { from: '#12233d', to: '#2f806d', ink: '#eaf7f2' },
    tag: 'New release',
  },
  sikandar: {
    title: 'Sikandar 2',
    genre: 'Action thriller',
    language: 'Urdu',
    duration: 151,
    rating: 'U/A',
    art: { from: '#0b1b3a', to: '#5b2a86', ink: '#fccc00' },
    tag: 'Premiere week',
  },
  interstellar: {
    title: 'Interstellar',
    genre: 'Sci-fi classic',
    language: 'English',
    duration: 169,
    rating: 'PG-13',
    art: { from: '#050d18', to: '#2b4b6f', ink: '#e8f1ff' },
    tag: 'Re-release',
  },
}

function cinemaItem(id, film, screenIndex, dayOffset, hour, minute, pricing) {
  const screen = cinemaScreens[screenIndex]
  return {
    id,
    group: 'entertainment',
    topic: 'cinema',
    title: film.title,
    subtitle: `${screen.venue.split(',')[0]} · ${screen.screen}`,
    city: screen.city,
    venue: screen.venue,
    address: screen.address,
    dateISO: isoAt(dayOffset, hour, minute),
    priceFrom: pricing.standard,
    art: film.art,
    film: { ...film, screen: screen.screen, pricing },
    badges: [film.tag, film.language, `${film.rating}`],
    options: cinemaOptions(pricing),
    note: 'Demo showtime. Seats are assigned; Gold and Luxe rows sit in the sweet spot.',
  }
}

export const ENTERTAINMENT = [
  cinemaItem('cin-dune-1', films.dune, 0, 2, 19, 30, { standard: 1200, gold: 2400, recliner: 3600 }),
  cinemaItem('cin-dune-2', films.dune, 0, 2, 22, 15, { standard: 1200, gold: 2400, recliner: 3600 }),
  cinemaItem('cin-maula', films.maula, 0, 3, 20, 0, { standard: 1100, gold: 2200, recliner: 3200 }),
  cinemaItem('cin-jeevan', films.jeevan, 1, 2, 18, 45, { standard: 950, gold: 1900, recliner: 2800 }),
  cinemaItem('cin-sikandar', films.sikandar, 2, 4, 21, 0, { standard: 1000, gold: 2000, recliner: 3000 }),
  cinemaItem('cin-interstellar', films.interstellar, 3, 5, 19, 0, { standard: 700, gold: 1400, recliner: 2200 }),
  {
    id: 'exp-auto-show',
    group: 'entertainment',
    topic: 'expo',
    title: 'Pakistan Auto Show 2027',
    subtitle: 'Expo Centre Lahore · Halls 1–3',
    city: 'Lahore',
    venue: 'Expo Centre Lahore',
    address: 'Johar Town, Lahore',
    dateISO: isoAt(25, 11, 0),
    priceFrom: 1200,
    art: { from: '#0c2b4a', to: '#12624f', ink: '#fccc00' },
    badges: ['Expo', '3 days', 'Family'],
    options: hallOptions({ general: 1200, premium: 2500 }),
    note: 'Timed entry every 30 minutes. Your slot is printed on the ticket.',
  },
  {
    id: 'exp-wedding',
    group: 'entertainment',
    topic: 'expo',
    title: 'Lahore Wedding Expo',
    subtitle: 'Expo Centre Lahore · Hall 2',
    city: 'Lahore',
    venue: 'Expo Centre Lahore',
    address: 'Johar Town, Lahore',
    dateISO: isoAt(18, 12, 0),
    priceFrom: 800,
    art: { from: '#4b1230', to: '#a35c2a', ink: '#ffe9c7' },
    badges: ['Expo', 'Bridal'],
    options: hallOptions({ general: 800, premium: 1600 }),
    note: 'Demo event. Hall map shows the aisle layout for the bridal runway.',
  },
  {
    id: 'exp-itcn',
    group: 'entertainment',
    topic: 'expo',
    title: 'ITCN Asia 2027',
    subtitle: 'Karachi Expo Centre · Hall 4',
    city: 'Karachi',
    venue: 'Karachi Expo Centre',
    address: 'University Road, Karachi',
    dateISO: isoAt(22, 10, 0),
    priceFrom: 1500,
    art: { from: '#081a33', to: '#2059a8', ink: '#dff0fb' },
    badges: ['Tech', 'Conference'],
    options: hallOptions({ general: 1500, premium: 3000 }),
    note: 'Demo event. Keynote hall seating with a fast-track premium block.',
  },
  {
    id: 'exp-food',
    group: 'entertainment',
    topic: 'expo',
    title: 'International Food & Beverage Expo',
    subtitle: 'Expo Centre Lahore · Hall 3',
    city: 'Lahore',
    venue: 'Expo Centre Lahore',
    address: 'Johar Town, Lahore',
    dateISO: isoAt(27, 13, 0),
    priceFrom: 600,
    art: { from: '#3d2410', to: '#b4534b', ink: '#ffeacb' },
    badges: ['Food', 'Tasting'],
    options: hallOptions({ general: 600, premium: 1400 }),
    note: 'Demo event. Includes a tasting trail around the hall.',
  },
  {
    id: 'pub-coke-studio',
    group: 'entertainment',
    topic: 'public',
    title: 'Coke Studio Live',
    subtitle: 'Alhamra Amphitheatre · Lahore',
    city: 'Lahore',
    venue: 'Alhamra Arts Council',
    address: 'Mall Road, Lahore',
    dateISO: isoAt(13, 20, 0),
    priceFrom: 2500,
    art: { from: '#1b1035', to: '#7a1f4d', ink: '#fccc00' },
    badges: ['Concert', 'Live music'],
    options: hallOptions({ general: 2500, premium: 5500 }),
    note: 'Demo concert. Amphitheatre rows with a clear sightline to the stage.',
  },
  {
    id: 'pub-comedy',
    group: 'entertainment',
    topic: 'public',
    title: 'Aurora Comedy Night',
    subtitle: 'Arts Council Karachi · Auditorium',
    city: 'Karachi',
    venue: 'Arts Council of Pakistan',
    address: 'M.R. Kiyani Road, Karachi',
    dateISO: isoAt(9, 20, 30),
    priceFrom: 1800,
    art: { from: '#101828', to: '#2f806d', ink: '#ffe9a8' },
    badges: ['Comedy', 'Stand-up'],
    options: hallOptions({ general: 1800, premium: 3200 }),
    note: 'Demo event. Front two rows may be part of the act.',
  },
  {
    id: 'pub-food-fest',
    group: 'entertainment',
    topic: 'public',
    title: 'Lahore Food Festival',
    subtitle: 'Fortress Stadium · Open grounds',
    city: 'Lahore',
    venue: 'Fortress Stadium',
    address: 'Fortress Stadium, Lahore',
    dateISO: isoAt(15, 16, 0),
    priceFrom: 1000,
    art: { from: '#3a1c0c', to: '#c06b2a', ink: '#fff3d6' },
    badges: ['Festival', 'Outdoor'],
    options: hallOptions({ general: 1000, premium: 2000 }),
    note: 'Demo event. Entry is timed; food stalls are inside the ground.',
  },
]

export const CATALOG = [...SPORTS, ...ENTERTAINMENT]

export function catalogById(id) {
  return CATALOG.find((item) => item.id === id)
}

export function buildEventOptions({ group, topic, price }) {
  const base = Number(price) || 1000
  if (group === 'sports') {
    return stadiumOptions({ general: base, premium: Math.round(base * 2.1), vip: Math.round(base * 4.2) })
  }
  if (topic === 'cinema') {
    return cinemaOptions({ standard: base, gold: Math.round(base * 1.9), recliner: Math.round(base * 2.8) })
  }
  return hallOptions({ general: base, premium: Math.round(base * 2.1) })
}

export function itemsForGroup(group, { topic = 'all', city = 'all', customEvents = [] } = {}) {
  if (group === 'travel') return []
  const pool = [...CATALOG.filter((item) => item.group === group), ...customEvents.filter((event) => event.group === group)]
  return pool
    .filter((item) => topic === 'all' || item.topic === topic)
    .filter((item) => city === 'all' || item.city === city)
    .sort((a, b) => new Date(a.dateISO) - new Date(b.dateISO))
}

export function groupById(id) {
  return GROUPS.find((group) => group.id === id)
}

export { letterCols }

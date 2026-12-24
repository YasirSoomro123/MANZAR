import { eventsForVenue, venueById } from '../data/venues.js'

export function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, queryString] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  const params = new URLSearchParams(queryString || '')
  const query = Object.fromEntries(params.entries())

  if (parts[0] === 'venue' && parts[1]) {
    const venueId = decodeURIComponent(parts[1])
    const venue = venueById(venueId)
    if (venue) {
      const events = eventsForVenue(venue.id)
      const requested = params.get('event')
      const eventId = events.find((ev) => ev.id === requested)?.id || events[0]?.id
      return { page: 'venue', venueId: venue.id, eventId }
    }
  }

  if (parts[0] === 'auth') {
    return { page: 'auth', next: params.get('next') || '/', mode: params.get('mode') === 'signup' ? 'signup' : 'login' }
  }

  if (parts[0] === 'explore') {
    return { page: 'explore', group: parts[1] || 'sports', query }
  }

  if (parts[0] === 'book' && parts[1]) {
    return { page: 'book', itemId: decodeURIComponent(parts[1]), query }
  }

  if (parts[0] === 'tickets' && parts[1]) {
    return { page: 'ticket', ref: decodeURIComponent(parts[1]) }
  }

  if (parts[0] === 'account') return { page: 'account' }
  if (parts[0] === 'settings') return { page: 'settings' }
  if (parts[0] === 'admin') return { page: 'admin', tab: parts[1] || 'overview' }

  return { page: 'home' }
}

export function navigate(path) {
  const clean = path.startsWith('#') ? path : `#${path.startsWith('/') ? '' : '/'}${path}`
  if (window.location.hash === clean) {
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    return
  }
  window.location.hash = clean
}

export function explorePath(group, query = {}) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, value)
  })
  const suffix = params.toString() ? `?${params.toString()}` : ''
  return `/explore/${group}${suffix}`
}

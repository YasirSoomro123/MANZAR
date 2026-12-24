import { catalogById } from '../data/catalog.js'
import { todayISO, travelById, tripItem } from '../data/travel.js'

export function resolveBookable(itemId, { date, customEvents = [] } = {}) {
  const trip = travelById(itemId)
  if (trip) return tripItem(trip, date || todayISO(1))
  const custom = customEvents.find((event) => event.id === itemId)
  if (custom) return custom
  return catalogById(itemId)
}

export function backToGroup(group) {
  return group === 'travel' ? '/explore/travel' : `/explore/${group || 'sports'}`
}

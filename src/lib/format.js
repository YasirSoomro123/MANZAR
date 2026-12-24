const PK = 'Asia/Karachi'

const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: PK })
const dayFmt = new Intl.DateTimeFormat('en-GB', { day: '2-digit', timeZone: PK })
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: PK })
const longFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: PK })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: PK })

export function dateParts(iso) {
  const date = new Date(iso)
  return {
    weekday: weekdayFmt.format(date).toUpperCase(),
    day: dayFmt.format(date),
    month: monthFmt.format(date).toUpperCase(),
  }
}

export function longDate(iso) {
  return longFmt.format(new Date(iso))
}

export function timeLabel(iso) {
  return timeFmt.format(new Date(iso)).replace('am', 'AM').replace('pm', 'PM')
}

export function dateInputValue(iso) {
  const date = new Date(iso)
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10)
}

export function addMinutes(iso, minutes) {
  return new Date(new Date(iso).getTime() + minutes * 60000).toISOString()
}

export function isoAt(dayOffset, hour = 19, minute = 0) {
  const base = new Date()
  base.setDate(base.getDate() + dayOffset)
  const pad = (n) => String(n).padStart(2, '0')
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(hour)}:${pad(minute)}:00+05:00`
}

export function relativeDay(iso) {
  const target = new Date(iso)
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const then = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const diff = Math.round((then - start) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff < 0) return `${Math.abs(diff)} days ago`
  if (diff < 7) return `In ${diff} days`
  return longDate(iso)
}

export function durationLabel(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m}m`
  return m ? `${h}h ${m}m` : `${h}h`
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

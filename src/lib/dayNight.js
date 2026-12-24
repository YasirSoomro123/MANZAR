import { timeLabel } from './format.js'

const PK = 'Asia/Karachi'

const hourFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: PK })
const minuteFmt = new Intl.DateTimeFormat('en-GB', { minute: '2-digit', timeZone: PK })
const monthFmt = new Intl.DateTimeFormat('en-GB', { month: 'numeric', timeZone: PK })

// Approximate Pakistan (Lahore/Karachi/Multan/Rawalpindi) monthly daylight windows in minutes since midnight PKT.
const MONTHLY_WINDOWS = {
  1: { sunrise: 420, sunset: 1040 }, // Jan: 07:00 – 17:20
  2: { sunrise: 400, sunset: 1070 }, // Feb: 06:40 – 17:50
  3: { sunrise: 375, sunset: 1090 }, // Mar: 06:15 – 18:10
  4: { sunrise: 345, sunset: 1110 }, // Apr: 05:45 – 18:30
  5: { sunrise: 320, sunset: 1135 }, // May: 05:20 – 18:55
  6: { sunrise: 315, sunset: 1145 }, // Jun: 05:15 – 19:05
  7: { sunrise: 325, sunset: 1140 }, // Jul: 05:25 – 19:00
  8: { sunrise: 345, sunset: 1120 }, // Aug: 05:45 – 18:40
  9: { sunrise: 360, sunset: 1090 }, // Sep: 06:00 – 18:10
  10: { sunrise: 375, sunset: 1055 }, // Oct: 06:15 – 17:35
  11: { sunrise: 395, sunset: 1030 }, // Nov: 06:35 – 17:10
  12: { sunrise: 415, sunset: 1025 }, // Dec: 06:55 – 17:05
}

export function getKarachiDayNight(dateISO) {
  if (!dateISO) {
    return { isNight: false, mode: 'day', timeText: '', hour: 12, minute: 0, month: 6 }
  }
  const date = new Date(dateISO)
  if (Number.isNaN(date.getTime())) {
    return { isNight: false, mode: 'day', timeText: '', hour: 12, minute: 0, month: 6 }
  }

  const rawHour = Number(hourFmt.format(date))
  const hour = rawHour === 24 ? 0 : rawHour
  const minute = Number(minuteFmt.format(date))
  const month = Number(monthFmt.format(date))
  const mins = hour * 60 + minute

  const window = MONTHLY_WINDOWS[month] || { sunrise: 360, sunset: 1050 }
  const isDusk = mins >= window.sunset - 75 && mins < window.sunset + 25
  const isNight = mins < window.sunrise || mins >= window.sunset + 25
  const mode = isNight ? 'night' : isDusk ? 'sunset' : 'day'

  return {
    isNight: mode === 'night',
    isDusk: mode === 'sunset',
    mode,
    timeText: timeLabel(dateISO),
    hour,
    minute,
    month,
  }
}

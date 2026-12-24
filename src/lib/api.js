const TOKEN_KEY = 'manzar.auth.token'

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore storage issues */
  }
}

async function request(path, { method = 'GET', body = null, token = getAuthToken() } = {}) {
  const headers = { Accept: 'application/json' }
  if (body != null) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path, {
    method,
    headers,
    ...(body != null ? { body: JSON.stringify(body) } : {}),
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  health: () => request('/api/health'),
  bootstrap: () => request('/api/bootstrap'),

  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  updateProfile: (patch) => request('/api/users/me', { method: 'PATCH', body: patch }),
  updateSettings: (patch) => request('/api/users/me/settings', { method: 'PATCH', body: patch }),

  getBookings: () => request('/api/bookings'),
  getBooking: (ref) => request(`/api/bookings/${encodeURIComponent(ref)}`),
  createBooking: (payload) => request('/api/bookings', { method: 'POST', body: payload }),
  verifyBooking: (ref) => request(`/api/bookings/${encodeURIComponent(ref)}/verify`, { method: 'POST' }),
  cancelBooking: (ref) => request(`/api/bookings/${encodeURIComponent(ref)}/cancel`, { method: 'POST' }),

  getSeatAvailability: (params) => {
    const qs = new URLSearchParams()
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
    })
    return request(`/api/seats/availability?${qs.toString()}`)
  },
  holdSeats: (payload) => request('/api/holds', { method: 'POST', body: payload }),
  releaseHolds: (payload) => request('/api/holds', { method: 'DELETE', body: payload }),

  getAdminOverview: () => request('/api/admin/overview'),
  createAdminEvent: (payload) => request('/api/admin/events', { method: 'POST', body: payload }),
  deleteAdminEvent: (id) => request(`/api/admin/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}

export function connectEventStream(onMessage, onStatus) {
  let source = null
  let closed = false
  let retryTimer = null

  const open = () => {
    if (closed) return
    onStatus?.('connecting')
    try {
      source = new EventSource('/api/stream')
      source.onopen = () => {
        if (!closed) onStatus?.('live')
      }
      source.onmessage = (event) => {
        if (closed) return
        try {
          const parsed = JSON.parse(event.data)
          onMessage?.(parsed)
          onStatus?.('live')
        } catch {
          /* ignore malformed event */
        }
      }
      source.onerror = () => {
        if (closed) return
        onStatus?.('offline')
        try { source.close() } catch {}
        retryTimer = window.setTimeout(open, 3500)
      }
    } catch {
      onStatus?.('offline')
      retryTimer = window.setTimeout(open, 5000)
    }
  }

  open()

  return () => {
    closed = true
    if (retryTimer) window.clearTimeout(retryTimer)
    try { source?.close() } catch {}
  }
}

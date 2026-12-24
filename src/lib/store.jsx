import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api, connectEventStream, getAuthToken, setAuthToken } from './api.js'
import { emitInventoryChange } from './inventory.js'

const SETTINGS_CACHE_KEY = 'manzar.settings.cache'

export const DEFAULT_SETTINGS = {
  accent: 'gold',
  motion: true,
  language: 'both',
  offers: true,
  reminders: true,
}

const AppContext = createContext(null)

function readCachedSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState(null)
  const [users, setUsers] = useState([])
  const [bookings, setBookings] = useState([])
  const [customEvents, setCustomEvents] = useState([])
  const [settings, setSettings] = useState(readCachedSettings)
  const [dbStatus, setDbStatus] = useState('connecting')
  const [dbStats, setDbStats] = useState(null)
  const [inventoryVersion, setInventoryVersion] = useState(0)
  const [lastSyncAt, setLastSyncAt] = useState(null)

  const userRef = useRef(null)
  userRef.current = user

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await api.bootstrap()
      setUser(data.user || null)
      setUsers(data.users || [])
      setBookings(data.bookings || [])
      setCustomEvents(data.customEvents || [])
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
      if (data.db) setDbStats(data.db)
      setDbStatus('live')
      setLastSyncAt(Date.now())
      if (!data.user && getAuthToken()) {
        setAuthToken('')
      }
      return data
    } catch (err) {
      console.error('[bootstrap failed]', err)
      setDbStatus('offline')
      return null
    }
  }, [])

  const refreshBookings = useCallback(async () => {
    if (!getAuthToken()) return []
    try {
      const data = await api.getBookings()
      setBookings(data.bookings || [])
      setLastSyncAt(Date.now())
      return data.bookings || []
    } catch {
      return []
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      await refreshBootstrap()
      if (active) setReady(true)
    })()
    return () => { active = false }
  }, [refreshBootstrap])

  // Real-time Server-Sent Events subscription synced directly from SQLite backend
  useEffect(() => {
    const disconnect = connectEventStream(
      (msg) => {
        if (!msg) return
        if (msg.db) setDbStats(msg.db)
        if (msg.type === 'inventory:changed' || msg.type === 'booking:created' || msg.type === 'booking:updated') {
          setInventoryVersion((v) => v + 1)
          emitInventoryChange()
          setLastSyncAt(Date.now())
          if (userRef.current) {
            refreshBookings()
          }
        }
        if (msg.type === 'events:changed') {
          refreshBootstrap()
        }
        if (msg.type === 'users:changed' && userRef.current?.role === 'admin') {
          refreshBootstrap()
        }
      },
      (status) => setDbStatus(status),
    )
    return disconnect
  }, [refreshBookings, refreshBootstrap])

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings))
    } catch {
      /* ignore */
    }
    const root = document.documentElement
    root.dataset.accent = settings.accent
    root.dataset.motion = settings.motion ? 'full' : 'reduced'
    root.dataset.language = settings.language || 'both'
    root.lang = settings.language === 'ur' ? 'ur' : 'en'
  }, [settings])

  const login = useCallback(async (email, password) => {
    try {
      const data = await api.login(email, password)
      setAuthToken(data.token)
      setUser(data.user)
      setUsers(data.users || [data.user])
      setBookings(data.bookings || [])
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
      setDbStatus('live')
      setLastSyncAt(Date.now())
      return { ok: true, user: data.user }
    } catch (err) {
      return { ok: false, error: err.message || 'Could not sign in.' }
    }
  }, [])

  const signup = useCallback(async ({ name, email, phone, city, password }) => {
    try {
      const data = await api.signup({ name, email, phone, city, password })
      setAuthToken(data.token)
      setUser(data.user)
      setUsers(data.users || [data.user])
      setBookings(data.bookings || [])
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
      setDbStatus('live')
      setLastSyncAt(Date.now())
      return { ok: true, user: data.user }
    } catch (err) {
      return { ok: false, error: err.message || 'Could not create account.' }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      /* ignore */
    }
    setAuthToken('')
    setUser(null)
    setUsers([])
    setBookings([])
  }, [])

  const updateProfile = useCallback(async (patch) => {
    if (!userRef.current) return null
    try {
      const data = await api.updateProfile(patch)
      setUser(data.user)
      setUsers((prev) => prev.map((u) => (u.id === data.user.id ? data.user : u)))
      return data.user
    } catch (err) {
      console.error('[updateProfile]', err)
      return null
    }
  }, [])

  const updateSettings = useCallback(async (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }))
    if (!userRef.current) return
    try {
      const data = await api.updateSettings(patch)
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
    } catch (err) {
      console.error('[updateSettings]', err)
    }
  }, [])

  const saveBooking = useCallback(async (input) => {
    if (!userRef.current) return null
    const data = await api.createBooking(input)
    const booking = data.booking
    setBookings((prev) => [booking, ...prev.filter((b) => b.ref !== booking.ref)])
    setInventoryVersion((v) => v + 1)
    emitInventoryChange()
    setLastSyncAt(Date.now())
    return booking
  }, [])

  const verifyBooking = useCallback(async (ref) => {
    try {
      const data = await api.verifyBooking(ref)
      const updated = data.booking
      setBookings((prev) => prev.map((b) => (b.ref === ref ? updated : b)))
      setInventoryVersion((v) => v + 1)
      emitInventoryChange()
      setLastSyncAt(Date.now())
      return updated
    } catch (err) {
      console.error('[verifyBooking]', err)
      return null
    }
  }, [])

  const cancelBooking = useCallback(async (ref) => {
    try {
      const data = await api.cancelBooking(ref)
      const updated = data.booking
      setBookings((prev) => prev.map((b) => (b.ref === ref ? updated : b)))
      setInventoryVersion((v) => v + 1)
      emitInventoryChange()
      setLastSyncAt(Date.now())
      return updated
    } catch (err) {
      console.error('[cancelBooking]', err)
      return null
    }
  }, [])

  const addCustomEvent = useCallback(async (event) => {
    const data = await api.createAdminEvent(event)
    const item = data.event
    setCustomEvents((prev) => [item, ...prev.filter((e) => e.id !== item.id)])
    setLastSyncAt(Date.now())
    return item
  }, [])

  const removeCustomEvent = useCallback(async (id) => {
    await api.deleteAdminEvent(id)
    setCustomEvents((prev) => prev.filter((e) => e.id !== id))
    setLastSyncAt(Date.now())
  }, [])

  const value = {
    ready,
    users,
    bookings,
    customEvents,
    settings,
    user,
    dbStatus,
    dbStats,
    inventoryVersion,
    lastSyncAt,
    refreshBootstrap,
    refreshBookings,
    login,
    signup,
    logout,
    updateProfile,
    updateSettings,
    saveBooking,
    cancelBooking,
    verifyBooking,
    addCustomEvent,
    removeCustomEvent,
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <div className="flex flex-col items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy font-display text-xl font-semibold text-gold">
            M
          </span>
          <div className="h-1 w-28 overflow-hidden rounded-full bg-line">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-gold" />
          </div>
          <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-muted">Connecting to Manzar DB</span>
        </div>
      </div>
    )
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}

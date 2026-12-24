import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import HomePage from './components/HomePage.jsx'
import VenuePage from './pages/VenuePage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import ExplorePage from './pages/ExplorePage.jsx'
import BookingPage from './pages/BookingPage.jsx'
import TicketPage from './pages/TicketPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import Emergency from './components/Emergency.jsx'
import ChatBot from './components/ChatBot.jsx'
import { parseRoute } from './lib/router.js'

export default function App() {
  const [route, setRoute] = useState(parseRoute)

  useEffect(() => {
    const sync = () => setRoute(parseRoute())
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [route.page, route.venueId, route.itemId, route.ref, route.group, route.next])

  const openVenue = useCallback((venueId, eventId) => {
    const query = eventId ? `?event=${encodeURIComponent(eventId)}` : ''
    window.location.hash = `#/venue/${encodeURIComponent(venueId)}${query}`
  }, [])

  const page = useMemo(() => {
    switch (route.page) {
      case 'venue':
        return <VenuePage key={`venue-${route.venueId}`} venueId={route.venueId} eventId={route.eventId} onBack={() => { window.location.hash = '#/' }} />
      case 'auth':
        return <AuthPage key={`auth-${route.mode}-${route.next}`} mode={route.mode} next={route.next} />
      case 'explore':
        return <ExplorePage key={`explore-${route.group}-${JSON.stringify(route.query)}`} group={route.group} query={route.query} />
      case 'book':
        return <BookingPage key={`book-${route.itemId}-${route.query.date || ''}`} itemId={route.itemId} query={route.query} />
      case 'ticket':
        return <TicketPage key={`ticket-${route.ref}`} ref={route.ref} />
      case 'account':
        return <AccountPage key="account" />
      case 'settings':
        return <SettingsPage key="settings" />
      case 'admin':
        return <AdminPage key={`admin-${route.tab}`} tab={route.tab} />
      default:
        return <HomePage key="home" onOpenVenue={openVenue} />
    }
  }, [route, openVenue])

  return (
    <>
      <AnimatePresence mode="wait">{page}</AnimatePresence>
      {route.page !== 'admin' && (
        <>
          <ChatBot />
          <Emergency />
        </>
      )}
    </>
  )
}
